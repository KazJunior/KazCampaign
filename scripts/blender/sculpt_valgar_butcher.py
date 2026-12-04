"""
Custom High-Craft Faceted Low-Poly Sculpt: Valgar, o Carniceiro Imortal (valgar_butcher_boss.glb)
Crafted in the same faceted low-poly boss aesthetic as Leviatã, Astaroth, Devorador, Arauto, Vulcanus & Arquimago:
- Hulking asymmetric Blood-Butcher Warlord Juggernaut
- Massive broad-stance spiked iron greaves, muscular scarred thighs & war-sabatons grounded at Z=0
- Barrel brute torso strapped in a sculpted Bone & Steel Rib-Harness ("Couraça de Ossos e Aço")
- Blood-drenched faceted leather Butcher Apron & grim Skull Belt-Buckle with hanging iron chains
- Savage Horned Iron Executioner War-Helm with curved ram horns, ivory war-tusks & blazing crimson eyes
- Asymmetric Shoulders: massive spiked blackened-iron right pauldron (-X) + dual Champion Skull Trophy Rack on left (+X)
- Right Hand (-X): Colossal Serrated "Cutelo da Fúria Imortal" with dark notched spine & blazing crimson blood-edge
- Left Hand (+X): Heavy Chained Wicked Curved Iron Butcher Meat-Hook ("Gancho do Carniceiro")
- Single joined multi-material flat-shaded GLB (~95-150 KB, ~2k tris).

Orientation convention:
  -Y = FRONT (faces +Z camera in Three.js after export_yup=True)
  +Y = BACK
  +Z = UP    (grounded cleanly at Z = 0.0)
  +X = Character's LEFT (viewer's right from front)
  -X = Character's RIGHT (viewer's left from front)
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "valgar_butcher_boss.glb"))
PREVIEW_DIR = os.environ.get(
    "BOSS_PREVIEW_DIR",
    r"C:\Users\RKHJ\.gemini\antigravity\brain\806c3324-4111-4a4d-adf2-0f93bc09c8dd\scratch",
)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.50, metallic=0.20, emission_hex=None, emission_strength=0.0):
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


def add_loft(name, rings_pts, mats, mat_per_ring=None, cap_start=True, cap_end=True, face_mat_fn=None):
    bm = bmesh.new()
    rings = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings_pts]
    n_s = len(rings[0])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(n_s):
            sn = (s + 1) % n_s
            if face_mat_fn is not None:
                mi = face_mat_fn(i, s)
            elif mat_per_ring is not None:
                mi = mat_per_ring[i]
            else:
                mi = 0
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
    v_b = bm.verts.new(c - fv * (d * 0.70))
    for tri in [
        (v_top, v_f, v_r), (v_top, v_l, v_f), (v_top, v_r, v_b), (v_top, v_b, v_l),
        (v_bot, v_r, v_f), (v_bot, v_f, v_l), (v_bot, v_b, v_r), (v_bot, v_l, v_b),
    ]:
        bm.faces.new(tri).material_index = mi
    return link_flat(name, bm, mats)


def add_plate_shard(name, base_l, base_r, tip, thickness_dir, thick=0.035, mats=None, mi=0, mid_bulge=0.022):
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


def add_curved_horn(name, pts, widths, thicknesses, up_hint, mats, base_mi=0, glow_mi=1):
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


def add_beveled_block(name, center, sx, sy, sz, rot=(0, 0, 0), bevel=0.02, mats=None, mi=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
    R = Euler(rot, "XYZ").to_matrix()
    c = Vector(center)
    for v in bm.verts:
        v.co = c + R @ v.co
    for f in bm.faces:
        f.material_index = mi
    return link_flat(name, bm, mats, mi)


def add_trophy_skull(name, center, rot_euler, scale, mats):
    """Crisp faceted ivory champion trophy skull with dark sunken eye sockets."""
    c = Vector(center)
    R = Euler(rot_euler, "XYZ").to_matrix()
    s = scale
    bm = bmesh.new()
    verts = [
        ( 0.00,  0.04,  0.10), ( 0.08,  0.00,  0.06), (-0.08,  0.00,  0.06),
        ( 0.00, -0.09,  0.08), ( 0.07, -0.07,  0.04), (-0.07, -0.07,  0.04),
        ( 0.08, -0.07, -0.02), (-0.08, -0.07, -0.02), ( 0.00, -0.10, -0.01),
        ( 0.05, -0.08, -0.08), (-0.05, -0.08, -0.08), ( 0.00, -0.09, -0.09),
        ( 0.05,  0.04, -0.06), (-0.05,  0.04, -0.06),
    ]
    bv = [bm.verts.new(c + R @ (Vector(v) * s)) for v in verts]
    faces = [
        (0, 1, 4, 3), (0, 3, 5, 2), (1, 6, 4), (2, 5, 7),
        (3, 4, 8), (3, 8, 5), (4, 6, 9, 8), (5, 8, 10, 7),
        (8, 9, 11), (8, 11, 10), (6, 12, 9), (7, 10, 13),
        (1, 12, 6), (2, 7, 13), (9, 12, 13, 10), (9, 10, 11),
        (0, 2, 13, 12, 1),
    ]
    for f in faces:
        bm.faces.new([bv[k] for k in f]).material_index = 5
    link_flat(name, bm, mats)
    # Dark sunken eye sockets & nasal cavity so skulls look grim and fierce!
    for sx in (-1, 1):
        add_diamond_gem(
            f"{name}_eye_{sx}",
            c + R @ (Vector((sx * 0.036, -0.088, 0.024)) * s),
            R @ Vector((1, 0, 0)), R @ Vector((0, -1, 0)), R @ Vector((0, 0, 1)),
            0.025 * s, 0.018 * s, 0.018 * s, mats, 1,
        )
    add_diamond_gem(
        f"{name}_nose",
        c + R @ (Vector((0.0, -0.098, -0.022)) * s),
        R @ Vector((1, 0, 0)), R @ Vector((0, -1, 0)), R @ Vector((0, 0, 1)),
        0.012 * s, 0.014 * s, 0.020 * s, mats, 1,
    )


def build_valgar():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # BLOOD-BUTCHER WARLORD PALETTE (Matches #B71C1C / #880E4F Valgar Identity!)
    # =========================================================================
    m_skin     = make_mat("vlg_skin",     0x632c2c, roughness=0.64, metallic=0.06)   # 0: scarred crimson-umber brute flesh
    m_iron_d   = make_mat("vlg_iron_d",   0x18171c, roughness=0.52, metallic=0.55)   # 1: blackened dark executioner iron
    m_iron     = make_mat("vlg_iron",     0x2d2e38, roughness=0.38, metallic=0.70)   # 2: forged steel armor & chains
    m_iron_hi  = make_mat("vlg_iron_hi",  0x5a5e70, roughness=0.28, metallic=0.80)   # 3: bright sharpened steel bevels
    m_blood    = make_mat("vlg_blood",    0x780f16, roughness=0.34, metallic=0.14)   # 4: blood-drenched crimson leather apron
    m_bone     = make_mat("vlg_bone",     0xe8e0cc, roughness=0.44, metallic=0.04)   # 5: trophy skulls, ribs & war-tusks
    m_bone_d   = make_mat("vlg_bone_d",   0xa69b84, roughness=0.54, metallic=0.04)   # 6: shadowed weathered bone
    m_crimson  = make_mat("vlg_crimson",  0xc91018, roughness=0.20, metallic=0.16,
                          emission_hex=0xe6141c, emission_strength=0.68)             # 7: vivid blood-fury cleaver edge
    m_crim_hi  = make_mat("vlg_crim_hi",  0xff2b2b, roughness=0.14, metallic=0.08,
                          emission_hex=0xff221e, emission_strength=1.25)             # 8: fierce burning feral eyes & blood gem
    mats = [m_skin, m_iron_d, m_iron, m_iron_hi, m_blood, m_bone, m_bone_d, m_crimson, m_crim_hi]

    # =========================================================================
    # 1. HULKING HUNCHED BRUTE TORSO, BONE-RIB HARNESS & BLOOD BUTCHER APRON!
    # =========================================================================
    torso_rings = [
        ellipse_ring((0,  0.02, 0.62), 0.250, 0.215, n=8, diamond=True),             # wide heavy hips
        ellipse_ring((0,  0.00, 0.78), 0.290, 0.245, n=8, front_peak=1.10),          # hulking brute gut!
        ellipse_ring((0, -0.02, 0.98), 0.370, 0.275, n=8, front_peak=1.12),          # massive barrel chest
        ellipse_ring((0, -0.03, 1.18), 0.415, 0.285, n=8, front_peak=1.10),          # broad hunched brute shoulders!
        ellipse_ring((0,  0.02, 1.33), 0.310, 0.230, n=8),                           # thick hunched trapezius hump
        ellipse_ring((0,  0.02, 1.39), 0.175, 0.165, n=8),                           # thick bull neck
    ]
    add_loft("brute_torso", torso_rings, mats, mat_per_ring=[1, 0, 0, 0, 0])

    # "Couraça de Ossos e Aço" — Bold Exposed Bone Rib-Cage Armor & Diagonal Iron Straps!
    for ri, (zb, zf, wx, dy) in enumerate([(1.20, 1.15, 0.43, -0.345), (1.07, 1.02, 0.41, -0.352), (0.94, 0.89, 0.36, -0.335)]):
        for sx in (-1, 1):
            add_curved_horn(
                f"bone_rib_{ri}_{sx}",
                [
                    (sx * 0.14,  0.22, zb + 0.03),
                    (sx * wx,   -0.02, (zb + zf) * 0.5 + 0.02),
                    (sx * (wx * 0.78), dy * 0.78, zf),
                    (sx * 0.068, dy, zf - 0.02),
                ],
                [0.040, 0.042, 0.032],
                [0.026, 0.028, 0.020],
                (0, 0, 1),
                mats, base_mi=6, glow_mi=5,
            )
    # Crossed Blackened-Iron War-Harness Straps over the muscular torso!
    for sx in (-1, 1):
        add_limb_tube(
            f"harness_strap_{sx}",
            [(sx * 0.34, -0.02, 1.28), (sx * 0.18, -0.31, 1.12), (0.0, -0.33, 0.98), (sx * -0.18, -0.29, 0.80)],
            [(0.036, 0.024), (0.036, 0.024), (0.038, 0.024), (0.034, 0.022)],
            mats, n=4, mat_per_seg=[1, 2, 1],
        )
    # Central Iron Sternum Clasp + Glowing Blood-Fury Core Gem!
    add_beveled_block("chest_clasp", (0.0, -0.318, 1.04), 0.16, 0.09, 0.30, bevel=0.016, mats=mats, mi=2)
    add_diamond_gem("blood_core", (0.0, -0.368, 1.04), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.052, 0.034, 0.080, mats, 8)

    # Heavy Blackened Iron Butcher Belt + Grim Ivory Skull Buckle + Blood-Drenched Butcher Apron!
    belt_rings = [
        ellipse_ring((0, 0.00, 0.66), 0.285, 0.245, n=8, front_peak=1.12),
        ellipse_ring((0, 0.00, 0.76), 0.290, 0.248, n=8, front_peak=1.12),
    ]
    add_loft("butcher_belt", belt_rings, mats, mat_per_ring=[1])
    add_trophy_skull("belt_skull", (0.0, -0.265, 0.72), (0.08, 0.0, 0.0), 1.05, mats)

    # Blood-Drenched Faceted Leather Butcher Apron hanging down in front & ragged side tassets!
    bm_ap = bmesh.new()
    ap_rows = [
        (0.71, -0.265, -0.17, 0.17),
        (0.48, -0.285, -0.21, 0.21),
        (0.24, -0.295, -0.23, 0.23),
    ]
    ap_dz = [0.05, -0.05, 0.04, -0.06, 0.03]
    fg, bg = [], []
    for ri, (rz, ry, xmin, xmax) in enumerate(ap_rows):
        fr, br = [], []
        for ci in range(5):
            u = ci / 4.0
            x = xmin + (xmax - xmin) * u
            curve = 0.035 * ((2.0 * u - 1.0) ** 2)
            z = rz + (ap_dz[ci] if ri == 2 else 0.0)
            fr.append(bm_ap.verts.new(Vector((x, ry + curve - 0.016, z))))
            br.append(bm_ap.verts.new(Vector((x, ry + curve + 0.016, z))))
        fg.append(fr)
        bg.append(br)
    for r in range(2):
        for c in range(4):
            bm_ap.faces.new((fg[r][c], fg[r + 1][c], fg[r + 1][c + 1], fg[r][c + 1])).material_index = 7 if (r == 1 and c in (1, 2)) else 4
            bm_ap.faces.new((bg[r][c], bg[r][c + 1], bg[r + 1][c + 1], bg[r + 1][c])).material_index = 1
    for c in range(4):
        bm_ap.faces.new((fg[-1][c], bg[-1][c], bg[-1][c + 1], fg[-1][c + 1])).material_index = 7
    link_flat("butcher_apron", bm_ap, mats)

    # Heavy Armored Back Spine Plates & Spiked Iron Harness Straps on back (+Y)
    for sz in (0.88, 1.04, 1.20):
        add_plate_shard(f"back_spike_{sz:.2f}", (-0.07, 0.22, sz - 0.05), (0.07, 0.22, sz - 0.05), (0.0, 0.39, sz + 0.06), (0, 0.35, 0.94), 0.044, mats, 2, 0.022)

    # =========================================================================
    # 2. SAVAGE HORNED IRON EXECUTIONER WAR-HELM, WAR-TUSKS & CRIMSON EYES!
    # =========================================================================
    helm_rings = [
        ellipse_ring((0, -0.05, 1.24), 0.145, 0.165, n=8, front_peak=1.18),
        ellipse_ring((0, -0.06, 1.37), 0.168, 0.185, n=8, front_peak=1.22),
        ellipse_ring((0, -0.05, 1.49), 0.155, 0.170, n=8, front_peak=1.16),
        ellipse_ring((0, -0.03, 1.59), 0.095, 0.115, n=8),
        ellipse_ring((0, -0.01, 1.65), 0.030, 0.042, n=8),
    ]
    add_loft("executioner_helm", helm_rings, mats, mat_per_ring=[1, 2, 1, 2])

    # Jagged Iron Crest Ridge on Helm
    add_plate_shard("helm_ridge", (0, -0.22, 1.49), (0, 0.10, 1.54), (0, -0.04, 1.72), (1, 0, 0), 0.036, mats, 3, 0.018)

    # Fierce Burning Crimson Feral Slit Eyes, Iron Jaw-Grille & Upturned Ivory War-Tusks!
    add_beveled_block("iron_jaw", (0.0, -0.215, 1.305), 0.20, 0.095, 0.115, bevel=0.015, mats=mats, mi=1)
    for sx in (-1, 1):
        add_plate_shard(
            f"eye_crimson_{sx}",
            (sx * 0.020, -0.258, 1.400), (sx * 0.115, -0.218, 1.442),
            (sx * 0.092, -0.228, 1.388), (sx * 0.25, -0.96, 0.0), 0.022, mats, 8, 0.010,
        )
        # Massive Curved Ivory War-Tusks jutting up from the spiked iron jaw!
        add_curved_horn(
            f"war_tusk_{sx}",
            [
                (sx * 0.088, -0.220, 1.295),
                (sx * 0.135, -0.275, 1.335),
                (sx * 0.145, -0.295, 1.415),
            ],
            [0.034, 0.022],
            [0.026, 0.016],
            (0, -1, 0),
            mats, base_mi=6, glow_mi=5,
        )
        # Huge Sweeping Curved Iron Ram War-Horns flanking the helm!
        add_curved_horn(
            f"ram_horn_{sx}",
            [
                (sx * 0.135, -0.05, 1.48),
                (sx * 0.270, -0.04, 1.54),
                (sx * 0.355, -0.08, 1.66),
                (sx * 0.305, -0.16, 1.78),
            ],
            [0.058, 0.046, 0.028],
            [0.042, 0.032, 0.018],
            (0, 0, 1),
            mats, base_mi=2, glow_mi=5,
        )

    # =========================================================================
    # 3. ASYMMETRIC WARLORD SHOULDERS: SPIKED IRON (-X) vs SKULL TROPHY RACK (+X)!
    # =========================================================================
    # RIGHT SHOULDER (-X): Massive Blackened-Iron Spiked Executioner Pauldron!
    pr_rings = [
        ellipse_ring((-0.40, -0.01, 1.08), 0.175, 0.195, n=6, rot_y=0.22),
        ellipse_ring((-0.46, -0.01, 1.24), 0.215, 0.220, n=6, rot_y=0.30),
        ellipse_ring((-0.49,  0.00, 1.36), 0.155, 0.165, n=6, rot_y=0.38),
    ]
    add_loft("pauldron_R", pr_rings, mats, mat_per_ring=[1, 2])
    # 3 Lethal Forged Steel Pauldron Spikes bursting radially!
    for si, (sy, sz, dy, dz) in enumerate([(-0.10, 1.30, -0.14, 0.24), (0.00, 1.34, 0.00, 0.32), (0.11, 1.29, 0.15, 0.22)]):
        add_plate_shard(
            f"pauld_spike_R_{si}",
            (-0.46, sy - 0.04, sz), (-0.46, sy + 0.04, sz),
            (-0.74, sy + dy, sz + dz), (0.4, -0.5, 0.75), 0.046, mats, 3, 0.022,
        )

    # LEFT SHOULDER (+X): Brutal Iron Mantle Strapped with 2 Sculpted Champion Trophy Skulls!
    add_plate_shard("pauldron_L_base", (0.32, -0.16, 1.18), (0.34, 0.16, 1.18), (0.60, 0.00, 1.08), (0.75, 0.0, 0.65), 0.068, mats, 2, 0.036)
    add_trophy_skull("trophy_skull_1", (0.44, -0.07, 1.30), (0.12, 0.25, -0.35), 1.35, mats)
    add_trophy_skull("trophy_skull_2", (0.49,  0.11, 1.23), (-0.10, 0.38, -1.10), 1.12, mats)

    # =========================================================================
    # 4. MUSCULAR BRUTE LEGS, SPIKED IRON GREAVES & WAR-SABATONS ("Botas do Frenesi")!
    # =========================================================================
    leg_specs = [
        ("R", -1, [
            (-0.18,  0.00, 0.65), (-0.23, -0.03, 0.48), (-0.26, -0.05, 0.36),
            (-0.29, -0.02, 0.20), (-0.31,  0.00, 0.08), (-0.32, -0.02, 0.02),
        ]),
        ("L",  1, [
            ( 0.18,  0.00, 0.65), ( 0.23, -0.02, 0.48), ( 0.26, -0.04, 0.36),
            ( 0.29,  0.00, 0.20), ( 0.31,  0.02, 0.08), ( 0.32,  0.00, 0.02),
        ]),
    ]
    for tag, sx, jts in leg_specs:
        add_limb_tube(
            f"leg_{tag}",
            jts,
            [
                (0.155, 0.155), (0.148, 0.150), (0.125, 0.130),
                (0.142, 0.148), (0.128, 0.135), (0.125, 0.138),
            ],
            mats, n=6, mat_per_seg=[0, 0, 2, 1, 2],
        )
        kn = Vector(jts[2])
        add_plate_shard(
            f"knee_{tag}",
            kn + Vector((sx * -0.10, -0.115, 0.085)), kn + Vector((sx * 0.10, -0.105, 0.085)),
            kn + Vector((sx * 0.01, -0.205, -0.09)), (sx * 0.22, -0.95, 0.20), 0.068, mats, 3, 0.044,
        )
        # War Sabatons planted flat on Z = 0.0
        ft = Vector(jts[5])
        fwd_b = Vector((sx * 0.24, -0.97, 0.0)).normalized()
        side_b = Vector((0, 0, 1)).cross(fwd_b).normalized()
        boot_rings = [
            [ft + side_b * (-0.115) - fwd_b * 0.115 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.115) - fwd_b * 0.115 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.102) - fwd_b * 0.082 + Vector((0, 0,  0.105)),
             ft + side_b * (-0.102) - fwd_b * 0.082 + Vector((0, 0,  0.105))],
            [ft + side_b * (-0.128) + fwd_b * 0.110 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.128) + fwd_b * 0.110 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.095) + fwd_b * 0.095 + Vector((0, 0,  0.095)),
             ft + side_b * (-0.095) + fwd_b * 0.095 + Vector((0, 0,  0.095))],
            [ft + side_b * (-0.055) + fwd_b * 0.245 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.055) + fwd_b * 0.245 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.040) + fwd_b * 0.220 + Vector((0, 0,  0.038)),
             ft + side_b * (-0.040) + fwd_b * 0.220 + Vector((0, 0,  0.038))],
        ]
        add_loft(f"boot_{tag}", boot_rings, mats, mat_per_ring=[1, 3])

    # =========================================================================
    # 5. MUSCULAR ARMS, COLOSSAL BLOOD CLEAVER (-X) & WICKED MEAT-HOOK (+X)!
    # =========================================================================
    # Right Arm (-X): Gripping the Colossal Serrated "Cutelo da Fúria Imortal"!
    r_hand = Vector((-0.60, -0.26, 0.72))
    add_limb_tube(
        "arm_R",
        [(-0.42, 0.00, 1.15), (-0.50, -0.05, 0.99), (-0.54, -0.09, 0.88), (-0.58, -0.18, 0.78), r_hand],
        [(0.132, 0.132), (0.122, 0.122), (0.108, 0.108), (0.122, 0.122), (0.095, 0.095)],
        mats, n=6, mat_per_seg=[0, 0, 2, 1],
    )
    add_beveled_block("fist_R", r_hand, 0.15, 0.15, 0.14, bevel=0.024, mats=mats, mi=2)

    # COLOSSAL SERRATED "CUTELO DA FÚRIA IMORTAL" (Angled 3/4 so broad blade profile & blood-edge shine from front!)
    cl_dir  = Vector((-0.26, -0.18, 0.948)).normalized()   # rises powerfully outward-up!
    cl_edge = Vector((0.84, -0.52, -0.16)).normalized()    # broad blade face clearly visible from front 3/4!
    cl_norm = cl_dir.cross(cl_edge).normalized()
    cl_edge = cl_norm.cross(cl_dir).normalized()

    # Heavy wrapped iron hilt & skull pommel
    h_bot = r_hand - cl_dir * 0.36
    h_top = r_hand + cl_dir * 0.18
    add_limb_tube("cleaver_hilt", [h_bot, r_hand, h_top], [(0.044, 0.044), (0.042, 0.042), (0.052, 0.052)], mats, n=6, mat_per_seg=[4, 2])
    add_diamond_gem("cleaver_pommel", h_bot, cl_edge, cl_norm, cl_dir, 0.065, 0.065, 0.075, mats, 3)

    # Massive Broad Faceted Cleaver Blade with Thick Notched Steel Spine + Blazing Crimson Cutting Edge!
    bm_cl = bmesh.new()
    # (along_dir, back_spine_w, front_edge_w, spine_thick)
    cl_secs = [
        (0.16, 0.085, 0.135, 0.046),
        (0.42, 0.098, 0.215, 0.044),
        (0.68, 0.110, 0.245, 0.042),
        (0.96, 0.122, 0.265, 0.040),
        (1.16, 0.105, 0.215, 0.034),
    ]
    cl_rings = []
    for d_off, bs, fe, th in cl_secs:
        c = r_hand + cl_dir * d_off
        cl_rings.append([
            bm_cl.verts.new(c - cl_edge * bs + cl_norm * (th * 0.72)),   # 0: back-spine right
            bm_cl.verts.new(c - cl_edge * bs - cl_norm * (th * 0.72)),   # 1: back-spine left
            bm_cl.verts.new(c + cl_edge * (fe * 0.35) - cl_norm * th),   # 2: mid-fuller left
            bm_cl.verts.new(c + cl_edge * fe),                           # 3: razor crimson cutting edge!
            bm_cl.verts.new(c + cl_edge * (fe * 0.35) + cl_norm * th),   # 4: mid-fuller right
        ])
    v_cl_tip = bm_cl.verts.new(r_hand + cl_dir * 1.28 + cl_edge * 0.08)

    for i in range(len(cl_rings) - 1):
        ra, rb = cl_rings[i], cl_rings[i + 1]
        for s in range(5):
            sn = (s + 1) % 5
            f = bm_cl.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
            if s in (2, 3):
                f.material_index = 7 if i < 3 else 8   # blazing crimson blood-fury cutting bevel!
            elif s == 0:
                f.material_index = 1                   # thick blackened steel spine
            else:
                f.material_index = 2 if i % 2 == 0 else 3
    for s in range(5):
        sn = (s + 1) % 5
        bm_cl.faces.new((cl_rings[-1][s], cl_rings[-1][sn], v_cl_tip)).material_index = 7 if s in (2, 3) else 3
    # Cap heel of cleaver cleanly
    v_heel = bm_cl.verts.new(r_hand + cl_dir * 0.14)
    for s in range(5):
        sn = (s + 1) % 5
        bm_cl.faces.new((cl_rings[0][sn], cl_rings[0][s], v_heel)).material_index = 1
    link_flat("blood_cleaver", bm_cl, mats)

    # Cleaver Butcher-Ring / Glowing Blood Jewel & Spine Saw-Teeth!
    add_diamond_gem("cleaver_blood_eye", r_hand + cl_dir * 0.96 + cl_edge * 0.02, cl_edge, cl_norm, cl_dir, 0.048, 0.056, 0.052, mats, 8)
    for ti, td in enumerate((0.46, 0.72, 0.98)):
        tc = r_hand + cl_dir * td - cl_edge * 0.10
        add_plate_shard(f"cleaver_tooth_{ti}", tc - cl_dir * 0.06, tc + cl_dir * 0.06, tc - cl_edge * 0.12 - cl_dir * 0.04, cl_norm, 0.036, mats, 3, 0.015)

    # Left Arm (+X): Muscular Chain-Wrapped Forearm wielding the Wicked Curved MEAT-HOOK!
    l_hand = Vector((0.60, -0.26, 0.68))
    add_limb_tube(
        "arm_L",
        [(0.42, 0.00, 1.15), (0.50, -0.04, 0.99), (0.55, -0.09, 0.87), (0.58, -0.18, 0.77), l_hand],
        [(0.132, 0.132), (0.122, 0.122), (0.108, 0.108), (0.128, 0.128), (0.098, 0.098)],
        mats, n=6, mat_per_seg=[0, 0, 2, 1],
    )
    add_beveled_block("fist_L", l_hand, 0.15, 0.15, 0.14, bevel=0.024, mats=mats, mi=2)

    # Massive Wicked Curved Butcher Meat-Hook sweeping boldly outward-forward from left fist!
    hook_pts = [
        l_hand + Vector(( 0.00,  0.02,  0.04)),
        l_hand + Vector(( 0.10, -0.16, -0.14)),
        l_hand + Vector(( 0.24, -0.28, -0.28)),
        l_hand + Vector(( 0.36, -0.28, -0.14)),
        l_hand + Vector(( 0.34, -0.22,  0.06)),
        l_hand + Vector(( 0.18, -0.18,  0.14)),  # razor inward-curving blood-hook barb tip!
    ]
    add_curved_horn(
        "butcher_meat_hook",
        hook_pts,
        [0.056, 0.052, 0.048, 0.040, 0.024],
        [0.038, 0.036, 0.032, 0.026, 0.014],
        (0, -1, 0),
        mats, base_mi=3, glow_mi=7,
    )
    # Secondary jagged inner barb on the meat-hook!
    add_plate_shard(
        "hook_barb",
        hook_pts[3] + Vector((-0.02, 0.0, 0.04)), hook_pts[3] + Vector((0.02, 0.0, -0.04)),
        hook_pts[3] + Vector((-0.14, -0.02, 0.10)), (0, -1, 0), 0.028, mats, 8, 0.012,
    )

    # =========================================================================
    # 6. JOIN INTO SINGLE CLEAN MESH, NORMALIZE & EXPORT COMPACT .GLB
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    hero.name = "valgar_butcher_boss"

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in hero.bound_box:
        w = hero.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.64 / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    hero.location = Vector((-cx * scale, -cy * scale, -mn.z * scale))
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
    tri_count = sum(len(p.vertices) - 2 for p in hero.data.polygons)
    print(f"[VALGAR GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    # =========================================================================
    # 7. RENDER MULTI-ANGLE EEVEE PREVIEWS
    # =========================================================================
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 760
    scene.render.resolution_y = 600

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.022, 0.012, 0.015, 1.0)
        bg.inputs["Strength"].default_value = 0.78

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.52, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.4, 2.8), 190, (1.0, 0.92, 0.90), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.4, 1.8, 2.6), 155, (1.0, 0.25, 0.22), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 80, (0.95, 0.80, 0.78))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 44
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_valgar_v2_front34.png", Vector((0.85, -3.30, 1.40)), Vector((0.0, 0.0, 0.80))),
        ("preview_valgar_v2_left34.png",  Vector((-2.05, -2.60, 1.38)), Vector((0.0, 0.0, 0.80))),
        ("preview_valgar_v2_back.png",    Vector((0.85,  3.20, 1.48)), Vector((0.0, 0.0, 0.80))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW VALGAR] Rendered {out_png}")


if __name__ == "__main__":
    build_valgar()
