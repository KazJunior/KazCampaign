"""
Shared high-craft chibi sculpting utilities for KazCampaign bespoke hero miniatures (Blender 5.3).
Universal orientation: -Y = FRONT, +Y = BACK, +Z = UP (feet at Z = 0.0).
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\c47fdee1-9578-461d-a4e0-50e7d15fdf4d\scratch"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.52, metallic=0.06, emission_hex=None, emission_strength=0.0):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    r = ((hex_col >> 16) & 0xFF) / 255.0
    g = ((hex_col >> 8) & 0xFF) / 255.0
    b = (hex_col & 0xFF) / 255.0
    bsdf.inputs["Base Color"].default_value = (s2l(r), s2l(g), s2l(b), 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_hex is not None and emission_strength > 0.0:
        er = ((emission_hex >> 16) & 0xFF) / 255.0
        eg = ((emission_hex >> 8) & 0xFF) / 255.0
        eb = (emission_hex & 0xFF) / 255.0
        bsdf.inputs["Emission Color"].default_value = (s2l(er), s2l(eg), s2l(eb), 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return m


def link_bm(name, bm, mat, smooth=True):
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = smooth
    return obj


def add_sphere(name, r=0.1, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), segs=18, rings=12, mat=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=smooth)


def add_box(name, size, loc, rot=(0, 0, 0), bevel=0.014, segments=2, mat=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segments, affect="EDGES", clamp_overlap=True)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=smooth)


def add_loft(name, rings_pts, mat, cap_start=True, cap_end=True, smooth=True):
    bm = bmesh.new()
    rings = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings_pts]
    n_s = len(rings[0])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    if cap_start:
        c0 = sum((v.co for v in rings[0]), Vector()) / n_s
        v0 = bm.verts.new(c0)
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((rings[0][sn], rings[0][s], v0))
    if cap_end:
        c1 = sum((v.co for v in rings[-1]), Vector()) / n_s
        v1 = bm.verts.new(c1)
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((rings[-1][s], rings[-1][sn], v1))
    return link_bm(name, bm, mat, smooth=smooth)


def ring_ellipse(center, rx, ry, n=16, rot=(0, 0, 0), wave_amp=0.0, wave_freq=6):
    c = Vector(center)
    R = Euler(rot, "XYZ").to_matrix()
    pts = []
    for k in range(n):
        a = 2.0 * math.pi * k / n
        w = 1.0 + wave_amp * math.sin(a * wave_freq)
        pts.append(c + R @ Vector((math.cos(a) * rx * w, math.sin(a) * ry * w, 0.0)))
    return pts


def add_tube(name, pts, rads, mat, n=10, cap_start=True, cap_end=True, smooth=True):
    P = [Vector(p) for p in pts]
    rings = []
    prev_side = None
    for i, p in enumerate(P):
        if i == 0:
            d = (P[1] - P[0]).normalized()
        elif i == len(P) - 1:
            d = (P[-1] - P[-2]).normalized()
        else:
            d_sum = (P[i + 1] - P[i]).normalized() + (P[i] - P[i - 1]).normalized()
            d = d_sum.normalized() if d_sum.length > 1e-6 else (P[i + 1] - P[i]).normalized()
        if prev_side is None:
            ref = Vector((0, 0, 1)) if abs(d.z) < 0.85 else Vector((1, 0, 0))
            side = d.cross(ref).normalized()
        else:
            # Parallel transport keeps ring orientation continuous across bends (prevents candy-wrapper twist)
            side = prev_side - d * prev_side.dot(d)
            if side.length < 1e-5:
                ref = Vector((0, 0, 1)) if abs(d.z) < 0.85 else Vector((1, 0, 0))
                side = d.cross(ref).normalized()
            else:
                side.normalize()
        prev_side = side
        fwd = side.cross(d).normalized()
        r = rads[i]
        rings.append([p + side * (math.cos(2 * math.pi * k / n) * r) + fwd * (math.sin(2 * math.pi * k / n) * r) for k in range(n)])
    return add_loft(name, rings, mat, cap_start=cap_start, cap_end=cap_end, smooth=smooth)


def add_crystal(name, loc, scale=(0.05, 0.05, 0.09), rot=(0, 0, 0), mat=None):
    bm = bmesh.new()
    v_top = bm.verts.new(Vector((0, 0, scale[2])))
    v_bot = bm.verts.new(Vector((0, 0, -scale[2] * 0.8)))
    eq = [bm.verts.new(Vector((math.cos(2 * math.pi * k / 6) * scale[0], math.sin(2 * math.pi * k / 6) * scale[1], 0.0))) for k in range(6)]
    for k in range(6):
        kn = (k + 1) % 6
        bm.faces.new((v_top, eq[k], eq[kn]))
        bm.faces.new((v_bot, eq[kn], eq[k]))
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=False)


def add_ring(name, center, radius, thickness, segs=20, rot=(math.pi * 0.5, 0, 0), mat=None, smooth=True):
    c = Vector(center)
    R = Euler(rot, "XYZ").to_matrix()
    bm = bmesh.new()
    for i in range(segs):
        a0, a1 = 2 * math.pi * i / segs, 2 * math.pi * (i + 1) / segs
        p0 = c + R @ Vector((math.cos(a0) * radius, math.sin(a0) * radius, 0))
        p1 = c + R @ Vector((math.cos(a1) * radius, math.sin(a1) * radius, 0))
        r0 = R @ Vector((math.cos(a0), math.sin(a0), 0))
        r1 = R @ Vector((math.cos(a1), math.sin(a1), 0))
        nz = R @ Vector((0, 0, 1))
        t = thickness
        v0 = [bm.verts.new(p0 + r0 * t), bm.verts.new(p0 + nz * t), bm.verts.new(p0 - r0 * t), bm.verts.new(p0 - nz * t)]
        v1 = [bm.verts.new(p1 + r1 * t), bm.verts.new(p1 + nz * t), bm.verts.new(p1 - r1 * t), bm.verts.new(p1 - nz * t)]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((v0[s], v0[sn], v1[sn], v1[s]))
    return link_bm(name, bm, mat, smooth=smooth)


def add_ribbon(name, path_pts, widths, thickness, mat, side_vec=(1, 0, 0), smooth=True):
    bm = bmesh.new()
    P = [Vector(p) for p in path_pts]
    rings = []
    for i, p in enumerate(P):
        if i == 0:
            t = (P[1] - P[0]).normalized()
        elif i == len(P) - 1:
            t = (P[-1] - P[-2]).normalized()
        else:
            t = ((P[i + 1] - P[i]).normalized() + (P[i] - P[i - 1]).normalized()).normalized()
        sv = Vector(side_vec).normalized()
        n = t.cross(sv)
        if n.length < 1e-4:
            n = Vector((0, 0, 1))
        else:
            n.normalize()
        sv = n.cross(t).normalized()
        w, th = widths[i] * 0.5, thickness * 0.5
        rings.append([
            bm.verts.new(p - sv * w - n * th),
            bm.verts.new(p + sv * w - n * th),
            bm.verts.new(p + sv * w + n * th),
            bm.verts.new(p - sv * w + n * th),
        ])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    bm.faces.new((rings[0][3], rings[0][2], rings[0][1], rings[0][0]))
    bm.faces.new((rings[-1][0], rings[-1][1], rings[-1][2], rings[-1][3]))
    return link_bm(name, bm, mat, smooth=smooth)


def add_chibi_hood(name, head_z, mat_hood, mat_trim=None):
    """Open-front rounded chibi hood framing the head without ever covering the face."""
    # Back & top dome shell shifted cleanly to +Y so forehead/cheeks never clip
    add_sphere(name + "_back", r=0.252, loc=(0, 0.078, head_z + 0.04), scale=(1.06, 0.94, 0.96), segs=20, rings=14, mat=mat_hood)
    # Pointed tail curving softly down the back (+Y)
    add_tube(name + "_tail", [(0, 0.23, head_z + 0.14), (0, 0.35, head_z + 0.10), (0, 0.43, head_z + 0.01)], [0.125, 0.072, 0.016], mat=mat_hood, n=10)
    # Rolled open-front rim framing cheeks & forehead
    pts = []
    for k in range(15):
        a = -math.pi * 0.22 + k * (math.pi * 1.44 / 14)  # U-arch over top & sides, open at chin
        x = math.cos(a) * 0.238
        z = head_z + 0.02 + math.sin(a) * 0.228
        y = -0.145 - 0.04 * max(0.0, math.sin(a))
        pts.append((x, y, z))
    add_tube(name + "_rim", pts, [0.036] * len(pts), mat=mat_trim or mat_hood, n=8)


def finalize_and_preview(key, target_h=1.05, rim_color=(0.6, 0.85, 1.0)):
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
            mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    sc = target_h / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * sc, (o.location.y - cy) * sc, (o.location.z - mn.z) * sc))
        o.scale = o.scale * sc
    bpy.context.view_layer.update()

    out_glb = os.path.join(MODELS_DIR, f"{key}.glb")
    os.makedirs(os.path.dirname(out_glb), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=False,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
    )
    tri_count = sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons)
    print(f"[CHIBI GLB] {key}.glb ({os.path.getsize(out_glb):,} bytes, {tri_count:,} tris)")

    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 720
    scene.render.resolution_y = 640
    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.018, 0.022, 0.042, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.40, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0x1E3A8A, roughness=0.40, metallic=0.15))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.2, 2.6), 195, (1.0, 0.96, 0.92), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.2, 2.0, 2.4), 145, rim_color, (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.0, -2.0, 1.2), 75, (0.88, 0.92, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 48
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    for tag, cam_loc in [
        ("front34", Vector((0.65, -2.45, 0.92))),
        ("back",    Vector((0.65,  2.45, 0.95))),
    ]:
        cam.location = cam_loc
        cam.rotation_euler = (Vector((0, 0, 0.50)) - cam_loc).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(PREVIEW_DIR, f"preview_{key}_{tag}.png")
        bpy.ops.render.render(write_still=True)

