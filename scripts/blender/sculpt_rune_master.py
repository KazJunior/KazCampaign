"""
Custom High-Craft Faceted Low-Poly Sculpt: Arquimago das Runas (rune_master_boss.glb)
Crafted in the same faceted low-poly boss aesthetic as Leviatã, Astaroth, Devorador, Arauto & Vulcanus:
- Levitating Arcane Rune-Hierophant hovering above a grounded faceted Gold & Violet Magic Circle Seal
- Layered royal arcane indigo-plum robes with ornate gilded front ceremonial stole & inlaid rune diamonds
- Sweeping high-collared ceremonial archmage mantle & billowing back cape with luminous violet inner lining
- Commanding tall faceted Runic Mitre Crown ("Mitra do Guardião Rúnico") with glowing Eye of Wisdom crystal
- Sculpted enigmatic arcane visage with blazing violet eyes & angular flowing silver-white sage beard
- Majestic geometric Gold & Violet Runic Halo Ring hovering behind the head & shoulders (+Y)
- 4 Orbiting Floating Carved Obsidian Runic Monoliths at staggered heights with glowing violet rune cores
- Right Hand (-X): Grand Gilded Crystalline Rune Staff cradling a levitating blazing violet arcane prism
- Left Hand (+X): Levitating Open "Grimório Rúnico do Arquimago" with glowing violet pages & rising glyphs
- Single joined multi-material flat-shaded GLB (~95-155 KB, ~2k tris).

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
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "rune_master_boss.glb"))
PREVIEW_DIR = os.environ.get(
    "BOSS_PREVIEW_DIR",
    r"C:\Users\RKHJ\.gemini\antigravity\brain\806c3324-4111-4a4d-adf2-0f93bc09c8dd\scratch",
)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.50, metallic=0.18, emission_hex=None, emission_strength=0.0):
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


def ellipse_ring(center, rx, ry, n=8, rot_x=0.0, rot_y=0.0, rot_z=0.0, front_peak=1.0, diamond=False, wave_amp=0.0, wave_freq=4):
    c = Vector(center)
    R = Euler((rot_x, rot_y, rot_z), "XYZ").to_matrix()
    pts = []
    for k in range(n):
        ang = (2.0 * math.pi * k) / n
        w = 1.0 + wave_amp * math.sin(ang * wave_freq)
        x = math.cos(ang) * rx * w
        y = math.sin(ang) * ry * w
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


def add_faceted_ring(name, center, major_r, minor_r, segs=12, rot=(0, 0, 0), mats=None, mi=0):
    """Crisp faceted diamond-cross-section arcane ring/halo."""
    bm = bmesh.new()
    R = Euler(rot, "XYZ").to_matrix()
    c = Vector(center)
    rings = []
    for i in range(segs):
        th = (2.0 * math.pi * i) / segs
        ct, st = math.cos(th), math.sin(th)
        ring = []
        for j in range(4):
            ph = (2.0 * math.pi * j) / 4.0
            cp, sp = math.cos(ph), math.sin(ph)
            p_loc = Vector(((major_r + minor_r * cp) * ct, (major_r + minor_r * cp) * st, minor_r * sp))
            ring.append(bm.verts.new(c + R @ p_loc))
        rings.append(ring)
    for i in range(segs):
        ra, rb = rings[i], rings[(i + 1) % segs]
        for j in range(4):
            jn = (j + 1) % 4
            bm.faces.new((ra[j], rb[j], rb[jn], ra[jn])).material_index = mi
    return link_flat(name, bm, mats, mi)


def add_beveled_block(name, center, sx, sy, sz, rot=(0, 0, 0), bevel=0.015, mats=None, mi=0):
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


def add_hull(name, verts, faces, mats, mi=0):
    bm = bmesh.new()
    bv = [bm.verts.new(Vector(v)) for v in verts]
    for f in faces:
        bm.faces.new([bv[k] for k in f]).material_index = mi
    return link_flat(name, bm, mats)


def add_runic_monolith(name, center, tilt_euler, scale_h, mats):
    """Floating chiseled obsidian rune-obelisk stone with embedded blazing violet rune core."""
    c = Vector(center)
    R = Euler(tilt_euler, "XYZ").to_matrix()
    bm = bmesh.new()
    s = scale_h
    w = 0.068 * s
    d = 0.044 * s
    # Tapered bottom tip -> mid chiseled hexagonal stone -> sharp top obelisk tip
    v_bot = bm.verts.new(c + R @ Vector((0, 0, -0.22 * s)))
    r1 = [
        bm.verts.new(c + R @ Vector(( w * 0.80, -d * 0.80, -0.10 * s))),
        bm.verts.new(c + R @ Vector(( w * 1.00,  0.00,     -0.10 * s))),
        bm.verts.new(c + R @ Vector(( w * 0.80,  d * 0.80, -0.10 * s))),
        bm.verts.new(c + R @ Vector((-w * 0.80,  d * 0.80, -0.10 * s))),
        bm.verts.new(c + R @ Vector((-w * 1.00,  0.00,     -0.10 * s))),
        bm.verts.new(c + R @ Vector((-w * 0.80, -d * 0.80, -0.10 * s))),
    ]
    r2 = [
        bm.verts.new(c + R @ Vector(( w * 0.92, -d * 0.90,  0.11 * s))),
        bm.verts.new(c + R @ Vector(( w * 1.12,  0.00,      0.11 * s))),
        bm.verts.new(c + R @ Vector(( w * 0.92,  d * 0.90,  0.11 * s))),
        bm.verts.new(c + R @ Vector((-w * 0.92,  d * 0.90,  0.11 * s))),
        bm.verts.new(c + R @ Vector((-w * 1.12,  0.00,      0.11 * s))),
        bm.verts.new(c + R @ Vector((-w * 0.92, -d * 0.90,  0.11 * s))),
    ]
    v_top = bm.verts.new(c + R @ Vector((0, 0, 0.25 * s)))
    for k in range(6):
        kn = (k + 1) % 6
        bm.faces.new((r1[kn], r1[k], v_bot)).material_index = 5
        bm.faces.new((r1[k], r1[kn], r2[kn], r2[k])).material_index = 5 if k % 2 == 0 else 1
        bm.faces.new((r2[k], r2[kn], v_top)).material_index = 3 if k in (0, 3) else 5
    link_flat(name, bm, mats)

    # Embedded glowing electric-violet arcane rune diamond shining boldly on BOTH faces of the monolith!
    add_diamond_gem(
        f"{name}_gem", c + R @ Vector((0, 0, 0.01 * s)),
        R @ Vector((1, 0, 0)), R @ Vector((0, -1, 0)), R @ Vector((0, 0, 1)),
        0.048 * s, 0.072 * s, 0.105 * s, mats, 9,
    )


def build_rune_master():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # ROYAL ARCANE RUNE-ARCHMAGE PALETTE (Matches #7C4DFF / #651FFF / #B388FF!)
    # =========================================================================
    m_robe    = make_mat("rm_robe",    0x271352, roughness=0.58, metallic=0.10)   # 0: rich royal arcane indigo-violet robe
    m_robe_d  = make_mat("rm_robe_d",  0x14082e, roughness=0.68, metallic=0.08)   # 1: deep shadow velvet folds
    m_robe_in = make_mat("rm_robe_in", 0x4c1d95, roughness=0.44, metallic=0.12,
                         emission_hex=0x4c1d95, emission_strength=0.28)           # 2: luminous amethyst inner robe lining
    m_gold    = make_mat("rm_gold",    0xd49618, roughness=0.28, metallic=0.82)   # 3: ornate antique archmage gold
    m_gold_hi = make_mat("rm_gold_hi", 0xf5c842, roughness=0.22, metallic=0.86)   # 4: bright gilded bevel trim
    m_stone   = make_mat("rm_stone",   0x2e334a, roughness=0.58, metallic=0.22)   # 5: chiseled ancient rune-monolith slate
    m_skin    = make_mat("rm_skin",    0x8e7c94, roughness=0.58, metallic=0.05)   # 6: shadowed mystic arcane visage (makes glowing eyes pop!)
    m_beard   = make_mat("rm_beard",   0xdce6f2, roughness=0.48, metallic=0.04)   # 7: crisp silver-white faceted sage beard
    m_rune    = make_mat("rm_rune",    0x6818f0, roughness=0.18, metallic=0.12,
                         emission_hex=0x7822ff, emission_strength=0.68)           # 8: rich saturated electric arcane violet!
    m_rune_hi = make_mat("rm_rune_hi", 0x942eff, roughness=0.12, metallic=0.08,
                         emission_hex=0xa63aff, emission_strength=1.10)           # 9: blazing neon royal-violet core/eyes/crystals!
    mats = [m_robe, m_robe_d, m_robe_in, m_gold, m_gold_hi, m_stone, m_skin, m_beard, m_rune, m_rune_hi]

    # =========================================================================
    # 1. GROUNDED DOUBLE-RINGED ARCANE MAGIC CIRCLE SEAL (Z = 0.0..0.04)
    # =========================================================================
    add_faceted_ring("seal_outer", (0, 0, 0.022), major_r=0.45, minor_r=0.022, segs=12, mats=mats, mi=3)
    add_faceted_ring("seal_inner", (0, 0, 0.026), major_r=0.32, minor_r=0.020, segs=8, mats=mats, mi=8)
    # 4 Golden Cardinal Seal Runes + Glowing Center Nexus Anchor
    for k in range(4):
        ang = k * (math.pi * 0.5) + math.pi * 0.25
        ca, sa = math.cos(ang), math.sin(ang)
        add_diamond_gem(f"seal_node_{k}", (ca * 0.45, sa * 0.45, 0.032), (ca, sa, 0), (-sa, ca, 0), (0, 0, 1), 0.055, 0.034, 0.028, mats, 9)
    # 3 Slender Swirling Arcane Mana Currents rising from the Magic Circle to levitate the Archmage!
    for k in range(3):
        a0 = k * (2.0 * math.pi / 3.0) + 0.4
        arc_pts = []
        for st in range(5):
            t = st / 4.0
            ang = a0 + t * 1.45
            rad = 0.28 * (1.0 - 0.35 * t)
            z = 0.025 + t * 0.24
            arc_pts.append((math.cos(ang) * rad, math.sin(ang) * rad, z))
        add_limb_tube(
            f"lev_arc_{k}",
            arc_pts,
            [(0.026, 0.026), (0.022, 0.022), (0.018, 0.018), (0.014, 0.014), (0.010, 0.010)],
            mats, n=4, mat_per_seg=[8, 9, 8, 9],
        )
    # Central subtle glowing runic anchor crystal at center of floor seal
    add_diamond_gem("seal_center_gem", (0, 0, 0.035), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.085, 0.085, 0.035, mats, 8)

    # =========================================================================
    # 2. LEVITATING CEREMONIAL ARCHMAGE ROBES & ORNATE GOLD STOLE!
    # =========================================================================
    robe_rings = [
        ellipse_ring((0,  0.00, 0.20), 0.285, 0.245, n=10, wave_amp=0.06, wave_freq=5),  # wide hovering robe hem
        ellipse_ring((0,  0.00, 0.42), 0.245, 0.205, n=10, wave_amp=0.05, wave_freq=5),
        ellipse_ring((0, -0.01, 0.66), 0.195, 0.160, n=10),                              # pleated waist
        ellipse_ring((0, -0.01, 0.84), 0.168, 0.140, n=10, front_peak=1.12),             # cinched golden sash
        ellipse_ring((0, -0.02, 1.04), 0.235, 0.168, n=10, front_peak=1.14),             # broad arcane vestment chest
        ellipse_ring((0, -0.01, 1.19), 0.215, 0.155, n=10),                              # shoulders
        ellipse_ring((0,  0.00, 1.25), 0.115, 0.105, n=10),                              # neck
    ]
    def robe_mat(i, s):
        if i == 0:
            return 3 if s % 2 == 0 else 0   # gilded bottom embroidery hem!
        if i == 3:
            return 3                        # golden waist sash!
        return 1 if (i + s) % 3 == 0 else 0
    add_loft("archmage_robe", robe_rings, mats, face_mat_fn=robe_mat)

    # Ornate Gilded Ceremonial Front Stole/Tabard hanging down the front with 3 Blazing Violet Rune Gems!
    add_plate_shard("stole_main", (-0.092, -0.172, 0.88), (0.092, -0.172, 0.88), (0.0, -0.275, 0.18), (0, -1, 0.12), 0.026, mats, 3, 0.018)
    add_plate_shard("stole_inner", (-0.052, -0.188, 0.86), (0.052, -0.188, 0.86), (0.0, -0.285, 0.28), (0, -1, 0.12), 0.016, mats, 0, 0.012)
    for gi, (gz, gy, gs) in enumerate([(0.82, -0.195, 0.044), (0.62, -0.228, 0.036), (0.44, -0.258, 0.032)]):
        add_diamond_gem(f"stole_rune_{gi}", (0.0, gy, gz), (1, 0, 0), (0, -1, 0), (0, 0, 1), gs * 0.85, 0.026, gs * 1.30, mats, 9 if gi == 0 else 8)

    # Ornate Gilded Chest Mantle & High Flared Ceremonial Arcane Collar framing the head!
    for sx in (-1, 1):
        add_plate_shard(
            f"mantle_front_{sx}",
            (sx * 0.04, -0.155, 1.21), (sx * 0.22, -0.06, 1.19),
            (sx * 0.13, -0.170, 0.96), (sx * 0.35, -0.92, 0.15), 0.026, mats, 3, 0.014,
        )
        # Tall Dramatic Flared Archmage Collar Fan rising behind neck & cheeks!
        add_plate_shard(
            f"high_collar_{sx}",
            (sx * 0.12, -0.02, 1.20), (sx * 0.04, 0.14, 1.20),
            (sx * 0.25,  0.10, 1.49), (sx * 0.35, -0.75, 0.45), 0.036, mats, 0, 0.024,
        )
        add_plate_shard(
            f"high_collar_trim_{sx}",
            (sx * 0.13, -0.03, 1.22), (sx * 0.17, 0.04, 1.22),
            (sx * 0.27,  0.09, 1.51), (sx * 0.40, -0.80, 0.35), 0.022, mats, 4, 0.012,
        )

    # =========================================================================
    # 3. ARCHMAGE HEAD, BLAZING EYES, FLOWING SAGE BEARD & TALL RUNIC MITRE!
    # =========================================================================
    # Sculpted aristocratic angular archmage head (Z = 1.22..1.44)
    head_v = [
        ( 0.00,  0.04, 1.44),  # 0 top-back
        ( 0.100,  0.00, 1.39), # 1 temple-L
        (-0.100,  0.00, 1.39), # 2 temple-R
        ( 0.00, -0.125, 1.41), # 3 forehead
        ( 0.088, -0.105, 1.37),# 4 brow-L
        (-0.088, -0.105, 1.37),# 5 brow-R
        ( 0.094, -0.102, 1.30),# 6 cheek-L
        (-0.094, -0.102, 1.30),# 7 cheek-R
        ( 0.00, -0.142, 1.32), # 8 nose bridge
        ( 0.056, -0.115, 1.24),# 9 jaw-L
        (-0.056, -0.115, 1.24),# 10 jaw-R
        ( 0.00, -0.130, 1.23), # 11 chin
        ( 0.062,  0.03, 1.25), # 12 back-jaw-L
        (-0.062,  0.03, 1.25), # 13 back-jaw-R
    ]
    head_f = [
        (0, 1, 4, 3), (0, 3, 5, 2), (1, 6, 4), (2, 5, 7),
        (3, 4, 8), (3, 8, 5), (4, 6, 9, 8), (5, 8, 10, 7),
        (8, 9, 11), (8, 11, 10), (6, 12, 9), (7, 10, 13),
        (1, 12, 6), (2, 7, 13), (9, 12, 13, 10), (9, 10, 11),
        (0, 2, 13, 12, 1),
    ]
    add_hull("archmage_head", head_v, head_f, mats, 6)

    # Fierce Blazing Violet-Lavender Arcane Eyes + Furrowed Gold/Shadow Brow!
    for sx in (-1, 1):
        add_plate_shard(
            f"eye_glow_{sx}",
            (sx * 0.018, -0.138, 1.345), (sx * 0.074, -0.118, 1.364),
            (sx * 0.052, -0.128, 1.334), (sx * 0.25, -0.96, 0.0), 0.015, mats, 9, 0.008,
        )
        # Sculpted angular mustache wings sweeping down into the long beard!
        add_plate_shard(
            f"stache_{sx}",
            (sx * 0.010, -0.142, 1.285), (sx * 0.075, -0.118, 1.275),
            (sx * 0.115, -0.128, 1.195), (sx * 0.3, -0.95, 0.0), 0.024, mats, 7, 0.014,
        )

    # Majestic Sculpted Faceted Silver-White Archmage Sage Beard cascading down the chest!
    add_plate_shard("beard_main", (-0.072, -0.135, 1.275), (0.072, -0.135, 1.275), (0.0, -0.195, 0.92), (0, -1, 0.12), 0.052, mats, 7, 0.032)
    add_diamond_gem("beard_clasp", (0.0, -0.192, 1.07), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.034, 0.022, 0.036, mats, 4)

    # COMMANDING HIGH FACETED RUNIC MITRE CROWN ("Mitra do Guardião Rúnico")!
    mitre_rings = [
        ellipse_ring((0, -0.01, 1.39), 0.118, 0.130, n=8, front_peak=1.18, diamond=True),  # gilded crown circlet
        ellipse_ring((0, -0.01, 1.45), 0.125, 0.140, n=8, front_peak=1.20, diamond=True),  # flared golden brow band
        ellipse_ring((0,  0.00, 1.62), 0.138, 0.152, n=8, front_peak=1.22, diamond=True),  # tall flaring arcane mitre body
        ellipse_ring((0,  0.01, 1.78), 0.088, 0.112, n=8, front_peak=1.18, diamond=True),  # upper tapered steeple
        ellipse_ring((0,  0.02, 1.90), 0.024, 0.042, n=8),                                 # sharp ceremonial apex!
    ]
    add_loft("runic_mitre", mitre_rings, mats, mat_per_ring=[3, 0, 0, 4])

    # Ornate Gilded Crown Side-Wings & Glowing "Eye of Wisdom" Violet Crystal on Brow!
    add_diamond_gem("eye_of_wisdom", (0.0, -0.178, 1.56), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.046, 0.036, 0.088, mats, 9)
    add_plate_shard("mitre_gold_spine", (-0.026, -0.165, 1.44), (0.026, -0.165, 1.44), (0.0, -0.085, 1.93), (0, -1, 0.35), 0.022, mats, 4, 0.016)
    for sx in (-1, 1):
        add_plate_shard(
            f"mitre_wing_{sx}",
            (sx * 0.11, -0.02, 1.45), (sx * 0.11, 0.06, 1.54),
            (sx * 0.25,  0.04, 1.78), (sx * 0.25, -0.92, 0.20), 0.028, mats, 4, 0.014,
        )

    # MAJESTIC GEOMETRIC FACETED RUNIC HALO RING hovering behind Head & Mitre (+Y = 0.22)!
    halo_ctr = Vector((0.0, 0.22, 1.46))
    add_faceted_ring("arcane_halo_ring", halo_ctr, major_r=0.38, minor_r=0.024, segs=12, rot=(math.pi * 0.5, 0, 0), mats=mats, mi=3)
    add_faceted_ring("arcane_halo_glow", halo_ctr + Vector((0, -0.01, 0)), major_r=0.32, minor_r=0.016, segs=12, rot=(math.pi * 0.5, 0, 0), mats=mats, mi=8)
    # 8 Radiant Golden Halo Spikes & Glowing Violet Rune Nodes around the Halo!
    for k in range(8):
        ang = (2.0 * math.pi * k) / 8.0
        hx, hz = math.cos(ang), math.sin(ang)
        p_in = halo_ctr + Vector((hx * 0.37, 0.0, hz * 0.37))
        p_out = halo_ctr + Vector((hx * (0.50 if k % 2 == 0 else 0.45), 0.0, hz * (0.50 if k % 2 == 0 else 0.45)))
        t_v = Vector((-hz, 0.0, hx))
        add_plate_shard(f"halo_sp_{k}", p_in - t_v * 0.028, p_in + t_v * 0.028, p_out, (0, -1, 0), 0.020, mats, 4 if k % 2 == 0 else 9, 0.010)

    # =========================================================================
    # 4. LAYERED GILDED PAULDRONS, DRAPED MAGE SLEEVES & HANDS
    # =========================================================================
    for sx in (-1, 1):
        p_rings = [
            ellipse_ring((sx * 0.24, 0.00, 1.08), 0.105, 0.118, n=6, rot_y=sx * -0.22),
            ellipse_ring((sx * 0.29, 0.00, 1.18), 0.135, 0.138, n=6, rot_y=sx * -0.30),
            ellipse_ring((sx * 0.33, 0.01, 1.26), 0.095, 0.105, n=6, rot_y=sx * -0.38),
        ]
        add_loft(f"pauldron_{sx}", p_rings, mats, mat_per_ring=[0, 3])
        add_plate_shard(
            f"pauldron_wing_{sx}",
            (sx * 0.23, -0.11, 1.18), (sx * 0.23, 0.11, 1.18),
            (sx * 0.48,  0.02, 1.25), (sx * 0.25, -0.10, 0.96), 0.050, mats, 3, 0.032,
        )
        add_diamond_gem(f"pauldron_gem_{sx}", (sx * 0.26, -0.125, 1.18), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.024, 0.044, mats, 9)

    # Right Arm (-X): Holding the Grand Gilded Crystalline Rune Staff!
    r_hand = Vector((-0.44, -0.22, 0.88))
    add_limb_tube(
        "arm_R",
        [(-0.25, 0.00, 1.15), (-0.33, -0.04, 1.03), (-0.38, -0.10, 0.94), r_hand],
        [(0.086, 0.086), (0.078, 0.082), (0.082, 0.088), (0.052, 0.052)],
        mats, n=6, mat_per_seg=[0, 0, 3],
    )
    add_plate_shard("sleeve_R", (-0.31, -0.06, 1.00), (-0.42, -0.18, 0.91), (-0.44, -0.08, 0.56), (-0.85, -0.35, 0.2), 0.034, mats, 0, 0.022)
    add_diamond_gem("hand_R", r_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.048, 0.050, 0.046, mats, 6)

    # Left Arm (+X): Raised gracefully projecting the Floating Open Runic Grimoire!
    l_hand = Vector((0.44, -0.26, 0.96))
    add_limb_tube(
        "arm_L",
        [(0.25, 0.00, 1.15), (0.33, -0.04, 1.04), (0.39, -0.13, 0.97), l_hand],
        [(0.086, 0.086), (0.078, 0.082), (0.082, 0.088), (0.050, 0.050)],
        mats, n=6, mat_per_seg=[0, 0, 3],
    )
    add_plate_shard("sleeve_L", (0.31, -0.06, 1.00), (0.42, -0.20, 0.96), (0.44, -0.10, 0.60), (0.85, -0.35, 0.2), 0.034, mats, 0, 0.022)
    add_diamond_gem("hand_L", l_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.046, 0.048, 0.044, mats, 6)

    # =========================================================================
    # 5. GRAND GILDED CRYSTALLINE RUNE STAFF (Right Hand -X)
    # =========================================================================
    st_dir = Vector((-0.14, -0.10, 0.985)).normalized()
    st_side = Vector((1.0, 0.0, 0.0)).cross(st_dir).normalized()
    st_fwd = st_dir.cross(st_side).normalized()

    st_bot = r_hand - st_dir * 0.72
    st_top = r_hand + st_dir * 0.74
    add_limb_tube(
        "rune_staff_pole",
        [st_bot, r_hand, st_top],
        [(0.024, 0.024), (0.032, 0.032), (0.042, 0.042)],
        mats, n=6, mat_per_seg=[3, 4],
    )
    add_diamond_gem("staff_pommel", st_bot, st_fwd, st_side, st_dir, 0.042, 0.042, 0.072, mats, 4)

    # Ornate Golden Crescent Cradle clasping a Levitating Blazing Violet Arcane Crystal!
    cr_c = st_top + st_dir * 0.04
    for sgn in (-1, 1):
        add_plate_shard(
            f"staff_prong_{sgn}",
            cr_c + st_fwd * (sgn * 0.02) - st_dir * 0.02,
            cr_c + st_fwd * (sgn * 0.05) + st_dir * 0.06,
            cr_c + st_fwd * (sgn * 0.16) + st_dir * 0.28,
            st_side, 0.032, mats, 4, 0.018,
        )
    # Levitating faceted blazing violet crystal floating inside the golden prongs!
    add_diamond_gem("staff_crystal_core", cr_c + st_dir * 0.22, st_fwd, st_side, st_dir, 0.078, 0.078, 0.185, mats, 9)
    add_faceted_ring("staff_halo", cr_c + st_dir * 0.22, major_r=0.145, minor_r=0.014, segs=8, rot=(math.pi * 0.45, 0.15, 0), mats=mats, mi=8)

    # =========================================================================
    # 6. LEVITATING OPEN "GRIMÓRIO RÚNICO DO ARQUIMAGO" (Left Hand +X)!
    # =========================================================================
    book_c = l_hand + Vector((0.08, -0.10, 0.16))
    book_tilt = Euler((0.42, -0.18, 0.35), "XYZ").to_matrix()
    # Book spine + left & right gilded leather covers angled open like wings!
    add_beveled_block("grimoire_spine", book_c, 0.05, 0.24, 0.035, rot=(0.42, -0.18, 0.35), bevel=0.008, mats=mats, mi=4)
    for sx in (-1, 1):
        # Angled open outer dark-violet cover + glowing luminous runic inner page!
        p_off = book_tilt @ Vector((sx * 0.095, 0.0, 0.035))
        c_rot = (book_tilt @ Euler((0.0, sx * -0.45, 0.0), "XYZ").to_matrix()).to_euler("XYZ")
        add_beveled_block(f"grimoire_cover_{sx}", book_c + p_off, 0.17, 0.24, 0.024, rot=c_rot, bevel=0.006, mats=mats, mi=3)
        page_off = book_tilt @ Vector((sx * 0.090, 0.0, 0.052))
        add_beveled_block(f"grimoire_page_{sx}", book_c + page_off, 0.145, 0.20, 0.016, rot=c_rot, bevel=0.004, mats=mats, mi=7)
    # Floating blazing violet arcane rune diamond hovering directly above the open grimoire!
    add_diamond_gem("grimoire_glyph_main", book_c + Vector((0.01, -0.02, 0.16)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.048, 0.048, 0.082, mats, 9)
    add_diamond_gem("grimoire_glyph_sub",  book_c + Vector((0.07, -0.04, 0.25)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.024, 0.024, 0.042, mats, 8)

    # =========================================================================
    # 7. 4 ORBITING FLOATING CARVED ANCIENT RUNIC MONOLITHS!
    # =========================================================================
    monolith_specs = [
        # (x, y, z, tilt_euler, scale) — framing all 4 diagonals without blocking face!
        (-0.58,  0.14, 0.56, ( 0.10, -0.16,  0.30), 1.08),
        ( 0.58,  0.16, 0.68, (-0.12,  0.18, -0.35), 1.12),
        (-0.46,  0.38, 1.38, ( 0.16, -0.14,  0.60), 0.96),
        ( 0.48,  0.36, 1.44, (-0.14,  0.15, -0.55), 0.98),
    ]
    for mi, (mx, my, mz, mtilt, msc) in enumerate(monolith_specs):
        add_runic_monolith(f"monolith_{mi}", (mx, my, mz), mtilt, msc, mats)

    # =========================================================================
    # 8. SWEEPING CEREMONIAL ARCHMAGE BACK CAPE (Royal Indigo Outer + Violet Inner!)
    # =========================================================================
    bm_c = bmesh.new()
    rows_spec = [
        (1.20, 0.14, -0.23, 0.23, 0.016),
        (0.95, 0.22, -0.32, 0.34, 0.034),
        (0.66, 0.29, -0.40, 0.44, 0.046),
        (0.38, 0.35, -0.44, 0.50, 0.052),
        (0.18, 0.40, -0.42, 0.48, 0.048),
    ]
    hem_dz = [0.06, 0.02, -0.04, -0.07, -0.04, 0.02, 0.06]
    n_cols = 7
    front_grid, back_grid = [], []
    thick_c = 0.024
    for r_idx, (rz, ry, xmin, xmax, wamp) in enumerate(rows_spec):
        fg_row, bg_row = [], []
        for c_idx in range(n_cols):
            u = c_idx / float(n_cols - 1)
            x = xmin + (xmax - xmin) * u
            fold = math.sin(u * math.pi * 2.2 + r_idx * 0.38 + 0.25) * wamp
            bow = 0.06 * (1.0 - (2.0 * u - 1.0) ** 2)
            y = ry + fold + bow
            z = rz + (hem_dz[c_idx] if r_idx == len(rows_spec) - 1 else 0.0)
            fg_row.append(bm_c.verts.new(Vector((x, y - thick_c * 0.5, z))))
            bg_row.append(bm_c.verts.new(Vector((x, y + thick_c * 0.5, z))))
        front_grid.append(fg_row)
        back_grid.append(bg_row)

    for r in range(len(rows_spec) - 1):
        for c in range(n_cols - 1):
            fi = bm_c.faces.new((front_grid[r][c], front_grid[r + 1][c], front_grid[r + 1][c + 1], front_grid[r][c + 1]))
            fi.material_index = 3 if r == len(rows_spec) - 2 else 2
            fo = bm_c.faces.new((back_grid[r][c], back_grid[r][c + 1], back_grid[r + 1][c + 1], back_grid[r + 1][c]))
            fo.material_index = 3 if (r == len(rows_spec) - 2) else (0 if (r + c) % 2 == 0 else 1)

    for r in range(len(rows_spec) - 1):
        bm_c.faces.new((front_grid[r][0], back_grid[r][0], back_grid[r + 1][0], front_grid[r + 1][0])).material_index = 3
        bm_c.faces.new((front_grid[r][-1], front_grid[r + 1][-1], back_grid[r + 1][-1], back_grid[r][-1])).material_index = 3
    for c in range(n_cols - 1):
        bm_c.faces.new((front_grid[-1][c], back_grid[-1][c], back_grid[-1][c + 1], front_grid[-1][c + 1])).material_index = 4
    link_flat("archmage_cape", bm_c, mats)

    # =========================================================================
    # 9. JOIN INTO SINGLE CLEAN MESH, NORMALIZE & EXPORT COMPACT .GLB
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    hero.name = "rune_master_boss"

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in hero.bound_box:
        w = hero.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.62 / h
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
    print(f"[RUNE MASTER GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    # =========================================================================
    # 10. RENDER MULTI-ANGLE EEVEE PREVIEWS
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
        bg.inputs["Color"].default_value = (0.015, 0.012, 0.028, 1.0)
        bg.inputs["Strength"].default_value = 0.78

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.46, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.4, 2.8), 185, (0.96, 0.93, 1.0), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.4, 1.8, 2.6), 150, (0.68, 0.42, 1.0), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 75, (0.86, 0.80, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 44
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_runemaster_v2_front34.png", Vector((0.80, -3.20, 1.40)), Vector((0.0, 0.0, 0.80))),
        ("preview_runemaster_v2_left34.png",  Vector((-1.95, -2.55, 1.38)), Vector((0.0, 0.0, 0.80))),
        ("preview_runemaster_v2_back.png",    Vector((0.80,  3.15, 1.45)), Vector((0.0, 0.0, 0.80))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW RUNE MASTER] Rendered {out_png}")


if __name__ == "__main__":
    build_rune_master()
