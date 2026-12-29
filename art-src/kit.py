"""Peças comuns às cenas: materiais, formas, luzes e render."""
import math
import random
from pathlib import Path

import bpy
from mathutils import Vector

TEX = Path(__file__).resolve().parent / "tex"
rng = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
LAYER = {"back": [], "mid": [], "front": []}
cur = "back"


def lin(h):
    h = h.lstrip("#")
    return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)


def mat(name, color, rough=.5, metal=0, bump=0, scale=60, vary=0, emit=0, tex=None, stretch=(1, 1, 1), coat=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = lin(color)
        b.inputs["Emission Strength"].default_value = emit
    if tex:
        t = n.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(str(TEX / f"{tex}.png"))
        t.extension = "EXTEND"
        l.new(t.outputs["Color"], b.inputs["Base Color"])
    if bump or vary:
        co, mp, no = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping"), n.new("ShaderNodeTexNoise")
        mp.inputs["Scale"].default_value = stretch
        no.inputs["Scale"].default_value = scale
        no.inputs["Detail"].default_value = 8
        l.new(co.outputs["Object"], mp.inputs["Vector"])
        l.new(mp.outputs["Vector"], no.inputs["Vector"])
        if bump:
            bp = n.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = bump
            bp.inputs["Distance"].default_value = .002
            l.new(no.outputs["Fac"], bp.inputs["Height"])
            l.new(bp.outputs["Normal"], b.inputs["Normal"])
        if vary and not tex:
            r = n.new("ShaderNodeValToRGB")
            c = lin(color)
            r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .32, .7
            r.color_ramp.elements[0].color = tuple(v * (1 - vary) for v in c[:3]) + (1,)
            r.color_ramp.elements[1].color = tuple(min(1, v * (1 + vary)) for v in c[:3]) + (1,)
            l.new(no.outputs["Fac"], r.inputs["Fac"])
            l.new(r.outputs["Color"], b.inputs["Base Color"])
    return m


def add(ob, m=None, parent=None):
    sc.collection.objects.link(ob)
    if m:
        ob.data.materials.append(m)
    if parent:
        ob.parent = parent
    LAYER[cur].append(ob)
    return ob


def mesh(name, verts, faces, m, parent=None, smooth=False, uv=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uv:
        lay = me.uv_layers.new()
        for loop in me.loops:
            lay.data[loop.index].uv = uv[loop.vertex_index]
    me.update()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return add(bpy.data.objects.new(name, me), m, parent)


def bevel(ob, w=.004, seg=3):
    b = ob.modifiers.new("b", "BEVEL")
    b.width, b.segments, b.limit_method, b.harden_normals = w, seg, "ANGLE", False
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def box(name, size, loc, m, parent=None, rot=(0, 0, 0), bev=.004, taper=1.0, seg=3):
    """taper encolhe a face de trás (+y): usado no corpo do monitor."""
    x, y, z = (s / 2 for s in size)
    t = taper
    v = [(-x, -y, -z), (x, -y, -z), (x * t, y, -z * t), (-x * t, y, -z * t), (-x, -y, z), (x, -y, z), (x * t, y, z * t), (-x * t, y, z * t)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    ob = mesh(name, v, f, m, parent)
    ob.location, ob.rotation_euler = loc, rot
    return bevel(ob, bev, seg) if bev else ob


def lathe(name, prof, m, loc, seg=64, parent=None):
    v, f, k = [], [], len(prof)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v += [(r * math.cos(a), r * math.sin(a), z) for r, z in prof]
    for i in range(seg):
        j = (i + 1) % seg
        f += [(i * k + q, j * k + q, j * k + q + 1, i * k + q + 1) for q in range(k - 1)]
    ob = mesh(name, v, f, m, parent, smooth=True)
    ob.location = loc
    return ob


def tube(name, pts, r, m, parent=None, cyclic=False):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.resolution_u = "3D", r, 6, 16
    s = c.splines.new("NURBS")
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (*q, 1)
    s.use_endpoint_u, s.order_u, s.use_cyclic_u = True, 4, cyclic
    return add(bpy.data.objects.new(name, c), m, parent)


def sheet(name, w, h, m, loc, rot, curl=lambda u, v: 0, n=24, parent=None):
    """Folha de papel deitada em x/y, com ondulação em z."""
    vs, fs, uv = [], [], []
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n, j / n
            vs.append(((u - .5) * w, (v - .5) * h, curl(u, v)))
            uv.append((u, v))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            fs.append((a, a + 1, a + n + 2, a + n + 1))
    ob = mesh(name, vs, fs, m, parent, True, uv)
    ob.location, ob.rotation_euler = loc, rot
    return ob


def empty(loc, rotz=0):
    e = bpy.data.objects.new("e", None)
    e.location, e.rotation_euler = loc, (0, 0, rotz)
    sc.collection.objects.link(e)
    return e


def area(loc, target, size, power, color, sy=None):
    d = bpy.data.lights.new("a", "AREA")
    d.energy, d.color, d.size = power, lin(color)[:3], size
    if sy:
        d.shape, d.size_y = "RECTANGLE", sy
    o = bpy.data.objects.new("a", d)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
    return o


def spot(loc, target, power, color, angle, blend=.6, r=.02):
    d = bpy.data.lights.new("s", "SPOT")
    d.energy, d.color, d.spot_size, d.spot_blend, d.shadow_soft_size = power, lin(color)[:3], math.radians(angle), blend, r
    o = bpy.data.objects.new("s", d)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)


def world(color, strength):
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = lin(color)
    w.node_tree.nodes["Background"].inputs[1].default_value = strength


def camera(loc, aim, lens, focus, fstop, width, spp, exposure=.35):
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.location = loc
    cam.rotation_euler = (Vector(aim) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    cam.data.dof.use_dof, cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = True, focus, fstop
    sc.render.resolution_x, sc.render.resolution_y = width, round(width * 9 / 16)
    sc.render.engine = "CYCLES"
    sc.cycles.samples, sc.cycles.use_denoising, sc.cycles.denoiser = spp, True, "OPENIMAGEDENOISE"
    sc.cycles.max_bounces = 6
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = exposure
    bpy.context.view_layer.update()
    return cam


def render(path):
    sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
