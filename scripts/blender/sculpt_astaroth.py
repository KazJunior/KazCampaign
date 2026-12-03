"""
Custom High-Craft Faceted Low-Poly Sculpt v2: Astaroth, Soberano do Abismo (astaroth_boss.glb)
Refined directly against the user's reference concept art via Blender visual verification:
- Chunky 3D sculpted dark obsidian-indigo faceted plate armor (NOT flat thin fins!)
- Low-tucked horned abyssal knight helm with sleek glowing violet V-visor slits & saturated curved horns
- Massive bulky 3D layered winged pauldrons with beveled angular ridges & shoulder flanges
- Sculpted 3D faceted cuirass with inset electric-purple chest diamond & glowing belt chevron
- Muscular faceted armored arms, elbow guards, articulated gauntlets (clawed left hand, sword-gripping right)
- Powerful wide-stance armored thighs, sharp knee-guards, flared calf greaves & spiked sabatons
- Massive dark-steel & electric-purple Abyssal Greatsword with beveled fuller & glowing crystal tip
- Sweeping tattered dark-outer / royal-purple-inner cape billowing asymmetrically behind
- Single joined flat-shaded GLB (~70-95 KB, <2k tris).
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "astaroth_boss.glb"))
PREVIEW_PNG = r"C:\Users\Aluno\.gemini\antigravity\brain\e6cdfd24-1096-4c35-9d5e-1452eaa61e2a\scratch\preview_astaroth.png"


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.46, metallic=0.28, emission_hex=None, emission_strength=0.0):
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
            f = bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
            f.material_index = mi
    if cap_start:
        c0 = sum((v.co for v in rings[0]), Vector()) / n_s
        v0 = bm.verts.new(c0)
        mi0 = mat_per_ring[0] if mat_per_ring else 0
        for s in range(n_s):
            sn = (s + 1) % n_s
            f = bm.faces.new((rings[0][sn], rings[0][s], v0))
            f.material_index = mi0
    if cap_end:
        c1 = sum((v.co for v in rings[-1]), Vector()) / n_s
        v1 = bm.verts.new(c1)
        mi1 = mat_per_ring[-1] if mat_per_ring else 0
        for s in range(n_s):
            sn = (s + 1) % n_s
            f = bm.faces.new((rings[-1][s], rings[-1][sn], v1))
            f.material_index = mi1
    return link_flat(name, bm, mats)


def ellipse_ring(center, rx, ry, n=8, rot_x=0.0, rot_y=0.0, rot_z=0.0, front_peak=1.0, diamond=False):
    c = Vector(center)
    R = Euler((rot_x, rot_y, rot_z), "XYZ").to_matrix()
    pts = []
    for k in range(n):
        ang = (2.0 * math.pi * k) / n
        x = math.cos(ang) * rx
        y = math.sin(ang) * ry
        if y < -ry * 0.65:
            y *= front_peak
        if diamond and k % 2 == 1:
            x *= 0.90
            y *= 0.90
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
        rx, ry = radii_xy[i]
        ring = []
        for k in range(n):
            a = 2.0 * math.pi * k / n
            ring.append(p + side * (math.cos(a) * rx) + fwd * (math.sin(a) * ry))
        rings.append(ring)
    return add_loft(name, rings, mats, mat_per_ring=mat_per_seg)


def add_diamond_gem(name, center, right_v, fwd_v, up_v, w, d, h, mats, mi=0):
    c = Vector(center)
    rv = Vector(right_v).normalized()
    fv = Vector(fwd_v).normalized()
    uv = Vector(up_v).normalized()
    bm = bmesh.new()
    v_top = bm.verts.new(c + uv * h)
    v_bot = bm.verts.new(c - uv * h)
    v_r = bm.verts.new(c + rv * w)
    v_l = bm.verts.new(c - rv * w)
    v_f = bm.verts.new(c + fv * d)
    v_b = bm.verts.new(c - fv * (d * 0.65))
    for tri in [
        (v_top, v_f, v_r), (v_top, v_l, v_f), (v_top, v_r, v_b), (v_top, v_b, v_l),
        (v_bot, v_r, v_f), (v_bot, v_f, v_l), (v_bot, v_b, v_r), (v_bot, v_l, v_b),
    ]:
        bm.faces.new(tri).material_index = mi
    return link_flat(name, bm, mats)


def add_plate_shard(name, base_l, base_r, tip, thickness_dir, thick=0.03, mats=None, mi=0, mid_bulge=0.02):
    bl, br, tp = Vector(base_l), Vector(base_r), Vector(tip)
    td = Vector(thickness_dir).normalized()
    mid_b = (bl + br) * 0.5
    mid_c = mid_b.lerp(tp, 0.48) + td * mid_bulge
    bm = bmesh.new()
    f_l = bm.verts.new(bl + td * (thick * 0.5))
    f_r = bm.verts.new(br + td * (thick * 0.5))
    f_m = bm.verts.new(mid_c + td * (thick * 0.72))
    b_l = bm.verts.new(bl - td * (thick * 0.5))
    b_r = bm.verts.new(br - td * (thick * 0.5))
    b_m = bm.verts.new(mid_c - td * (thick * 0.45))
    v_t = bm.verts.new(tp)

    for fc in [
        (f_l, f_r, f_m), (f_l, f_m, v_t), (f_m, f_r, v_t),
        (b_r, b_l, b_m), (b_m, b_l, v_t), (b_r, b_m, v_t),
        (b_l, f_l, v_t), (f_r, b_r, v_t), (f_l, b_l, b_r, f_r),
    ]:
        bm.faces.new(fc).material_index = mi
    return link_flat(name, bm, mats)


def add_curved_horn(name, pts, widths, thicknesses, up_hint, mats, base_mi=5, glow_mi=6):
    bm = bmesh.new()
    P = [Vector(p) for p in pts]
    u_ref = Vector(up_hint).normalized()
    rings = []
    for i in range(len(P) - 1):
        d = (P[i + 1] - P[i]).normalized()
        side = d.cross(u_ref)
        if side.length < 1e-4:
            side = d.cross(Vector((0, 1, 0)))
        side.normalize()
        up = side.cross(d).normalized()
        w, th = widths[i], thicknesses[i]
        rings.append([
            bm.verts.new(P[i] + up * w),
            bm.verts.new(P[i] + side * th),
            bm.verts.new(P[i] - up * (w * 0.78)),
            bm.verts.new(P[i] - side * th),
        ])
    tip = bm.verts.new(P[-1])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            f = bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
            f.material_index = glow_mi if (i >= len(rings) - 2 or s == 0) else base_mi
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((rings[-1][s], rings[-1][sn], tip)).material_index = glow_mi
    return link_flat(name, bm, mats)


def add_hull(name, verts, faces, mats, mi=0):
    bm = bmesh.new()
    bv = [bm.verts.new(Vector(v)) for v in verts]
    for f in faces:
        bm.faces.new([bv[k] for k in f]).material_index = mi
    return link_flat(name, bm, mats)


def build_astaroth():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Rich Saturated Reference Palette (deep obsidian-slate facets + vivid royal electric purple!)
    m_armor = make_mat("ast_armor", 0x2c2440, roughness=0.44, metallic=0.30)
    m_armor_d = make_mat("ast_armor_d", 0x191329, roughness=0.54, metallic=0.26)
    m_armor_hi = make_mat("ast_armor_hi", 0x453c61, roughness=0.38, metallic=0.38)
    m_cape_out = make_mat("ast_cape_out", 0x1d1333, roughness=0.68, metallic=0.06)
    m_cape_in = make_mat("ast_cape_in", 0x5c18a8, roughness=0.50, metallic=0.06, emission_hex=0x52129c, emission_strength=0.22)
    m_glow = make_mat("ast_glow", 0x7614f2, roughness=0.20, metallic=0.12, emission_hex=0x7f14ff, emission_strength=0.62)
    m_glow_hi = make_mat("ast_glow_hi", 0x9c1eff, roughness=0.14, metallic=0.08, emission_hex=0xa822ff, emission_strength=1.08)
    mats = [m_armor, m_armor_d, m_armor_hi, m_cape_out, m_cape_in, m_glow, m_glow_hi]

    # =========================================================================
    # 1. SCULPTED V-TAPERED CUIRASS, HIGH GORGET & ARMORED WAIST
    # =========================================================================
    torso_rings = [
        ellipse_ring((0, 0.00, 0.72), 0.155, 0.118, n=8, diamond=True),
        ellipse_ring((0, -0.01, 0.85), 0.135, 0.112, n=8, front_peak=1.18, diamond=True),  # tight waist
        ellipse_ring((0, -0.02, 1.00), 0.205, 0.148, n=8, front_peak=1.22, diamond=True),  # sculpted abs/rib
        ellipse_ring((0, -0.03, 1.18), 0.268, 0.172, n=8, front_peak=1.24, diamond=True),  # heroic broad chest
        ellipse_ring((0, -0.01, 1.30), 0.225, 0.148, n=8, front_peak=1.12, diamond=True),  # collar
        ellipse_ring((0,  0.00, 1.35), 0.115, 0.105, n=8),                                 # short strong neck
    ]
    add_loft("torso", torso_rings, mats, mat_per_ring=[1, 0, 2, 0, 1])

    # Chunky 3D Sculpted Pectoral Armor Plates framing the glowing chest gem!
    for sx in (-1, 1):
        pec_v = [
            (sx * 0.02, -0.17, 1.24), (sx * 0.24, -0.09, 1.25),
            (sx * 0.21, -0.11, 1.05), (sx * 0.02, -0.19, 1.00),
            (sx * 0.14, -0.21, 1.15),  # crisp raised 3D chest facet peak!
            (sx * 0.02, -0.10, 1.24), (sx * 0.24, -0.02, 1.25),
            (sx * 0.21, -0.03, 1.05), (sx * 0.02, -0.10, 1.00),
        ]
        pec_f = [
            (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4),
            (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 5, 0),
        ]
        if sx < 0:
            pec_f = [tuple(reversed(f)) for f in pec_f]
        add_hull(f"pec_{sx}", pec_v, pec_f, mats, 0)

    # High Menacing Armored Gorget Collar wrapping around the base of the helm!
    gorget_rings = [
        ellipse_ring((0, 0.01, 1.25), 0.180, 0.155, n=8),
        ellipse_ring((0, 0.02, 1.38), 0.165, 0.145, n=8),
    ]
    add_loft("gorget_base", gorget_rings, mats, mat_per_ring=[1], cap_end=False)
    for sx in (-1, 1):
        add_plate_shard(
            f"gorget_wing_{sx}",
            (sx * 0.08, -0.04, 1.28), (sx * 0.18, 0.10, 1.28),
            (sx * 0.19, 0.07, 1.44), (sx * 0.55, -0.55, 0.3), 0.045, mats, 0, 0.02,
        )

    # Inset Glowing Royal-Purple Chest Diamond (proudly protruding from pectoral center!)
    add_diamond_gem("chest_gem", (0.0, -0.228, 1.135), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.048, 0.036, 0.090, mats, 6)

    # Heavy Faceted Belt + Glowing Purple Diamond Buckle
    belt_rings = [
        ellipse_ring((0, -0.01, 0.80), 0.165, 0.132, n=8, front_peak=1.15),
        ellipse_ring((0, -0.015, 0.87), 0.162, 0.130, n=8, front_peak=1.15),
    ]
    add_loft("belt", belt_rings, mats, mat_per_ring=[2])
    add_diamond_gem("belt_gem", (0.0, -0.158, 0.835), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.052, 0.036, 0.074, mats, 6)
    for sx in (-1, 1):
        add_plate_shard(
            f"belt_wing_{sx}",
            (sx * 0.035, -0.145, 0.855), (sx * 0.125, -0.115, 0.875),
            (sx * 0.085, -0.150, 0.805), (sx * 0.25, -1, 0), 0.024, mats, 5, 0.012,
        )

    # Layered Sharp Angular Hip Tassets & Central Armored Loin-Banner!
    add_plate_shard("loin_banner", (-0.078, -0.135, 0.81), (0.078, -0.135, 0.81), (0.0, -0.155, 0.38), (0, -1, 0.1), 0.030, mats, 1, 0.02)
    for sx in (-1, 1):
        add_plate_shard(
            f"tasset_u_{sx}",
            (sx * 0.07, -0.13, 0.82), (sx * 0.21, 0.00, 0.80),
            (sx * 0.25, -0.13, 0.56), (sx * 0.65, -0.75, 0.1), 0.036, mats, 0, 0.026,
        )
        add_plate_shard(
            f"tasset_l_{sx}",
            (sx * 0.13, -0.08, 0.72), (sx * 0.23, 0.09, 0.72),
            (sx * 0.34, -0.04, 0.45), (sx * 0.85, -0.40, 0.1), 0.034, mats, 2, 0.024,
        )
        add_plate_shard(
            f"tasset_f_{sx}",
            (sx * 0.055, -0.14, 0.78), (sx * 0.16, -0.10, 0.74),
            (sx * 0.13, -0.17, 0.50), (sx * 0.3, -0.95, 0.1), 0.030, mats, 2, 0.020,
        )

    # =========================================================================
    # 2. LOW-TUCKED HORNED KNIGHT HELM & SLEEK GLOWING V-VISOR SLITS!
    # =========================================================================
    # Tucked slightly lower (1.31..1.62) for fierce broad-shouldered sovereign proportions!
    helm_rings = [
        ellipse_ring((0, -0.015, 1.31), 0.095, 0.112, n=8, front_peak=1.18, diamond=True),
        ellipse_ring((0, -0.025, 1.41), 0.112, 0.128, n=8, front_peak=1.20, diamond=True),
        ellipse_ring((0, -0.015, 1.50), 0.108, 0.122, n=8, front_peak=1.14, diamond=True),
        ellipse_ring((0,  0.005, 1.58), 0.072, 0.086, n=8, diamond=True),
        ellipse_ring((0,  0.020, 1.64), 0.020, 0.028, n=8),
    ]
    add_loft("helmet", helm_rings, mats, mat_per_ring=[1, 0, 2, 0])

    # Angular Forehead/Crown Fin & Subtle Dark-Violet Brow Diamond
    add_plate_shard("helm_crest", (0, -0.12, 1.49), (0, 0.09, 1.54), (0, 0.01, 1.68), (1, 0, 0), 0.028, mats, 2, 0.012)
    add_diamond_gem("helm_gem", (0, -0.136, 1.485), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.018, 0.016, 0.028, mats, 5)

    # Iconic Sleek Vertical-V Knight Visor Glowing Eyes (curving sharply down beside nasal ridge!)
    for sx in (-1, 1):
        # Upper slanted eye slit
        add_plate_shard(
            f"visor_top_{sx}",
            (sx * 0.018, -0.142, 1.425), (sx * 0.072, -0.112, 1.456),
            (sx * 0.032, -0.138, 1.372), (sx * 0.25, -0.96, 0.0), 0.014, mats, 6, 0.006,
        )

    # Bold Saturated Curved Glowing Purple Twin Crown Horns (\  / thicker & fiercely curved!)
    for sx in (-1, 1):
        add_curved_horn(
            f"helm_horn_{sx}",
            [
                (sx * 0.082, -0.02, 1.49),
                (sx * 0.165, -0.02, 1.56),
                (sx * 0.175, -0.005, 1.67),
                (sx * 0.125,  0.010, 1.77),
            ],
            [0.044, 0.035, 0.022],
            [0.030, 0.022, 0.012],
            (0, -1, 0),
            mats, base_mi=5, glow_mi=6,
        )

    # =========================================================================
    # 3. MASSIVE BULKY 3D SCULPTED WINGED PAULDRONS (Solid Armored Volumes!)
    # =========================================================================
    for sx in (-1, 1):
        # Solid sculpted 3D armored shoulder dome wrapping over the deltoid!
        p_rings = [
            ellipse_ring((sx * 0.25, 0.00, 1.12), 0.125, 0.138, n=6, rot_y=sx * -0.25),
            ellipse_ring((sx * 0.30, 0.00, 1.24), 0.155, 0.155, n=6, rot_y=sx * -0.35),
            ellipse_ring((sx * 0.35, 0.01, 1.33), 0.110, 0.120, n=6, rot_y=sx * -0.45),
        ]
        add_loft(f"pauldron_dome_{sx}", p_rings, mats, mat_per_ring=[1, 0])

        # Heavy Beveled Outer Wing Blade flaring sharply sideways!
        add_plate_shard(
            f"pauldron_wing_{sx}",
            (sx * 0.24, -0.14, 1.23), (sx * 0.24, 0.14, 1.23),
            (sx * 0.54, 0.02, 1.29), (sx * 0.30, -0.10, 0.95), 0.075, mats, 0, 0.052,
        )
        # Tall Swept Upper Shoulder Horn/Ridge flanking the helmet!
        add_plate_shard(
            f"pauldron_crest_{sx}",
            (sx * 0.20, -0.11, 1.27), (sx * 0.28, 0.11, 1.27),
            (sx * 0.35, 0.01, 1.50), (sx * 0.45, -0.25, 0.85), 0.068, mats, 2, 0.040,
        )
        # Lower layered shoulder flange hugging the upper arm
        add_plate_shard(
            f"pauldron_flange_{sx}",
            (sx * 0.27, -0.13, 1.15), (sx * 0.27, 0.13, 1.15),
            (sx * 0.45, 0.00, 1.04), (sx * 0.88, -0.15, 0.42), 0.056, mats, 1, 0.032,
        )
        # Front faceted bevel stud
        add_diamond_gem(
            f"pauldron_stud_{sx}",
            (sx * 0.26, -0.135, 1.23), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.030, 0.026, 0.032, mats, 2,
        )

    # =========================================================================
    # 4. MUSCULAR FACETED LEGS, BULKY KNEE GUARDS, ANKLE CUFFS & SABATONS
    # =========================================================================
    leg_specs = [
        ("R", -1, [
            (-0.12, -0.01, 0.74), (-0.18, -0.04, 0.58), (-0.22, -0.06, 0.46),
            (-0.26, -0.02, 0.28), (-0.29,  0.00, 0.14), (-0.31, -0.03, 0.04),
        ]),
        ("L",  1, [
            ( 0.12,  0.01, 0.74), ( 0.18, -0.01, 0.58), ( 0.22, -0.03, 0.46),
            ( 0.27,  0.01, 0.28), ( 0.30,  0.03, 0.14), ( 0.32,  0.01, 0.04),
        ]),
    ]
    for tag, sx, jts in leg_specs:
        add_limb_tube(
            f"leg_{tag}",
            jts,
            [
                (0.128, 0.122), (0.118, 0.118), (0.092, 0.098),
                (0.105, 0.108), (0.082, 0.086), (0.078, 0.088),
            ],
            mats, n=6, mat_per_seg=[0, 2, 1, 0, 1],
        )
        # Bulky 3D Sculpted Knee-Guard
        kn = Vector(jts[2])
        add_plate_shard(
            f"knee_{tag}",
            kn + Vector((sx * -0.085, -0.085, 0.075)), kn + Vector((sx * 0.085, -0.075, 0.075)),
            kn + Vector((sx * 0.015, -0.155, -0.10)), (sx * 0.25, -0.95, 0.18), 0.056, mats, 2, 0.038,
        )
        # Flared Spiky Shin/Ankle Collar Guard
        ank = Vector(jts[4])
        for side_ang in (-0.85, 0.85):
            add_plate_shard(
                f"ank_sp_{tag}_{side_ang:.1f}",
                ank + Vector((sx * 0.04 * side_ang, -0.075, -0.01)),
                ank + Vector((sx * 0.085 * side_ang,  0.055, -0.01)),
                ank + Vector((sx * 0.14 * side_ang, -0.03,  0.12)),
                (sx * side_ang, -0.4, 0.4), 0.030, mats, 2, 0.016,
            )
        # Broad Armored Sabaton Boot firmly planted on Z = 0
        ft = Vector(jts[5])
        fwd_boot = Vector((sx * 0.28, -0.96, 0.0)).normalized()
        side_boot = Vector((0, 0, 1)).cross(fwd_boot).normalized()
        boot_rings = [
            [ft + side_boot * (-0.075) - fwd_boot * 0.085 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.075) - fwd_boot * 0.085 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.068) - fwd_boot * 0.055 + Vector((0, 0,  0.075)),
             ft + side_boot * (-0.068) - fwd_boot * 0.055 + Vector((0, 0,  0.075))],
            [ft + side_boot * (-0.088) + fwd_boot * 0.085 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.088) + fwd_boot * 0.085 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.062) + fwd_boot * 0.075 + Vector((0, 0,  0.068)),
             ft + side_boot * (-0.062) + fwd_boot * 0.075 + Vector((0, 0,  0.068))],
            [ft + side_boot * (-0.028) + fwd_boot * 0.22 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.028) + fwd_boot * 0.22 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.018) + fwd_boot * 0.19 + Vector((0, 0,  0.018)),
             ft + side_boot * (-0.018) + fwd_boot * 0.19 + Vector((0, 0,  0.018))],
        ]
        add_loft(f"boot_{tag}", boot_rings, mats, mat_per_ring=[0, 2])

    # =========================================================================
    # 5. SCULPTED ARMORED ARMS, GAUNTLETS & MASSIVE ABYSSAL GREATSWORD
    # =========================================================================
    r_hand = Vector((-0.44, -0.15, 0.77))
    add_limb_tube(
        "arm_R",
        [(-0.26, -0.01, 1.18), (-0.33, -0.03, 1.05), (-0.37, -0.04, 0.96), (-0.42, -0.11, 0.84), r_hand],
        [(0.092, 0.090), (0.084, 0.084), (0.074, 0.074), (0.086, 0.086), (0.068, 0.068)],
        mats, n=6, mat_per_seg=[1, 0, 2, 0],
    )
    # Right Armored Fist Block wrapped cleanly around the greatsword grip
    add_diamond_gem("fist_R", r_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.065, 0.068, 0.065, mats, 0)

    l_hand = Vector((0.46, -0.09, 0.77))
    add_limb_tube(
        "arm_L",
        [(0.26, 0.00, 1.18), (0.34, 0.01, 1.05), (0.38, 0.01, 0.96), (0.43, -0.05, 0.84), l_hand],
        [(0.092, 0.090), (0.084, 0.084), (0.074, 0.074), (0.086, 0.086), (0.066, 0.066)],
        mats, n=6, mat_per_seg=[1, 0, 2, 0],
    )
    # Solid Armored Left Gauntlet Hand + Articulated Curled Clawed Fingers (fully attached!)
    add_diamond_gem("hand_L", l_hand + Vector((0.00, 0.00, -0.035)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.058, 0.064, 0.058, mats, 0)
    for fi, foff in enumerate((-0.030, 0.0, 0.030)):
        add_plate_shard(
            f"lclaw_{fi}",
            l_hand + Vector((0.025, foff - 0.014, -0.055)),
            l_hand + Vector((0.025, foff + 0.014, -0.055)),
            l_hand + Vector((-0.035, foff - 0.008, -0.145)),
            (1, 0, 0), 0.020, mats, 2, 0.014,
        )
    # Left Thumb curling inward
    add_plate_shard(
        "lthumb",
        l_hand + Vector((-0.025, -0.045, -0.035)),
        l_hand + Vector((-0.005, -0.045, -0.055)),
        l_hand + Vector((-0.055, -0.055, -0.105)),
        (0, -1, 0), 0.020, mats, 2, 0.010,
    )

    # MASSIVE ABYSSAL GREATSWORD held by Right Hand (-X)
    sw_dir = Vector((-0.78, -0.32, -0.54)).normalized()
    sw_up = Vector((-0.48, -0.18, 0.86)).normalized()
    sw_side = sw_dir.cross(sw_up).normalized()
    sw_up = sw_side.cross(sw_dir).normalized()

    grip_p0 = r_hand - sw_dir * 0.24
    grip_p1 = r_hand + sw_dir * 0.10
    add_limb_tube("sword_grip", [grip_p0, grip_p1], [(0.030, 0.030), (0.036, 0.036)], mats, n=6, mat_per_seg=[1])
    add_diamond_gem("sword_pommel", grip_p0, sw_side, sw_up, sw_dir, 0.048, 0.048, 0.058, mats, 2)

    # Ornate Chunky Crossguard + Glowing Purple Center Gem!
    cg = grip_p1
    for su in (-1, 1):
        add_plate_shard(
            f"guard_{su}",
            cg - sw_dir * 0.05 + sw_up * (su * 0.02),
            cg + sw_dir * 0.06 + sw_up * (su * 0.02),
            cg - sw_dir * 0.03 + sw_up * (su * 0.23),
            sw_side, 0.052, mats, 0, 0.022,
        )
    add_diamond_gem("guard_gem", cg + sw_dir * 0.02, sw_dir, sw_side, sw_up, 0.042, 0.040, 0.046, mats, 6)

    # Broad Faceted Greatsword Blade with Dark Spine, Recessed Fuller & Blazing Purple Crystal Edge/Tip!
    bm_sw = bmesh.new()
    blade_secs = [
        (0.05, 0.095, 0.092, 0.036),
        (0.35, 0.102, 0.100, 0.034),
        (0.70, 0.106, 0.110, 0.030),
        (0.95, 0.074, 0.088, 0.022),
    ]
    sw_rings = []
    for dist, wt, wb, th in blade_secs:
        c = cg + sw_dir * dist
        sw_rings.append([
            bm_sw.verts.new(c + sw_up * wt),          # 0: top dark spine
            bm_sw.verts.new(c + sw_side * th),        # 1: front central ridge
            bm_sw.verts.new(c - sw_up * wb),          # 2: bottom glowing purple edge
            bm_sw.verts.new(c - sw_side * th),        # 3: back central ridge
        ])
    v_tip = bm_sw.verts.new(cg + sw_dir * 1.22 - sw_up * 0.02)

    for i in range(len(sw_rings) - 1):
        ra, rb = sw_rings[i], sw_rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            f = bm_sw.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
            if s in (1, 2):
                f.material_index = 5 if i < 2 else 6
            else:
                f.material_index = 1 if i == 0 else (0 if i == 1 else 2)
    for s in range(4):
        sn = (s + 1) % 4
        bm_sw.faces.new((sw_rings[-1][s], sw_rings[-1][sn], v_tip)).material_index = 6
    link_flat("sword_blade", bm_sw, mats)

    # =========================================================================
    # 6. SWEEPING TATTERED ABYSSAL CAPE (Dark Outer + Deep Royal-Purple Inner!)
    # =========================================================================
    bm_c = bmesh.new()
    rows_spec = [
        (1.26, 0.14, -0.24, 0.26, 0.02),
        (1.00, 0.22, -0.36, 0.45, 0.045),
        (0.68, 0.30, -0.46, 0.62, 0.055),
        (0.36, 0.38, -0.50, 0.78, 0.065),
        (0.16, 0.45, -0.46, 0.88, 0.055),
    ]
    hem_dz = [0.00, 0.16, -0.06, 0.15, -0.08, 0.14, -0.06]
    n_cols = 7
    front_grid, back_grid = [], []
    thick_c = 0.028
    for r_idx, (rz, ry, xmin, xmax, wamp) in enumerate(rows_spec):
        fg_row, bg_row = [], []
        for c_idx in range(n_cols):
            u = c_idx / float(n_cols - 1)
            x = xmin + (xmax - xmin) * u
            fold = math.sin(u * math.pi * 2.6 + r_idx * 0.45) * wamp
            y = ry + fold + 0.06 * ((u - 0.35) ** 2)
            z = rz + (hem_dz[c_idx] if r_idx == len(rows_spec) - 1 else 0.0)
            fg_row.append(bm_c.verts.new(Vector((x, y - thick_c * 0.5, z))))
            bg_row.append(bm_c.verts.new(Vector((x, y + thick_c * 0.5, z))))
        front_grid.append(fg_row)
        back_grid.append(bg_row)

    for r in range(len(rows_spec) - 1):
        for c in range(n_cols - 1):
            fi = bm_c.faces.new((front_grid[r][c], front_grid[r + 1][c], front_grid[r + 1][c + 1], front_grid[r][c + 1]))
            fi.material_index = 4
            fo = bm_c.faces.new((back_grid[r][c], back_grid[r][c + 1], back_grid[r + 1][c + 1], back_grid[r + 1][c]))
            fo.material_index = 3

    for r in range(len(rows_spec) - 1):
        bm_c.faces.new((front_grid[r][0], back_grid[r][0], back_grid[r + 1][0], front_grid[r + 1][0])).material_index = 3
        bm_c.faces.new((front_grid[r][-1], front_grid[r + 1][-1], back_grid[r + 1][-1], back_grid[r][-1])).material_index = 4
    for c in range(n_cols - 1):
        bm_c.faces.new((front_grid[-1][c], back_grid[-1][c], back_grid[-1][c + 1], front_grid[-1][c + 1])).material_index = 4
    link_flat("cape", bm_c, mats)

    # Sharp upper purple mantle collar flare behind left shoulder (+X)
    add_plate_shard(
        "cape_flare_L",
        (0.26, 0.14, 1.24), (0.36, 0.16, 1.05),
        (0.62, 0.22, 0.88), (0.2, -0.95, 0.2), 0.028, mats, 4, 0.018,
    )

    # =========================================================================
    # 7. JOIN INTO SINGLE CLEAN MESH, NORMALIZE & EXPORT COMPACT .GLB
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    hero.name = "astaroth_boss"

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in hero.bound_box:
        w = hero.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.65 / h
    hero.location = Vector((0.0, 0.0, -mn.z * scale))
    hero.scale = hero.scale * scale
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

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
    print(f"[ASTAROTH V2 GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes)")

    # =========================================================================
    # 8. RENDER EEVEE PREVIEW
    # =========================================================================
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 760
    scene.render.resolution_y = 600
    scene.render.filepath = PREVIEW_PNG

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.018, 0.032, 1.0)
        bg.inputs["Strength"].default_value = 0.8

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.45, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.4, 2.8), 180, (0.95, 0.92, 1.0), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.4, 1.8, 2.6), 140, (0.75, 0.45, 1.0), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 70, (0.70, 0.72, 0.95))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 45
    cam = bpy.data.objects.new("Cam", cam_d)
    cam.location = Vector((0.45, -3.25, 1.35))
    direction = Vector((-0.08, 0.0, 0.78)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam

    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW ASTAROTH V2] Rendered {PREVIEW_PNG}")


if __name__ == "__main__":
    build_astaroth()
