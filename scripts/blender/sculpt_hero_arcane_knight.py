"""
Custom High-Craft Chibi Miniature Sculpt: Cavaleiro Mágico (arcane_knight.glb) — Built 100% from scratch in Blender 5.3.
Matches the charming chunky chibi tabletop miniature proportions of Druída & Guerreiro:
- Unique young heroic spellblade face: expressive dark eyes with cyan catchlights, determined brows,
  swept spiky silver-white hair with layered bangs & side locks
- Sleek silver-and-cyan winged arcane circlet with glowing cyan forehead diamond & temple wing-fins
- Gleaming silver-steel cuirass with inlaid glowing cyan arcane core, teal-blue tunic & split front tabard,
  asymmetric silver pauldrons with cyan trim, armored greaves & boots, flowing royal-cyan back cape
- Right hand firmly gripping the ornate silver hilt of his Blazing Crystalline Sword of Light
- Left hand armored gauntlet raised forward channeling a glowing cyan Arcane Hex-Sigil

Orientation convention:
  -Y = FRONT (faces +Z camera in Three.js after export_yup=True)
  +Y = BACK
  +Z = UP    (grounded cleanly at Z = 0.0)
  +X = Character's LEFT  (viewer's right from front)
  -X = Character's RIGHT (viewer's left from front)
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "arcane_knight.glb"))
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\c47fdee1-9578-461d-a4e0-50e7d15fdf4d\scratch"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.45, metallic=0.10, emission_hex=None, emission_strength=0.0):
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


def ring_ellipse(center, rx, ry, n=16, rot=(0, 0, 0)):
    c = Vector(center)
    R = Euler(rot, "XYZ").to_matrix()
    return [c + R @ Vector((math.cos(2 * math.pi * k / n) * rx, math.sin(2 * math.pi * k / n) * ry, 0.0)) for k in range(n)]


def add_tube(name, pts, rads, mat, n=10, cap_start=True, cap_end=True, smooth=True):
    P = [Vector(p) for p in pts]
    rings = []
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


def add_ring_poly(name, center, radius, thickness, segs=6, rot=(math.pi * 0.5, 0, 0), mat=None):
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
    return link_bm(name, bm, mat, smooth=False)


def add_hair_spike(name, base_loc, tip_loc, r_base=0.052, mat=None):
    b = Vector(base_loc)
    t = Vector(tip_loc)
    mid = b.lerp(t, 0.55) + Vector((0, 0.015, 0.015))
    return add_tube(name, [b, mid, t], [r_base, r_base * 0.62, 0.008], mat=mat, n=8)


def build_arcane_knight():
    clear_scene()

    m_skin   = make_mat("skin",       0xF2C9A8, roughness=0.60, metallic=0.0)
    m_eye    = make_mat("eye_dark",   0x121826, roughness=0.12, metallic=0.05)
    m_iris   = make_mat("eye_cyan",   0x38BDF8, roughness=0.10, emission_hex=0x06B6D4, emission_strength=1.8)
    m_catch  = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair   = make_mat("hair_silv",  0xDCE7F5, roughness=0.48, metallic=0.12)
    m_silver = make_mat("plate_silv", 0xCBD5E1, roughness=0.26, metallic=0.84)
    m_navy   = make_mat("navy_suit",  0x1E3A5F, roughness=0.52, metallic=0.22)
    m_teal   = make_mat("teal_cloth", 0x0891B2, roughness=0.50, metallic=0.15)
    m_gold   = make_mat("gold_trim",  0xEAB308, roughness=0.28, metallic=0.86)
    m_cyan   = make_mat("light_cyan", 0x22D3EE, roughness=0.10, metallic=0.05, emission_hex=0x06B6D4, emission_strength=3.0)
    m_blade  = make_mat("blade_glow", 0x67E8F9, roughness=0.08, metallic=0.10, emission_hex=0x22D3EE, emission_strength=3.2)

    # =========================================================================
    # 1. ARMORED CHIBI GREAVES & BOOTS (Z = 0.00 .. 0.22)
    # =========================================================================
    for sx in (-1, 1):
        lx = sx * 0.105
        add_sphere(f"boot_{sx}", r=0.068, loc=(lx, -0.025, 0.052), scale=(0.95, 1.28, 0.76), mat=m_silver)
        add_loft(f"greave_{sx}", [
            ring_ellipse((lx, 0.0, 0.06), 0.062, 0.066, n=12),
            ring_ellipse((lx, 0.0, 0.17), 0.068, 0.072, n=12),
        ], mat=m_silver)
        add_crystal(f"knee_{sx}", (lx, -0.072, 0.165), scale=(0.028, 0.018, 0.036), mat=m_cyan)
        add_loft(f"thigh_{sx}", [
            ring_ellipse((lx, 0.0, 0.16), 0.060, 0.062, n=12),
            ring_ellipse((lx, 0.0, 0.25), 0.064, 0.066, n=12),
        ], mat=m_navy)

    # =========================================================================
    # 2. SILVER SPELLBLADE CUIRASS, TUNIC, TABARD & PAULDRONS (Z = 0.18 .. 0.52)
    # =========================================================================
    add_loft("cuirass", [
        ring_ellipse((0, 0.0, 0.21), 0.195, 0.175, n=16),
        ring_ellipse((0, 0.0, 0.34), 0.210, 0.188, n=16),
        ring_ellipse((0, 0.0, 0.46), 0.220, 0.192, n=16),
        ring_ellipse((0, 0.0, 0.52), 0.165, 0.150, n=16),
    ], mat=m_silver)
    # Armored chest crest & glowing cyan core
    add_box("chest_plate", (0.24, 0.10, 0.16), (0, -0.155, 0.40), bevel=0.022, mat=m_navy)
    add_crystal("chest_core", (0, -0.212, 0.405), scale=(0.042, 0.022, 0.058), mat=m_cyan)
    # Belt + front royal-teal arcane tabard
    add_loft("belt", [
        ring_ellipse((0, 0.0, 0.260), 0.214, 0.194, n=16),
        ring_ellipse((0, 0.0, 0.312), 0.214, 0.194, n=16),
    ], mat=m_navy)
    add_box("buckle", (0.088, 0.042, 0.068), (0, -0.195, 0.286), bevel=0.012, mat=m_gold)
    add_box("tabard_front", (0.135, 0.026, 0.175), (0, -0.198, 0.175), rot=(-0.08, 0, 0), bevel=0.007, mat=m_teal)
    # Side hip tassets
    for sx in (-1, 1):
        add_box(f"tasset_{sx}", (0.085, 0.145, 0.13), (sx * 0.205, 0.0, 0.22), rot=(0, sx * -0.22, 0), bevel=0.014, mat=m_silver)

    # Sculpted Silver Pauldrons with glowing cyan rune trim
    for sx in (-1, 1):
        add_sphere(f"pauldron_{sx}", r=0.105, loc=(sx * 0.225, 0.0, 0.485), scale=(1.12, 1.05, 0.78), mat=m_silver)
        add_crystal(f"pauld_gem_{sx}", (sx * 0.275, -0.03, 0.495), scale=(0.025, 0.022, 0.042), rot=(0, sx * 0.45, 0), mat=m_cyan)

    # Flowing Royal-Cyan Back Cape (+Y)
    add_loft("cape", [
        ring_ellipse((0, 0.14, 0.49), 0.18, 0.040, n=10),
        ring_ellipse((0, 0.21, 0.34), 0.24, 0.040, n=10),
        ring_ellipse((0, 0.26, 0.14), 0.29, 0.038, n=10),
    ], mat=m_teal)

    # =========================================================================
    # 3. CHUNKY CHIBI ARMS, SWORD OF LIGHT & ARCANE SIGIL
    # =========================================================================
    # Right Arm (-X): Firmly gripping the Blazing Sword of Light!
    r_hand = Vector((-0.285, -0.155, 0.375))
    add_tube("arm_R", [(-0.190, 0.0, 0.46), (-0.255, -0.075, 0.41), (-0.278, -0.135, 0.38)], [0.065, 0.058, 0.055], mat=m_silver, n=12)
    add_sphere("gaunt_R", r=0.058, loc=r_hand, mat=m_navy)

    # Blazing Crystalline Sword of Light anchored directly inside r_hand!
    s_dir = Vector((-0.14, -0.34, 0.93)).normalized()
    s_side = s_dir.cross(Vector((0, 1, 0))).normalized()
    s_fwd = s_side.cross(s_dir).normalized()
    # Grip + Pommel
    add_tube("sword_grip", [r_hand - s_dir * 0.11, r_hand + s_dir * 0.08], [0.022, 0.024], mat=m_navy, n=8)
    add_crystal("sword_pommel", r_hand - s_dir * 0.13, scale=(0.036, 0.036, 0.040), mat=m_gold)
    # Winged Silver Crossguard
    add_tube("sword_guard", [r_hand + s_dir * 0.09 - s_side * 0.14, r_hand + s_dir * 0.09 + s_side * 0.14], [0.026, 0.026], mat=m_silver, n=8)
    add_crystal("sword_guard_gem", r_hand + s_dir * 0.10 - s_fwd * 0.025, scale=(0.030, 0.020, 0.036), mat=m_cyan)
    # Radiant Faceted Cyan Light-Blade
    bm = bmesh.new()
    segs = [0.00, 0.18, 0.78, 1.00]
    ws = [0.052, 0.062, 0.048, 0.004]
    ths = [0.020, 0.022, 0.016, 0.003]
    b_rings = []
    for t, w, th in zip(segs, ws, ths):
        p = r_hand + s_dir * (0.10 + t * 0.68)
        b_rings.append([
            bm.verts.new(p + s_side * w),
            bm.verts.new(p + s_fwd * th),
            bm.verts.new(p - s_side * w),
            bm.verts.new(p - s_fwd * th),
        ])
    for i in range(len(b_rings) - 1):
        ra, rb = b_rings[i], b_rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    bm.faces.new((b_rings[0][3], b_rings[0][2], b_rings[0][1], b_rings[0][0]))
    bm.faces.new((b_rings[-1][0], b_rings[-1][1], b_rings[-1][2], b_rings[-1][3]))
    link_bm("light_blade", bm, m_blade, smooth=False)

    # Left Arm (+X): Raised casting a glowing geometric cyan Arcane Hex-Sigil!
    l_hand = Vector((0.285, -0.175, 0.415))
    add_tube("arm_L", [(0.190, 0.0, 0.46), (0.255, -0.085, 0.43), (0.275, -0.155, 0.418)], [0.065, 0.058, 0.055], mat=m_silver, n=12)
    add_sphere("gaunt_L", r=0.056, loc=l_hand, mat=m_navy)
    add_ring_poly("arcane_sigil", (l_hand.x + 0.02, l_hand.y - 0.11, l_hand.z + 0.02), 0.135, 0.014, segs=6, rot=(math.pi * 0.5, 0, 0.25), mat=m_cyan)
    add_crystal("sigil_core", (l_hand.x + 0.02, l_hand.y - 0.11, l_hand.z + 0.02), scale=(0.038, 0.038, 0.055), mat=m_blade)

    # =========================================================================
    # 4. UNIQUE HEROIC CHIBI SPELLBLADE HEAD, SPIKY SILVER HAIR & WINGED CIRCLET
    # =========================================================================
    head_c = Vector((0, 0.0, 0.700))
    add_sphere("head", r=0.222, loc=head_c, scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"ear_{sx}", r=0.048, loc=(sx * 0.220, 0.01, 0.690), scale=(0.65, 0.90, 1.02), mat=m_skin)
    add_sphere("nose", r=0.030, loc=(0, -0.218, 0.672), scale=(1.10, 0.85, 0.80), mat=m_skin)
    # Expressive dark eyes with glowing cyan lower iris + white catchlight + heroic arched brows
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.080, -0.200, 0.708), scale=(0.88, 0.55, 1.15), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.018, loc=(sx * 0.080, -0.212, 0.696), scale=(0.9, 0.4, 0.8), mat=m_iris)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.072, -0.216, 0.720), mat=m_catch)
        add_box(f"brow_{sx}", (0.072, 0.028, 0.020), (sx * 0.080, -0.205, 0.754), rot=(0.0, sx * -0.22, 0.0), bevel=0.006, mat=m_hair)

    # Swept Spiky Silver-White Hero Hair (completely distinct silhouette!)
    add_sphere("hair_cap", r=0.228, loc=(0, 0.020, 0.736), scale=(1.03, 0.98, 0.86), segs=20, rings=14, mat=m_hair)
    # Layered front bangs nestled cleanly below circlet & spiky swept crown locks above
    hair_spikes = [
        ((-0.14, -0.165, 0.805), (-0.19, -0.205, 0.700), 0.046),
        ((-0.065, -0.180, 0.810), (-0.10, -0.215, 0.735), 0.042),
        (( 0.065, -0.180, 0.810), ( 0.10, -0.215, 0.735), 0.042),
        (( 0.14, -0.165, 0.805), ( 0.19, -0.205, 0.700), 0.046),
        (( 0.00,  0.02, 0.90), ( 0.00,  0.16, 1.03), 0.068),
        ((-0.12,  0.02, 0.88), (-0.24,  0.14, 0.98), 0.060),
        (( 0.12,  0.02, 0.88), ( 0.24,  0.14, 0.98), 0.060),
        ((-0.18,  0.04, 0.78), (-0.28,  0.14, 0.76), 0.052),
        (( 0.18,  0.04, 0.78), ( 0.28,  0.14, 0.76), 0.052),
    ]
    for i, (b_pt, t_pt, rb) in enumerate(hair_spikes):
        add_hair_spike(f"hspike_{i}", b_pt, t_pt, r_base=rb, mat=m_hair)

    # Sleek Silver Arcane Circlet wrapping cleanly outside hair_cap + Forehead Cyan Diamond
    add_ring_poly("circlet", (0, 0.018, 0.840), 0.244, 0.017, segs=16, rot=(0, 0, 0), mat=m_silver)
    add_crystal("circlet_gem", (0, -0.240, 0.855), scale=(0.036, 0.020, 0.056), mat=m_cyan)
    for sx in (-1, 1):
        add_crystal(f"wing_fin_{sx}", (sx * 0.262, 0.018, 0.875), scale=(0.022, 0.055, 0.095), rot=(0.45, sx * -0.55, 0), mat=m_silver)

    # =========================================================================
    # 5. NORMALIZE TO 1.05 HEIGHT, GROUND AT Z=0 & EXPORT COMPACT .GLB
    # =========================================================================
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
    sc = 1.05 / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * sc, (o.location.y - cy) * sc, (o.location.z - mn.z) * sc))
        o.scale = o.scale * sc
    bpy.context.view_layer.update()

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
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
    print(f"[ARCANE KNIGHT CHIBI GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    if os.environ.get("SKIP_PREVIEW"):
        return

    # =========================================================================
    # 6. RENDER MULTI-ANGLE EEVEE PREVIEWS
    # =========================================================================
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

    add_light("key", "AREA", (-1.8, -3.2, 2.6), 190, (1.0, 0.96, 0.92), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.2, 2.0, 2.4), 145, (0.35, 0.88, 1.0), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.0, -2.0, 1.2), 70, (0.85, 0.92, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 48
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    for fname, cam_loc in [
        ("preview_ak_front34.png", Vector((0.65, -2.45, 0.92))),
        ("preview_ak_left34.png",  Vector((-1.45, -2.05, 0.88))),
        ("preview_ak_back.png",    Vector((0.65,  2.45, 0.95))),
    ]:
        cam.location = cam_loc
        cam.rotation_euler = (Vector((0, 0, 0.50)) - cam_loc).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(PREVIEW_DIR, fname)
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build_arcane_knight()

