"""Cena de abertura do capítulo 01, modelada por código e renderizada no Blender (Cycles).

Uso:  python art-src/scene.py <pasta de saída> [largura] [amostras]     (requer: pip install bpy)

Gera camadas com transparência para o parallax (back, mid, front) e scene.json com a posição
de cada objeto na imagem, em porcentagem, para a página saber onde ficam a tela e as pistas.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

import kit
from kit import LAYER, area, box, camera, empty, lathe, lin, mat, mesh, rng, sc, sheet, spot, tube

OUT = Path(sys.argv[1]).resolve()
W = int(sys.argv[2]) if len(sys.argv) > 2 else 960
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 48
OUT.mkdir(parents=True, exist_ok=True)
# ------------------------------------------------------------------ materiais
WALL = mat("wall", "#4a3d50", .92, bump=.5, scale=90, vary=.18)
DESK = mat("desk", "#2c1b22", .34, bump=.18, scale=9, vary=.5, stretch=(1.2, 16, 1), coat=.15)
STEEL = mat("steel", "#3a333f", .42, .85, bump=.1, scale=40)
CARD = mat("card", "#8a6048", .88, bump=.25, scale=50, vary=.12, stretch=(1, 1, 6))
TAPE = mat("tape", "#b98a68", .25)
CASE = mat("case", "#b9aba6", .5, bump=.22, scale=420, vary=.04)
CASE2 = mat("case2", "#8f8181", .55, bump=.22, scale=420)
DARK = mat("dark", "#17121a", .45, bump=.15, scale=300)
RUBBER = mat("rubber", "#0d0a0f", .7)
KEY = mat("key", "#c9bcb6", .55, bump=.1, scale=300)
KEY2 = mat("key2", "#87797c", .55, bump=.1, scale=300)
CERAMIC = mat("ceramic", "#d93691", .18, coat=.6)
COFFEE = mat("coffee", "#1a0c08", .08)
PAPER = mat("paper", "#e9e1e2", .85)
GENERIC = mat("generic", "#ffffff", .7, tex="generic")
LABEL, RECEIPT = mat("label", "#ffffff", .7, tex="label"), mat("receipt", "#ffffff", .6, tex="receipt")
POLICY, NOTE = mat("policy", "#ffffff", .8, tex="policy"), mat("note", "#ffffff", .8, tex="note")

# ------------------------------------------------------------------ fundo: parede e estoque
Z = .75   # altura do tampo
YB = 1.75
box("wall", (9, .1, 5), (0, YB + .45, 1.6), WALL, bev=0)
box("floor", (9, 6, .1), (0, 0, -.05), mat("floor", "#2a2029", .5, bump=.2, vary=.2, scale=6), bev=0)


def carton(w, d, h, x, y, z, rot=0, label=False):
    e = empty((x, y, z + h / 2), rot)
    box("carton", (w, d, h), (0, 0, 0), CARD, e, bev=.006)
    box("tape", (.05, d + .002, .001), (0, 0, h / 2 + .001), TAPE, e, bev=0)
    box("tapef", (.05, .001, .07), (0, -d / 2 - .001, h / 2 - .035), TAPE, e, bev=0)
    if label:
        lw = min(w * .55, .24)
        s = sheet("label", lw, lw * .65, LABEL if label == "davi" else GENERIC, (w * .1, -d / 2 - .003, -h * .12), (math.pi / 2, 0, 0), n=2, parent=e)
        return s


for zz in (.42, 1.0, 1.52, 2.04):
    box("shelf", (3.1, .46, .025), (1.62, YB, zz), STEEL, bev=.003)
for xx in (.08, 1.35, 3.1):
    for yy in (-.21, .21):
        box("post", (.04, .04, 2.6), (xx, YB + yy, 1.3), STEEL, bev=.002)
names = []
for zz, top in ((1.0125, .46), (1.5325, .46)):
    x = .13
    while x < 2.6:
        w = rng.uniform(.24, .44)
        h = rng.uniform(.2, top - .08)
        if rng.random() > .14:
            carton(w, rng.uniform(.3, .38), h, x + w / 2, YB - .02, zz, rng.uniform(-.07, .07), "davi" if len(names) == 6 else rng.random() > .35)
            names.append(w)
        x += w + rng.uniform(.015, .06)

# ------------------------------------------------------------------ mesa
kit.cur = "mid"
box("desk", (3.4, .95, .04), (.1, .02, Z - .02), DESK, bev=.004)

# monitor de tubo
mon = empty((.30, .10, Z), math.radians(-11))
MW, MH, SW, SH = .47, .405, .372, .279
cz = .285
SCZ = cz + .018
frame = box("bezel", (MW, .06, MH), (0, -.2, cz), CASE, mon, bev=.016, seg=6)
cut = box("cut", (SW, .2, SH), (0, -.2, SCZ), CASE, mon, bev=.022, seg=6)
cut.hide_render = True
LAYER["mid"].remove(cut)
bo = frame.modifiers.new("h", "BOOLEAN")
bo.object, bo.operation, bo.solver = cut, "DIFFERENCE", "EXACT"
box("inner", (SW + .03, .012, SH + .03), (0, -.176, SCZ), RUBBER, mon, bev=0)
box("body", (MW - .03, .1, MH - .03), (0, -.12, cz), CASE, mon, bev=.014)
box("tube", (MW - .05, .3, MH - .05), (0, .07, cz), CASE2, mon, bev=.02, taper=.68)
for i in range(9):
    box("vent", (.2, .004, .003), (0, .0 + i * .02, cz + MH / 2 - .031 - i * .0043), RUBBER, mon, bev=0)
lathe("foot", [(0, 0), (.13, 0), (.135, .008), (.12, .02), (.07, .04), (.065, .085), (0, .085)], CASE2, (0, .03, 0), parent=mon)
for i in range(3):
    box("btn", (.022, .008, .009), (.115 + i * .03, -.232, cz - MH / 2 + .028), CASE2, mon, bev=.002)
LED = mat("led", "#f05bae", emit=14)
box("led", (.006, .006, .006), (-.19, -.231, cz - MH / 2 + .028), LED, mon, bev=.001)

# vidro da tela: leve curvatura, emissão rosa mais forte no centro
gm = bpy.data.materials.new("glass")
gm.use_nodes = True
n, l = gm.node_tree.nodes, gm.node_tree.links
pb = n["Principled BSDF"]
pb.inputs["Base Color"].default_value = lin("#1a0a15")
pb.inputs["Roughness"].default_value = .12
co, gr, ramp, mp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexGradient"), n.new("ShaderNodeValToRGB"), n.new("ShaderNodeMapping")
gr.gradient_type = "SPHERICAL"
mp.inputs["Location"].default_value = (-.5 * 1.25, -.5 * 1.25, 0)
mp.inputs["Scale"].default_value = (1.25, 1.25, 1)
ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = lin("#5a1440"), lin("#a02468")
l.new(co.outputs["UV"], mp.inputs["Vector"]); l.new(mp.outputs["Vector"], gr.inputs["Vector"])
l.new(gr.outputs["Fac"], ramp.inputs["Fac"]); l.new(ramp.outputs["Color"], pb.inputs["Emission Color"])
lp, mx = n.new("ShaderNodeLightPath"), n.new("ShaderNodeMix")   # à câmera a tela é escura; para a sala, ela ilumina
mx.inputs["A"].default_value, mx.inputs["B"].default_value = 30, .4
l.new(lp.outputs["Is Camera Ray"], mx.inputs["Factor"]); l.new(mx.outputs["Result"], pb.inputs["Emission Strength"])
sheet("screen", SW + .01, SH + .01, gm, (0, -.198, SCZ), (math.pi / 2, 0, 0),
      lambda u, v: .012 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2), 20, mon)

# bilhete colado na moldura
note = sheet("note", .085, .085, NOTE, (.2, -.236, cz + .155), (math.pi / 2, math.radians(-7), 0),
             lambda u, v: .012 * (1 - v) ** 2, 12, mon)

# teclado
kb = empty((.25, -.25, Z), math.radians(-7))
box("kbase", (.44, .155, .022), (0, 0, .013), CASE, kb, rot=(math.radians(4), 0, 0), bev=.006)
for r in range(5):
    for c in range(15):
        if r == 0 and 3 < c < 10:
            continue
        box("k", (.0235, .0225, .012), (-.196 + c * .028, -.054 + r * .027, .028 + r * .0019), KEY2 if c in (0, 13, 14) else KEY, kb,
            rot=(math.radians(4), 0, 0), bev=.003, seg=2)
box("space", (.164, .0225, .012), (-.014, -.054, .028), KEY, kb, rot=(math.radians(4), 0, 0), bev=.003)
tube("kcable", [(.27, -.17, Z + .01), (.3, -.12, Z + .006), (.22, -.05, Z + .006), (.28, .1, Z + .006), (.32, .2, Z + .01)], .0028, RUBBER)

# impressora térmica com o recibo
pr = empty((.655, -.13, Z), math.radians(-20))
box("pbody", (.145, .19, .115), (0, 0, .0585), DARK, pr, bev=.012, seg=5)
box("plid", (.13, .12, .014), (0, .02, .118), mat("lid", "#2a222e", .3), pr, bev=.005)
box("slot", (.092, .008, .006), (0, -.052, .1165), RUBBER, pr, bev=0)
box("pled", (.012, .004, .004), (.045, -.0955, .085), LED, pr, bev=0)
RW, RL = .08, .186


def paper_path(s):   # sobe da fenda e se curva para a frente
    a = math.radians(98) + s * s * math.radians(28)
    return a


vs, fs, uv, y, z, N = [], [], [], -.052, .115, 40
for j in range(N + 1):
    s = j / N
    vs += [(-RW / 2, y, z), (RW / 2, y, z)]
    uv += [(0, s), (1, s)]
    a = paper_path(s)
    y += math.cos(a) * RL / N * 1
    z += math.sin(a) * RL / N
fs = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(N)]
receipt = mesh("receipt", vs, fs, RECEIPT, pr, True, uv)

# caneca, folha de política e papéis
mug = (-.035, .07, Z)
lathe("mug", [(0, .004), (.036, .004), (.039, .0), (.041, .004), (.042, .09), (.0405, .093), (.039, .09), (.038, .01), (0, .008)], CERAMIC, mug)
lathe("coffee", [(0, .072), (.0385, .072)], COFFEE, mug)
tube("handle", [(mug[0] - .04, mug[1], Z + .076), (mug[0] - .068, mug[1], Z + .078), (mug[0] - .075, mug[1], Z + .046), (mug[0] - .066, mug[1], Z + .02), (mug[0] - .04, mug[1], Z + .022)], .0062, CERAMIC)
for i in range(5):
    sheet("pile", .21, .297, PAPER, (-.13 + rng.uniform(-.01, .01), -.17 + rng.uniform(-.01, .01), Z + .002 + i * .0012), (0, 0, math.radians(14 + rng.uniform(-5, 5))),
          lambda u, v: .003 * (u * v), 8)
policy = sheet("policy", .21, .297, POLICY, (-.13, -.18, Z + .01), (0, 0, math.radians(12)), lambda u, v: .016 * max(0, u + v - 1.35) ** 2 * 4 + .002 * math.sin(6 * u), 24)
tube("pen", [(-.27, -.33, Z + .006), (-.275, -.27, Z + .006), (-.28, -.21, Z + .006), (-.285, -.17, Z + .006)], .0045, DARK)

# ------------------------------------------------------------------ primeiro plano, fora de foco
kit.cur = "front"
e = empty((.50, -.86, Z - .015), math.radians(24))
box("fcarton", (.42, .36, .2), (0, 0, .1), CARD, e, bev=.006)
box("ftape", (.05, .362, .001), (0, 0, .2015), TAPE, e, bev=0)

# ------------------------------------------------------------------ luz
only = sys.argv[4].split(",") if len(sys.argv) > 4 else ["back", "mid", "front"]
if only[0] in ("day", "clay"):      # capítulo 08: a mesma mesa de dia, e sem os materiais
    area((-2.6, -1.4, 2.6), (.1, .3, .9), 1.7, 95, "#fff1ea")
    spot((-3.4, -1.6, 2.9), (.2, 1.7, 1.2), 900, "#ffd2b8", 46, .5, .05)
    area((1.9, -1.2, 2.3), (.6, 0, .9), 1.4, 24, "#e9d6ff")
    kit.world("#8d7f93", .55)
    mx.inputs["A"].default_value, mx.inputs["B"].default_value = 1.2, .35
else:
    # persiana: luz da rua recortada em faixas sobre a parede e as caixas
    spot((-3.4, -1.6, 2.9), (.1, 1.9, 1.35), 1050, "#bd86ff", 44, .35, .012)
    kit.cur = "back"
    for i in range(34):
        s = box("slat", (1.7, .055, .003), (-2.72, -1.0, 1.85 + i * .043), RUBBER, rot=(math.radians(1), 0, math.radians(-44)), bev=0)
        s.visible_camera = False
        LAYER["back"].remove(s)
    area((1.9, -.6, 2.3), (.7, 0, .9), .5, 10, "#c9a6ff")          # contorno frio pela direita
    area((-.7, -1.5, 2.1), (-.15, -.1, .8), .7, 7, "#ffd9e6")       # preenchimento leve sobre os papéis
    area((.6, -.75, 1.55), (.65, -.1, .95), .12, 1.6, "#ffe3ec")
    spot((1.2, .2, 2.9), (1.0, 1.75, 1.3), 34, "#ffb98a", 80, 1, .2)     # luz quente do estoque    # realce no recibo
    kit.world("#2a1c33", .12)

# ------------------------------------------------------------------ câmera e render
if only == ["receipt"]:             # capítulo 03: close no comprovante, sem camadas
    for o in LAYER["front"]:
        o.hide_render = True
    camera((.52, -.72, 1.0), (.735, -.13, .975), 46, .565, 3.2, W, SPP, 1.15)
    kit.render(OUT / "receipt.png")
    sys.exit()
if only[0] in ("day", "clay"):
    camera((-.12, -1.62, 1.2), (-.02, .1, 1.045), 34, 1.5, 5, W, SPP, .1 if only[0] == "clay" else .75)
    if only[0] == "clay":
        sc.view_layers[0].material_override = mat("clay", "#cbbcc6", .8)
    kit.render(OUT / f"{only[0]}.png")
    sys.exit()
cam = camera((-.12, -1.62, 1.2), (-.02, .1, 1.045), 34, 1.5, 3.2, W, SPP)


def pos(ob, local):
    p = world_to_camera_view(sc, cam, ob.matrix_world @ Vector(local))
    return [round(p.x * 100, 3), round((1 - p.y) * 100, 3)]


sx, sz = SW / 2, SH / 2
info = {"screen": [pos(mon, (x, -.23, SCZ + z)) for x, z in ((-sx, sz), (sx, sz), (sx, -sz), (-sx, -sz))],
        "monitor": pos(mon, (0, -.23, cz - .03)), "receipt": pos(receipt, [0, *vs[N + 8][1:]]), "policy": pos(policy, (0, 0, .01)), "note": pos(note, (0, 0, 0))}
(OUT / "scene.json").write_text(json.dumps(info, indent=1))
print(info)

for name in only:
    for k, obs in LAYER.items():
        for o in obs:
            o.visible_camera = name in ("all", k)
    kit.render(OUT / f"{name}.png")
