"""
Custom High-Craft Chibi Miniature Sculpt: Druída (druid.glb) — Built 100% from scratch in Blender 5.3.
Matches the charming chunky chibi tabletop miniature proportions of KazCampaign heroes:
- Big expressive chibi head (1:2.4 head-to-height ratio) with unique face: sculpted nose,
  glossy dark eyes with bright catchlights, bushy eyebrows, layered silver-brown druid hair & full beard
- Sculpted leafy emerald-and-moss druid mantle, layered forest tunic with scalloped leaf-petal hem,
  thick leather belt with bronze leaf-buckle & side herb pouch, sturdy rounded leather boots
- Carved wooden forest-crown circlet with organically curved, multi-tined stag antlers & sprouting leaves
- Gnarled, twisted living-wood Druid Staff planted firmly on the ground & gripped solidly by his right hand,
  topped with a forked living-wood cradle holding a glowing faceted emerald nature crystal & wrapped vine
- Left hand gently open channeling a small glowing emerald blossom/nature orb
- Clean smooth-shaded organic forms + crisp beveled trim, zero floating/disconnected parts!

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
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "druid.glb"))
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\c47fdee1-9578-461d-a4e0-50e7d15fdf4d\scratch"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.55, metallic=0.05, emission_hex=None, emission_strength=0.0):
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


def add_box(name, size, loc, rot=(0, 0, 0), bevel=0.015, segments=2, mat=None, smooth=True):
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
        rx, ry = rads[i] if isinstance(rads[i], (tuple, list)) else (rads[i], rads[i])
        rings.append([p + side * (math.cos(2 * math.pi * k / n) * rx) + fwd * (math.sin(2 * math.pi * k / n) * ry) for k in range(n)])
    return add_loft(name, rings, mat, cap_start=cap_start, cap_end=cap_end, smooth=smooth)


def add_leaf(name, loc, rot=(0, 0, 0), length=0.14, width=0.065, thick=0.014, mat=None):
    """Sculpted curved botanical leaf petal."""
    bm = bmesh.new()
    # 4-station leaf profile along +Z
    stations = [
        (0.00, 0.012, 0.000),
        (0.35, width * 0.50, -0.010),
        (0.72, width * 0.36, -0.022),
        (1.00, 0.003, -0.042),
    ]
    rings = []
    for t, hw, bend_y in stations:
        z = t * length
        th = thick * (1.0 - 0.65 * t) * 0.5
        rings.append([
            bm.verts.new(Vector((-hw, bend_y, z))),
            bm.verts.new(Vector((0.0, bend_y - th, z))),
            bm.verts.new(Vector((hw, bend_y, z))),
            bm.verts.new(Vector((0.0, bend_y + th, z))),
        ])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    bm.faces.new((rings[0][3], rings[0][2], rings[0][1], rings[0][0]))
    bm.faces.new((rings[-1][0], rings[-1][1], rings[-1][2], rings[-1][3]))
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=False)


def add_crystal(name, loc, scale=(0.055, 0.055, 0.10), rot=(0, 0, 0), mat=None):
    bm = bmesh.new()
    v_top = bm.verts.new(Vector((0, 0, scale[2])))
    v_bot = bm.verts.new(Vector((0, 0, -scale[2] * 0.78)))
    eq = []
    for k in range(6):
        a = 2.0 * math.pi * k / 6
        eq.append(bm.verts.new(Vector((math.cos(a) * scale[0], math.sin(a) * scale[1], scale[2] * 0.12))))
    for k in range(6):
        kn = (k + 1) % 6
        bm.faces.new((v_top, eq[k], eq[kn]))
        bm.faces.new((v_bot, eq[kn], eq[k]))
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=False)


def build_druid():
    clear_scene()

    # Cohesive, warm painted-miniature PBR palette for the Druída
    m_skin     = make_mat("skin",       0xECC19C, roughness=0.62, metallic=0.0)
    m_eye      = make_mat("eye_dark",   0x141418, roughness=0.14, metallic=0.05)
    m_catch    = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.2)
    m_hair     = make_mat("hair_moss",  0x5C4636, roughness=0.76, metallic=0.0)
    m_beard_hi = make_mat("beard_warm", 0x6E5644, roughness=0.74, metallic=0.0)
    m_tunic    = make_mat("tunic_emr",  0x157F54, roughness=0.66, metallic=0.02)
    m_leaf     = make_mat("leaf_fresh", 0x22A861, roughness=0.56, metallic=0.02)
    m_leaf_dk  = make_mat("leaf_deep",  0x0E5B3B, roughness=0.64, metallic=0.02)
    m_bark     = make_mat("bark_oak",   0x5A3A24, roughness=0.80, metallic=0.02)
    m_antler   = make_mat("antler_wd",  0x7C5336, roughness=0.72, metallic=0.02)
    m_leather  = make_mat("leather",    0x6E4226, roughness=0.70, metallic=0.04)
    m_boot     = make_mat("boot_dk",    0x3D2618, roughness=0.74, metallic=0.04)
    m_bronze   = make_mat("bronze",     0xD99B38, roughness=0.30, metallic=0.82)
    m_crystal  = make_mat("nature_gem", 0x34D399, roughness=0.12, metallic=0.05, emission_hex=0x10B981, emission_strength=2.8)
    m_blossom  = make_mat("blossom",    0xA7F3D0, roughness=0.15, metallic=0.0, emission_hex=0x34D399, emission_strength=2.2)

    # =========================================================================
    # 1. STURDY CHIBI BOOTS & LEGS (Z = 0.00 .. 0.22)
    # =========================================================================
    for sx in (-1, 1):
        lx = sx * 0.105
        # Rounded chibi boot with soft forward toe & ankle cuff
        add_sphere(f"boot_toe_{sx}", r=0.068, loc=(lx, -0.028, 0.055), scale=(0.95, 1.25, 0.78), mat=m_boot)
        add_loft(f"boot_cuff_{sx}", [
            ring_ellipse((lx, 0.0, 0.06), 0.062, 0.068, n=12),
            ring_ellipse((lx, 0.0, 0.16), 0.068, 0.072, n=12),
        ], mat=m_leather)
        add_loft(f"leg_{sx}", [
            ring_ellipse((lx, 0.0, 0.14), 0.058, 0.060, n=12),
            ring_ellipse((lx, 0.0, 0.24), 0.064, 0.066, n=12),
        ], mat=m_leaf_dk)

    # =========================================================================
    # 2. CHUNKY DRUID TUNIC, SCALLOPED LEAF HEM, BELT & POUCH (Z = 0.14 .. 0.52)
    # =========================================================================
    # Layered emerald druid tunic barrel
    add_loft("tunic_body", [
        ring_ellipse((0, 0.0, 0.16), 0.225, 0.200, n=16, wave_amp=0.03, wave_freq=8),
        ring_ellipse((0, 0.0, 0.28), 0.205, 0.185, n=16),
        ring_ellipse((0, 0.0, 0.40), 0.215, 0.190, n=16),
        ring_ellipse((0, 0.0, 0.51), 0.170, 0.155, n=16),
    ], mat=m_tunic)

    # Scalloped botanical leaf-petals around tunic hem (8 overlapping leaves)
    for k in range(8):
        a = 2.0 * math.pi * k / 8 + math.pi / 8
        px, py = math.cos(a) * 0.215, math.sin(a) * 0.190
        add_leaf(f"hem_leaf_{k}", (px, py, 0.23), rot=(math.pi - 0.18, 0, a - math.pi * 0.5), length=0.125, width=0.105, thick=0.018, mat=m_leaf if k % 2 == 0 else m_leaf_dk)

    # Thick leather belt + bronze buckle + side herb pouch
    add_loft("belt", [
        ring_ellipse((0, 0.0, 0.265), 0.216, 0.196, n=16),
        ring_ellipse((0, 0.0, 0.320), 0.216, 0.196, n=16),
    ], mat=m_leather)
    add_box("buckle", (0.095, 0.045, 0.072), (0, -0.195, 0.292), bevel=0.012, mat=m_bronze)
    add_crystal("buckle_gem", (0, -0.218, 0.292), scale=(0.022, 0.014, 0.028), mat=m_crystal)
    # Herb pouch on left hip (+X)
    add_sphere("herb_pouch", r=0.068, loc=(0.215, -0.02, 0.255), scale=(0.82, 0.95, 1.05), mat=m_leather)
    add_leaf("pouch_sprig", (0.225, -0.02, 0.30), rot=(0.25, -0.35, 0), length=0.08, width=0.04, mat=m_leaf)

    # =========================================================================
    # 3. LAYERED LEAF-PETAL SHOULDER MANTLE & BACK FOREST CLOAK (Z = 0.42 .. 0.55)
    # =========================================================================
    # Full organic leaf collar wrapping around shoulders
    for k in range(10):
        a = 2.0 * math.pi * k / 10
        px, py = math.cos(a) * 0.175, math.sin(a) * 0.155
        add_leaf(
            f"mantle_leaf_{k}",
            (px, py, 0.515),
            rot=(math.pi - 0.52, 0, a - math.pi * 0.5),
            length=0.165,
            width=0.115,
            thick=0.020,
            mat=m_leaf if k % 2 == 0 else m_leaf_dk,
        )
    # Front bronze-and-emerald nature cloak clasp
    add_crystal("cloak_brooch", (0, -0.185, 0.465), scale=(0.036, 0.020, 0.048), mat=m_crystal)

    # Flowing mossy-green back cloak (+Y)
    add_loft("back_cloak", [
        ring_ellipse((0, 0.14, 0.49), 0.17, 0.045, n=10),
        ring_ellipse((0, 0.20, 0.34), 0.23, 0.045, n=10),
        ring_ellipse((0, 0.24, 0.16), 0.27, 0.042, n=10, wave_amp=0.05, wave_freq=5),
    ], mat=m_leaf_dk)

    # =========================================================================
    # 4. CHUNKY CHIBI ARMS & HANDS (Firmly gripping staff & channeling orb!)
    # =========================================================================
    # Right Arm (-X): Reaching out-forward to grip the gnarled Druid Staff solidly at (-0.285, -0.145, 0.37)
    r_hand = Vector((-0.285, -0.145, 0.370))
    add_tube("arm_R", [(-0.185, 0.0, 0.455), (-0.255, -0.065, 0.405), (-0.278, -0.125, 0.375)], [0.068, 0.060, 0.056], mat=m_tunic, n=12)
    add_sphere("cuff_R", r=0.062, loc=(-0.272, -0.115, 0.378), scale=(1.0, 1.0, 0.85), mat=m_leather)
    add_sphere("hand_R", r=0.056, loc=r_hand, scale=(1.0, 1.0, 0.95), mat=m_skin)

    # Left Arm (+X): Raised gracefully forward holding glowing emerald nature blossom
    l_hand = Vector((0.280, -0.165, 0.410))
    add_tube("arm_L", [(0.185, 0.0, 0.455), (0.250, -0.075, 0.425), (0.272, -0.145, 0.412)], [0.068, 0.060, 0.056], mat=m_tunic, n=12)
    add_sphere("cuff_L", r=0.062, loc=(0.265, -0.132, 0.415), scale=(1.0, 1.0, 0.85), mat=m_leather)
    add_sphere("hand_L", r=0.054, loc=l_hand, scale=(1.0, 1.0, 0.92), mat=m_skin)
    # Glowing emerald nature blossom resting right above left palm (with tiny leafy calyx)
    for k in range(4):
        a = k * math.pi * 0.5 + 0.4
        add_leaf(f"palm_calyx_{k}", (l_hand.x, l_hand.y, l_hand.z + 0.045), rot=(0.85, 0, a), length=0.065, width=0.036, thick=0.010, mat=m_leaf)
    add_crystal("palm_blossom", (l_hand.x, l_hand.y, l_hand.z + 0.095), scale=(0.045, 0.045, 0.062), mat=m_blossom)

    # =========================================================================
    # 5. UNIQUE BESPOKE CHIBI DRUID HEAD, FACE, BEARD & HAIR (Z = 0.50 .. 0.90)
    # =========================================================================
    head_c = Vector((0, 0.0, 0.695))
    # Big charming rounded chibi head
    add_sphere("head", r=0.225, loc=head_c, scale=(1.04, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    # Cute chibi ears tucked at sides
    for sx in (-1, 1):
        add_sphere(f"ear_{sx}", r=0.052, loc=(sx * 0.225, 0.01, 0.685), scale=(0.65, 0.90, 1.05), mat=m_skin)
    # Cute rounded button nose
    add_sphere("nose", r=0.036, loc=(0, -0.222, 0.668), scale=(1.15, 0.90, 0.85), mat=m_skin)
    # Expressive glossy dark chibi eyes + bright catchlights + wise bushy druid eyebrows
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.030, loc=(sx * 0.082, -0.204, 0.705), scale=(0.88, 0.55, 1.12), mat=m_eye)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.074, -0.218, 0.716), mat=m_catch)
        add_box(f"brow_{sx}", (0.075, 0.034, 0.026), (sx * 0.082, -0.208, 0.752), rot=(0.0, sx * -0.14, 0.0), bevel=0.008, mat=m_hair)

    # Sculpted Wise Druid Full Beard & Mustache (gives him a totally distinct silhouette & face!)
    add_loft("druid_beard", [
        ring_ellipse((0, -0.175, 0.595), 0.135, 0.068, n=12),
        ring_ellipse((0, -0.195, 0.525), 0.115, 0.062, n=12),
        ring_ellipse((0, -0.185, 0.455), 0.065, 0.042, n=12),
        ring_ellipse((0, -0.172, 0.405), 0.018, 0.016, n=12),
    ], mat=m_beard_hi)
    # Mustache wings flanking the nose
    for sx in (-1, 1):
        add_sphere(f"stache_{sx}", r=0.048, loc=(sx * 0.056, -0.212, 0.625), scale=(1.35, 0.72, 0.72), rot=(0, sx * -0.25, 0), mat=m_hair)
    # Full wild forest hair cap & side locks framing the cheeks cleanly under the brow-wreath
    add_sphere("hair_cap", r=0.228, loc=(0, 0.020, 0.730), scale=(1.03, 0.98, 0.86), segs=20, rings=14, mat=m_hair)
    for sx in (-1, 1):
        add_tube(f"hair_lock_{sx}", [(sx * 0.208, -0.04, 0.735), (sx * 0.220, -0.065, 0.630), (sx * 0.195, -0.080, 0.555)], [0.050, 0.044, 0.026], mat=m_hair, n=8)
    # Hair bangs across forehead cleanly below wood_wreath
    for k, bx in enumerate((-0.105, -0.035, 0.045, 0.110)):
        add_sphere(f"bang_{k}", r=0.040, loc=(bx, -0.186, 0.778), scale=(1.06, 0.70, 0.76), mat=m_hair)

    # =========================================================================
    # 6. CARVED WOODEN CIRCLET, MAJESTIC STAG ANTLERS & SPROUTING LEAVES
    # =========================================================================
    # Woven wooden brow-wreath wrapping cleanly OUTSIDE hair_cap
    wreath_pts = []
    for k in range(16):
        a = 2.0 * math.pi * k / 16
        wreath_pts.append((math.cos(a) * 0.244, 0.016 + math.sin(a) * 0.236, 0.836 + 0.008 * math.sin(a * 4)))
    wreath_pts.append(wreath_pts[0])
    add_tube("wood_wreath", wreath_pts, [0.024] * len(wreath_pts), mat=m_bark, n=8, cap_start=False, cap_end=False)
    # Front forehead emerald leaf-crest
    add_crystal("brow_gem", (0, -0.246, 0.844), scale=(0.032, 0.020, 0.048), mat=m_crystal)
    for sx in (-1, 1):
        add_leaf(f"wreath_leaf_{sx}", (sx * 0.058, -0.240, 0.842), rot=(0.25, sx * 0.75, 0), length=0.085, width=0.042, mat=m_leaf)

    # Majestic organically branching Stag Antlers growing cleanly out of the brow-wreath!
    for sx in (-1, 1):
        # Main sweeping antler beam
        beam = [
            (sx * 0.155, -0.02, 0.845),
            (sx * 0.255,  0.00, 0.935),
            (sx * 0.345,  0.02, 1.040),
            (sx * 0.375,  0.03, 1.155),
            (sx * 0.325,  0.01, 1.240),
        ]
        add_tube(f"antler_beam_{sx}", beam, [0.032, 0.026, 0.021, 0.015, 0.006], mat=m_antler, n=8)
        # Forward brow-tine
        add_tube(f"antler_tine1_{sx}", [
            (sx * 0.245,  0.00, 0.925),
            (sx * 0.240, -0.07, 1.020),
            (sx * 0.215, -0.10, 1.095),
        ], [0.020, 0.014, 0.005], mat=m_antler, n=7)
        # Upper inner tine
        add_tube(f"antler_tine2_{sx}", [
            (sx * 0.340,  0.02, 1.035),
            (sx * 0.265,  0.02, 1.115),
            (sx * 0.230,  0.00, 1.175),
        ], [0.017, 0.012, 0.005], mat=m_antler, n=7)
        # Cute sprouting emerald leaf on each antler!
        add_leaf(f"antler_leaf_{sx}", (sx * 0.345, 0.02, 1.045), rot=(0.3, sx * -0.65, 0.2), length=0.095, width=0.048, mat=m_leaf)

    # =========================================================================
    # 7. GNARLED LIVING-WOOD DRUID STAFF (Grounded at Z=0 & gripped in hand_R!)
    # =========================================================================
    # Passes directly through r_hand = (-0.285, -0.145, 0.370) so grip is 100% solid!
    staff_pts = [
        (-0.305, -0.150, 0.005),
        (-0.295, -0.148, 0.200),
        (-0.285, -0.145, 0.370),  # Right hand grip!
        (-0.300, -0.150, 0.580),
        (-0.320, -0.155, 0.780),
        (-0.310, -0.150, 0.930),
    ]
    add_tube("staff_shaft", staff_pts, [0.030, 0.026, 0.025, 0.027, 0.030, 0.034], mat=m_bark, n=9)
    # Forked living-wood cradle branches curving around the glowing emerald Spirit Crystal
    top = Vector((-0.310, -0.150, 0.925))
    add_tube("staff_prong_L", [
        top,
        top + Vector(( 0.068, -0.01, 0.075)),
        top + Vector(( 0.088, -0.01, 0.165)),
        top + Vector(( 0.032,  0.00, 0.245)),
    ], [0.024, 0.020, 0.015, 0.006], mat=m_bark, n=7)
    add_tube("staff_prong_R", [
        top,
        top + Vector((-0.068,  0.01, 0.075)),
        top + Vector((-0.088,  0.01, 0.165)),
        top + Vector((-0.032,  0.00, 0.245)),
    ], [0.024, 0.020, 0.015, 0.006], mat=m_bark, n=7)
    # Glowing Faceted Emerald Spirit Crystal nestled inside the cradle
    add_crystal("staff_crystal", top + Vector((0, 0, 0.145)), scale=(0.056, 0.056, 0.095), mat=m_crystal)
    # Sprouting leaves at the staff neck
    add_leaf("staff_leaf_1", top + Vector((0.03, -0.02, -0.02)), rot=(0.45, -0.75, 0.2), length=0.10, width=0.05, mat=m_leaf)
    add_leaf("staff_leaf_2", top + Vector((-0.03, 0.02, -0.04)), rot=(-0.40, 0.80, 0.1), length=0.09, width=0.045, mat=m_leaf)

    # =========================================================================
    # 8. NORMALIZE TO 1.05 HEIGHT, GROUND AT Z=0 & EXPORT COMPACT .GLB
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
    print(f"[DRUID CHIBI GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    if os.environ.get("SKIP_PREVIEW"):
        return

    # =========================================================================
    # 9. RENDER MULTI-ANGLE EEVEE PREVIEWS ON PEDESTAL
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

    # Tabletop miniature pedestal matching KazCampaign viewer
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

    add_light("key", "AREA", (-1.8, -3.2, 2.6), 190, (1.0, 0.96, 0.90), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.2, 2.0, 2.4), 140, (0.45, 1.0, 0.72), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.0, -2.0, 1.2), 70, (0.80, 0.90, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 48
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_druid_front34.png", Vector((0.65, -2.45, 0.92)), Vector((0.0, 0.0, 0.50))),
        ("preview_druid_left34.png",  Vector((-1.45, -2.05, 0.88)), Vector((0.0, 0.0, 0.50))),
        ("preview_druid_back.png",    Vector((0.65,  2.45, 0.95)), Vector((0.0, 0.0, 0.50))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW DRUID] Rendered {out_png}")


if __name__ == "__main__":
    build_druid()
