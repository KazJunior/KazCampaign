"""
Shared Boss-Grade Faceted Low-Poly Monster Sculpting Library (Blender 5.3).
Matches the exact faceted low-poly boss & Golem de Basalto design standard:
- Single joined multi-material flat-shaded GLB (use_smooth = False, triangulated)
- Zero image textures (pure PBR + emissive cores/eyes/fissures) -> ~45-120 KB per GLB!
- Universal orientation: -Y = FRONT (+Z in Three.js), +Y = BACK, +Z = UP (grounded at Z=0.0)
- Normalized cleanly to fit 1x1 tactical tiles while preserving imposing silhouettes.
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.58, metallic=0.18, emission_hex=None, emission_strength=0.0):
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


def link_flat(name, bm, mats, mat_idx_default=0):
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for mm in mats:
        obj.data.materials.append(mm)
    for p in obj.data.polygons:
        p.use_smooth = False
        if p.material_index >= len(mats):
            p.material_index = mat_idx_default
    return obj


def add_loft(name, rings_pts, mats, mat_per_ring=None, cap_start=True, cap_end=True):
    bm = bmesh.new()
    rings = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings_pts]
    n_s = len(rings[0])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        mi = mat_per_ring[i] if mat_per_ring else 0
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi
    if cap_start:
        c0 = sum((v.co for v in rings[0]), Vector()) / n_s
        v0 = bm.verts.new(c0)
        mi0 = mat_per_ring[0] if mat_per_ring else 0
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((rings[0][sn], rings[0][s], v0)).material_index = mi0
    if cap_end:
        c1 = sum((v.co for v in rings[-1]), Vector()) / n_s
        v1 = bm.verts.new(c1)
        mi1 = mat_per_ring[-1] if mat_per_ring else 0
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((rings[-1][s], rings[-1][sn], v1)).material_index = mi1
    return link_flat(name, bm, mats)


def hex_ring(center, rx, ry, n=6, rot=(0, 0, 0), front_peak=1.0, wave_amp=0.0, wave_freq=4):
    c = Vector(center)
    R = Euler(rot, "XYZ").to_matrix()
    pts = []
    for k in range(n):
        a = 2.0 * math.pi * k / n
        w = 1.0 + wave_amp * math.sin(a * wave_freq)
        x = math.cos(a) * rx * w
        y = math.sin(a) * ry * w
        if y < -ry * 0.6:
            y *= front_peak
        pts.append(c + R @ Vector((x, y, 0.0)))
    return pts


def add_limb_tube(name, joints, radii_xy, mats, n=6, mat_per_seg=None):
    rings = []
    P = [Vector(j) for j in joints]
    for i, p in enumerate(P):
        if i == 0:
            d = (P[1] - P[0]).normalized()
        elif i == len(P) - 1:
            d = (P[-1] - P[-2]).normalized()
        else:
            d = ((P[i + 1] - P[i]).normalized() + (P[i] - P[i - 1]).normalized()).normalized()
        ref = Vector((0, -1, 0)) if abs(d.y) < 0.85 else Vector((1, 0, 0))
        side = d.cross(ref).normalized()
        fwd = side.cross(d).normalized()
        rx, ry = radii_xy[i] if isinstance(radii_xy[i], (tuple, list)) else (radii_xy[i], radii_xy[i])
        rings.append([p + side * (math.cos(2 * math.pi * k / n) * rx) + fwd * (math.sin(2 * math.pi * k / n) * ry) for k in range(n)])
    return add_loft(name, rings, mats, mat_per_ring=mat_per_seg)


def add_box_flat(name, size, loc, rot=(0, 0, 0), mats=None, mi=0, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    for f in bm.faces:
        f.material_index = mi
    return link_flat(name, bm, mats, mi)


def add_icosa_flat(name, center, radius, subdiv=1, scale=(1, 1, 1), rot=(0, 0, 0), mats=None, mi=0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(center)) @ R, verts=bm.verts)
    for f in bm.faces:
        f.material_index = mi
    return link_flat(name, bm, mats, mi)


def add_diamond_gem(name, center, right_v, fwd_v, up_v, w, d, h, mats, mi=3):
    c = Vector(center)
    rv = Vector(right_v).normalized()
    fv = Vector(fwd_v).normalized()
    uv = Vector(up_v).normalized()
    bm = bmesh.new()
    v_top = bm.verts.new(c + uv * h)
    v_bot = bm.verts.new(c - uv * h)
    eq = [bm.verts.new(c + rv * w), bm.verts.new(c + fv * d), bm.verts.new(c - rv * w), bm.verts.new(c - fv * d)]
    for i in range(4):
        inext = (i + 1) % 4
        bm.faces.new((v_top, eq[i], eq[inext])).material_index = mi
        bm.faces.new((v_bot, eq[inext], eq[i])).material_index = mi
    return link_flat(name, bm, mats, mi)


def add_hex_pillar(name, base_loc, direction, length, r_base, r_top, mats, mi_body=1, mi_cap=2, n=6):
    d = Vector(direction).normalized()
    ref = Vector((0, -1, 0)) if abs(d.y) < 0.85 else Vector((1, 0, 0))
    side = d.cross(ref).normalized()
    fwd = side.cross(d).normalized()
    b = Vector(base_loc)
    def mk(pos, r, tilt=0.0):
        return [pos + side * (math.cos(2 * math.pi * k / n) * r) + fwd * (math.sin(2 * math.pi * k / n) * r) + d * (math.sin(2 * math.pi * k / n) * tilt) for k in range(n)]
    rings = [mk(b, r_base), mk(b + d * (length * 0.60), (r_base + r_top) * 0.52), mk(b + d * (length * 0.90), r_top, r_top * 0.25), mk(b + d * length, r_top * 0.65, r_top * 0.30)]
    return add_loft(name, rings, mats, mat_per_ring=[mi_body, mi_body, mi_cap])


def add_ribbon(name, path_pts, widths, thickness, mats, mi=0, side_vec=(1, 0, 0)):
    bm = bmesh.new()
    P = [Vector(p) for p in path_pts]
    rings = []
    for i, p in enumerate(P):
        t = (P[1] - P[0]).normalized() if i == 0 else ((P[-1] - P[-2]).normalized() if i == len(P) - 1 else ((P[i + 1] - P[i]).normalized() + (P[i] - P[i - 1]).normalized()).normalized())
        sv = Vector(side_vec).normalized()
        n = t.cross(sv)
        n = Vector((0, 0, 1)) if n.length < 1e-4 else n.normalized()
        sv = n.cross(t).normalized()
        w, th = widths[i] * 0.5, thickness * 0.5
        rings.append([bm.verts.new(p - sv * w - n * th), bm.verts.new(p + sv * w - n * th), bm.verts.new(p + sv * w + n * th), bm.verts.new(p - sv * w + n * th)])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi
    bm.faces.new((rings[0][3], rings[0][2], rings[0][1], rings[0][0])).material_index = mi
    bm.faces.new((rings[-1][0], rings[-1][1], rings[-1][2], rings[-1][3])).material_index = mi
    return link_flat(name, bm, mats, mi)


def add_halo_ring(name, center, radius, thickness, segs=12, rot=(math.pi * 0.5, 0, 0), mats=None, mi=3, gap_every=None):
    c = Vector(center)
    R = Euler(rot, "XYZ").to_matrix()
    bm = bmesh.new()
    for i in range(segs):
        if gap_every and (i % gap_every == 0):
            continue
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * (i + (0.82 if gap_every else 1.0)) / segs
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
            bm.faces.new((v0[s], v0[sn], v1[sn], v1[s])).material_index = mi
        if gap_every:
            bm.faces.new((v0[3], v0[2], v0[1], v0[0])).material_index = mi
            bm.faces.new((v1[0], v1[1], v1[2], v1[3])).material_index = mi
    return link_flat(name, bm, mats, mi)


def add_bat_wings(name, origin_y, origin_z, span, height, mats, mi_bone=2, mi_web=1):
    """Dramatic faceted dragon/demon/gargoyle bat wings sweeping cleanly behind (+Y)."""
    for sx in (-1, 1):
        p0 = Vector((sx * 0.14, origin_y, origin_z))
        p1 = Vector((sx * (span * 0.45), origin_y + 0.18, origin_z + height * 0.55))
        p2 = Vector((sx * span, origin_y + 0.30, origin_z + height * 0.85))
        p3 = Vector((sx * (span * 0.85), origin_y + 0.34, origin_z - height * 0.15))
        p4 = Vector((sx * (span * 0.45), origin_y + 0.24, origin_z - height * 0.25))
        add_limb_tube(f"{name}_arm_{sx}", [p0, p1, p2], [0.036, 0.028, 0.012], mats, n=5, mat_per_seg=[mi_bone, mi_bone])
        add_limb_tube(f"{name}_sp1_{sx}", [p1, p3], [0.020, 0.008], mats, n=5, mat_per_seg=[mi_bone])
        add_limb_tube(f"{name}_sp2_{sx}", [p1, p4], [0.020, 0.008], mats, n=5, mat_per_seg=[mi_bone])
        # Faceted wing membrane
        bm = bmesh.new()
        vs = [bm.verts.new(p0), bm.verts.new(p1), bm.verts.new(p2), bm.verts.new(p3), bm.verts.new(p4)]
        vs_b = [bm.verts.new(v.co + Vector((0, 0.022, 0))) for v in vs]
        for tri in ((0, 1, 4), (1, 3, 4), (1, 2, 3)):
            bm.faces.new((vs[tri[0]], vs[tri[1]], vs[tri[2]])).material_index = mi_web
            bm.faces.new((vs_b[tri[2]], vs_b[tri[1]], vs_b[tri[0]])).material_index = mi_web
        link_flat(f"{name}_web_{sx}", bm, mats, mi_web)


def add_blade_wings(name, origin_y, origin_z, span, height, mats, mi_frame=2, mi_blade=3):
    """Layered razor/angelic seraph wings made of glowing faceted blades behind (+Y)."""
    for sx in (-1, 1):
        for k, (ang_z, l_mult) in enumerate([(0.65, 1.0), (0.30, 0.92), (-0.05, 0.80), (-0.40, 0.65)]):
            base = Vector((sx * 0.16, origin_y + 0.04, origin_z + 0.08 - k * 0.06))
            tip = base + Vector((sx * span * l_mult, 0.20 + k * 0.03, height * ang_z))
            mid = base.lerp(tip, 0.5)
            d = (tip - base).normalized()
            add_ribbon(f"{name}_f_{sx}_{k}", [base, mid, tip], [0.055, 0.085, 0.012], 0.020, mats, mi=mi_blade if k % 2 == 0 else mi_frame, side_vec=(0, 1, 0))


def add_weapon_sword(name, hand, direction, length, width, mats, mi_hilt=2, mi_blade=1, mi_edge=3):
    d = Vector(direction).normalized()
    ref = Vector((0, 0, 1)) if abs(d.z) < 0.85 else Vector((1, 0, 0))
    side = d.cross(ref).normalized()
    fwd = side.cross(d).normalized()
    h = Vector(hand)
    add_limb_tube(name + "_grip", [h - d * 0.12, h + d * 0.06], [0.022, 0.024], mats, n=6, mat_per_seg=[mi_hilt])
    add_limb_tube(name + "_guard", [h + d * 0.07 - side * (width * 2.2), h + d * 0.07 + side * (width * 2.2)], [0.024, 0.024], mats, n=6, mat_per_seg=[mi_hilt])
    bm = bmesh.new()
    rings = []
    for t, w, th in [(0.0, width, width * 0.34), (0.25, width * 0.96, width * 0.30), (0.78, width * 0.72, width * 0.22), (1.0, 0.004, 0.003)]:
        p = h + d * (0.08 + t * length)
        rings.append([bm.verts.new(p + side * w), bm.verts.new(p + fwd * th), bm.verts.new(p - side * w), bm.verts.new(p - fwd * th)])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi_edge if s in (0, 3) else mi_blade
    link_flat(name + "_bl", bm, mats, mi_blade)


def add_weapon_staff(name, hand, direction, length, mats, mi_shaft=0, mi_head=2, mi_gem=3):
    d = Vector(direction).normalized()
    ref = Vector((1, 0, 0)) if abs(d.x) < 0.85 else Vector((0, 1, 0))
    side = d.cross(ref).normalized()
    fwd = side.cross(d).normalized()
    h = Vector(hand)
    bot = h - d * (length * 0.45)
    top = h + d * (length * 0.55)
    add_limb_tube(name + "_sh", [bot, h, top], [0.024, 0.026, 0.030], mats, n=6, mat_per_seg=[mi_shaft, mi_shaft])
    for sx in (-1, 1):
        add_limb_tube(f"{name}_p_{sx}", [top, top + side * (sx * 0.11) + d * 0.09, top + side * (sx * 0.06) + d * 0.22], [0.022, 0.018, 0.008], mats, n=5, mat_per_seg=[mi_head, mi_head])
    add_diamond_gem(name + "_gem", top + d * 0.13, side, fwd, d, 0.065, 0.065, 0.115, mats, mi_gem)


def finalize_monster(key, target_h=1.05):
    """Joins all meshes into a single flat-shaded multi-material GLB grounded cleanly at Z=0."""
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    mob = bpy.context.view_layer.objects.active
    mob.name = key
    for p in mob.data.polygons:
        p.use_smooth = False

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in mob.bound_box:
        w = mob.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = target_h / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    mob.location = Vector((-cx * scale, -cy * scale, -mn.z * scale))
    mob.scale = mob.scale * scale
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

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
    tri_count = sum(len(p.vertices) - 2 for p in mob.data.polygons)
    print(f"[MOB GLB] {key}.glb ({os.path.getsize(out_glb):,} bytes, {tri_count:,} tris)")
    return out_glb

