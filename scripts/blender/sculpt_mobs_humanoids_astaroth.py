"""
Astaroth-Grade Heavy Faceted Low-Poly Humanoid Monster Sculptor (Blender 5.3).
Rebuilds ALL 32 normal humanoid monsters with Astaroth's exact heroic, chunky,
broad-shouldered, wide-stance dark-fantasy proportions:
  - Wide A-stance muscular armored legs, 3D knee-guards, ankle cuffs & broad planted sabatons
  - V-tapered sculpted cuirass + 3D pectoral armor plates + high gorget + heavy belt + 3-layer hip tassets + loin banner
  - Massive 3D sculpted layered pauldrons (dome + wing blade + crest + flange)
  - Muscular segmented armored arms + solid gauntlets/fists (zero floating weapons!)
  - Low-tucked menacing helms/heads nestled into the gorget (zero giraffe necks!)
  - Chunky beveled weapons (greatswords, battleaxes, forge hammers, war-scythes, tower shields, battle staves)
  - Body-height normalization (weapons/horns/wings never crush body thickness!)

Covers all 32 humanoid normal monsters:
  13 Champions & Glitch Champions:
    fallen_knight, dark_valkyrie, astral_stalker, black_sun_templar, eclipse_herald,
    doom_inquisitor, fallen_seraph, twilight_reaper, celestial_slayer, chaos_praetorian,
    cataclysm_avatar, glitch_binary_assassin, glitch_error_weaver
  6 Raiders & Warriors:
    goblin, orc, kobold_gunner, berserker_warrior, steppe_hunter, cursed_blacksmith
  10 Cultists, Witches & Dark Casters:
    dark_mage, thorn_witch, pyromancer, storm_shaman, glyph_weaver,
    void_cultist, cronos_cultist, time_weaver, fate_scribe, abyssal_siren
  3 Spectral / Glitch Humanoids:
    ash_specter, living_nightmare, glitch_pixel_wraith
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))
PREVIEW_PNG = r"C:\Users\Aluno\.gemini\antigravity\brain\c47fdee1-9578-461d-a4e0-50e7d15fdf4d\scratch\preview_humanoid_mobs_astaroth.png"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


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
        w = 1.0 + wave_amp * math.sin(ang * wave_freq) if wave_amp > 0.0 else 1.0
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
        r = radii_xy[i]
        rx, ry = r if isinstance(r, (tuple, list)) else (r, r)
        rings.append([p + side * (math.cos(2 * math.pi * k / n) * rx) + fwd * (math.sin(2 * math.pi * k / n) * ry) for k in range(n)])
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


def add_curved_horn(name, pts, widths, thicknesses, up_hint, mats, base_mi=2, glow_mi=5):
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


def add_halo_ring(name, center, radius, thickness, segs=12, rot=(math.pi * 0.5, 0, 0), mats=None, mi=5, gap_every=None):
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


# =============================================================================
# SHARED ASTAROTH-GRADE ANATOMY BUILDERS
# Material slot convention (mats = 7 slots):
#   0: primary armor / main robe / skin-dark
#   1: dark shadow armor / under-suit / dark cloth
#   2: highlight metal / trim / bone / gold
#   3: cape outer / cloth / secondary
#   4: cape inner / skin / accent
#   5: glow base
#   6: glow bright (eyes, runes, weapon core)
# =============================================================================

def add_astaroth_torso(mats, bulk=1.0, mi_chest=0, mi_dark=1, mi_hi=2, mi_gem=6, with_tassets=True, with_gorget=True):
    b = bulk
    torso_rings = [
        ellipse_ring((0, 0.00, 0.72), 0.160 * b, 0.125 * b, n=8, diamond=True),
        ellipse_ring((0, -0.01, 0.85), 0.145 * b, 0.118 * b, n=8, front_peak=1.18, diamond=True),
        ellipse_ring((0, -0.02, 1.00), 0.215 * b, 0.155 * b, n=8, front_peak=1.22, diamond=True),
        ellipse_ring((0, -0.03, 1.18), 0.280 * b, 0.180 * b, n=8, front_peak=1.24, diamond=True),
        ellipse_ring((0, -0.01, 1.30), 0.235 * b, 0.155 * b, n=8, front_peak=1.12, diamond=True),
        ellipse_ring((0,  0.00, 1.36), 0.125 * b, 0.112 * b, n=8),
    ]
    add_loft("torso", torso_rings, mats, mat_per_ring=[mi_dark, mi_chest, mi_hi, mi_chest, mi_dark])

    # Chunky 3D Sculpted Pectoral Armor Plates!
    for sx in (-1, 1):
        pec_v = [
            (sx * 0.02 * b, -0.175 * b, 1.24), (sx * 0.25 * b, -0.095 * b, 1.25),
            (sx * 0.22 * b, -0.115 * b, 1.05), (sx * 0.02 * b, -0.195 * b, 1.00),
            (sx * 0.145 * b, -0.22 * b, 1.15),
            (sx * 0.02 * b, -0.10 * b, 1.24), (sx * 0.25 * b, -0.02 * b, 1.25),
            (sx * 0.22 * b, -0.03 * b, 1.05), (sx * 0.02 * b, -0.10 * b, 1.00),
        ]
        pec_f = [
            (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4),
            (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 5, 0),
        ]
        if sx < 0:
            pec_f = [tuple(reversed(f)) for f in pec_f]
        add_hull(f"pec_{sx}", pec_v, pec_f, mats, mi_chest)

    if with_gorget:
        add_loft("gorget_base", [
            ellipse_ring((0, 0.01, 1.25), 0.188 * b, 0.160 * b, n=8),
            ellipse_ring((0, 0.02, 1.38), 0.172 * b, 0.150 * b, n=8),
        ], mats, mat_per_ring=[mi_dark], cap_end=False)
        for sx in (-1, 1):
            add_plate_shard(
                f"gorget_w_{sx}",
                (sx * 0.08 * b, -0.04, 1.28), (sx * 0.19 * b, 0.10, 1.28),
                (sx * 0.20 * b, 0.07, 1.44), (sx * 0.55, -0.55, 0.3), 0.046, mats, mi_chest, 0.02,
            )

    # Chest Core Diamond
    add_diamond_gem("chest_gem", (0.0, -0.232 * b, 1.135), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.050, 0.036, 0.090, mats, mi_gem)

    # Heavy Faceted Belt + Buckle
    add_loft("belt", [
        ellipse_ring((0, -0.01, 0.79), 0.174 * b, 0.138 * b, n=8, front_peak=1.15),
        ellipse_ring((0, -0.015, 0.88), 0.170 * b, 0.136 * b, n=8, front_peak=1.15),
    ], mats, mat_per_ring=[mi_hi])
    add_diamond_gem("belt_gem", (0.0, -0.165 * b, 0.835), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.054, 0.038, 0.074, mats, mi_gem)

    if with_tassets:
        add_plate_shard("loin_banner", (-0.085 * b, -0.140 * b, 0.81), (0.085 * b, -0.140 * b, 0.81), (0.0, -0.165 * b, 0.36), (0, -1, 0.1), 0.034, mats, 3, 0.022)
        for sx in (-1, 1):
            add_plate_shard(
                f"tasset_u_{sx}",
                (sx * 0.07 * b, -0.135 * b, 0.82), (sx * 0.22 * b, 0.00, 0.80),
                (sx * 0.27 * b, -0.13 * b, 0.55), (sx * 0.65, -0.75, 0.1), 0.038, mats, mi_chest, 0.026,
            )
            add_plate_shard(
                f"tasset_l_{sx}",
                (sx * 0.14 * b, -0.08 * b, 0.72), (sx * 0.24 * b, 0.09, 0.72),
                (sx * 0.35 * b, -0.04, 0.44), (sx * 0.85, -0.40, 0.1), 0.036, mats, mi_hi, 0.024,
            )


def add_astaroth_pauldrons(mats, bulk=1.0, style="winged", mi_dome=0, mi_hi=2, mi_dark=1):
    b = bulk
    for sx in (-1, 1):
        # Solid 3D armored shoulder dome wrapping over the deltoid
        add_loft(f"pauld_dome_{sx}", [
            ellipse_ring((sx * 0.26 * b, 0.00, 1.12), 0.130 * b, 0.140 * b, n=6, rot_y=sx * -0.25),
            ellipse_ring((sx * 0.32 * b, 0.00, 1.24), 0.162 * b, 0.158 * b, n=6, rot_y=sx * -0.35),
            ellipse_ring((sx * 0.36 * b, 0.01, 1.33), 0.115 * b, 0.122 * b, n=6, rot_y=sx * -0.45),
        ], mats, mat_per_ring=[mi_dark, mi_dome])

        if style in ("winged", "spiked"):
            add_plate_shard(
                f"pauld_wing_{sx}",
                (sx * 0.25 * b, -0.14, 1.23), (sx * 0.25 * b, 0.14, 1.23),
                (sx * 0.54 * b, 0.02, 1.30), (sx * 0.30, -0.10, 0.95), 0.075, mats, mi_dome, 0.052,
            )
            add_plate_shard(
                f"pauld_crest_{sx}",
                (sx * 0.21 * b, -0.11, 1.27), (sx * 0.29 * b, 0.11, 1.27),
                (sx * 0.36 * b, 0.01, 1.49), (sx * 0.45, -0.25, 0.85), 0.068, mats, mi_hi, 0.040,
            )
        elif style == "mantle":
            # Heavy Battle-Mage layered shoulder mantle
            add_plate_shard(
                f"pauld_mantle_{sx}",
                (sx * 0.24 * b, -0.15, 1.24), (sx * 0.24 * b, 0.15, 1.24),
                (sx * 0.50 * b, 0.02, 1.12), (sx * 0.55, -0.10, 0.80), 0.070, mats, mi_hi, 0.044,
            )
            add_plate_shard(
                f"pauld_collar_{sx}",
                (sx * 0.20 * b, -0.12, 1.28), (sx * 0.28 * b, 0.12, 1.28),
                (sx * 0.34 * b, 0.04, 1.44), (sx * 0.40, -0.20, 0.85), 0.055, mats, mi_dome, 0.032,
            )
        elif style == "brute":
            # Heavy barbarian/orc curved shoulder slab + iron spike
            add_plate_shard(
                f"pauld_slab_{sx}",
                (sx * 0.25 * b, -0.15, 1.24), (sx * 0.25 * b, 0.15, 1.24),
                (sx * 0.52 * b, 0.00, 1.18), (sx * 0.45, -0.10, 0.88), 0.082, mats, mi_hi, 0.055,
            )
            add_diamond_gem(f"pauld_spk_{sx}", (sx * 0.40 * b, 0.0, 1.38), (1, 0, 0), (0, -1, 0), (sx * 0.5, 0, 1), 0.045, 0.045, 0.13, mats, mi_hi)

        # Lower shoulder flange hugging upper arm
        add_plate_shard(
            f"pauld_flange_{sx}",
            (sx * 0.28 * b, -0.13, 1.15), (sx * 0.28 * b, 0.13, 1.15),
            (sx * 0.46 * b, 0.00, 1.03), (sx * 0.88, -0.15, 0.42), 0.056, mats, mi_dark, 0.032,
        )


def add_astaroth_legs(mats, bulk=1.0, mi_leg=0, mi_hi=2, mi_dark=1):
    b = bulk
    leg_specs = [
        ("R", -1, [
            (-0.13 * b, -0.01, 0.74), (-0.19 * b, -0.04, 0.58), (-0.23 * b, -0.06, 0.46),
            (-0.27 * b, -0.02, 0.28), (-0.30 * b,  0.00, 0.14), (-0.32 * b, -0.03, 0.04),
        ]),
        ("L",  1, [
            ( 0.13 * b,  0.01, 0.74), ( 0.19 * b, -0.01, 0.58), ( 0.23 * b, -0.03, 0.46),
            ( 0.28 * b,  0.01, 0.28), ( 0.31 * b,  0.03, 0.14), ( 0.33 * b,  0.01, 0.04),
        ]),
    ]
    for tag, sx, jts in leg_specs:
        add_limb_tube(
            f"leg_{tag}", jts,
            [
                (0.132 * b, 0.126 * b), (0.122 * b, 0.122 * b), (0.096 * b, 0.102 * b),
                (0.110 * b, 0.112 * b), (0.088 * b, 0.092 * b), (0.084 * b, 0.094 * b),
            ],
            mats, n=6, mat_per_seg=[mi_leg, mi_hi, mi_dark, mi_leg, mi_dark],
        )
        kn = Vector(jts[2])
        add_plate_shard(
            f"knee_{tag}",
            kn + Vector((sx * -0.090 * b, -0.090, 0.078)), kn + Vector((sx * 0.090 * b, -0.080, 0.078)),
            kn + Vector((sx * 0.015, -0.160, -0.10)), (sx * 0.25, -0.95, 0.18), 0.058, mats, mi_hi, 0.038,
        )
        # Broad Armored Sabaton Boot firmly planted on Z = 0
        ft = Vector(jts[5])
        fwd_boot = Vector((sx * 0.28, -0.96, 0.0)).normalized()
        side_boot = Vector((0, 0, 1)).cross(fwd_boot).normalized()
        boot_rings = [
            [ft + side_boot * (-0.080 * b) - fwd_boot * 0.085 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.080 * b) - fwd_boot * 0.085 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.072 * b) - fwd_boot * 0.055 + Vector((0, 0,  0.080)),
             ft + side_boot * (-0.072 * b) - fwd_boot * 0.055 + Vector((0, 0,  0.080))],
            [ft + side_boot * (-0.094 * b) + fwd_boot * 0.090 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.094 * b) + fwd_boot * 0.090 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.068 * b) + fwd_boot * 0.078 + Vector((0, 0,  0.072)),
             ft + side_boot * (-0.068 * b) + fwd_boot * 0.078 + Vector((0, 0,  0.072))],
            [ft + side_boot * (-0.032 * b) + fwd_boot * 0.22 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.032 * b) + fwd_boot * 0.22 + Vector((0, 0, -0.04)),
             ft + side_boot * ( 0.022 * b) + fwd_boot * 0.19 + Vector((0, 0,  0.022)),
             ft + side_boot * (-0.022 * b) + fwd_boot * 0.19 + Vector((0, 0,  0.022))],
        ]
        add_loft(f"boot_{tag}", boot_rings, mats, mat_per_ring=[mi_leg, mi_hi])


def add_astaroth_robe_skirt(mats, bulk=1.0, mi_robe=0, mi_dark=1, mi_trim=2, mi_in=4):
    """Heavy, wide A-stance armored battle-mage robe skirt (as wide and grounded as Astaroth's legs!)."""
    b = bulk
    add_loft("robe_skirt", [
        ellipse_ring((0, 0.02, 0.00), 0.42 * b, 0.34 * b, n=10, wave_amp=0.07, wave_freq=5),
        ellipse_ring((0, 0.01, 0.22), 0.36 * b, 0.29 * b, n=10, wave_amp=0.05, wave_freq=5),
        ellipse_ring((0, 0.00, 0.50), 0.28 * b, 0.22 * b, n=10),
        ellipse_ring((0, -0.01, 0.78), 0.19 * b, 0.15 * b, n=10),
    ], mats, mat_per_ring=[mi_trim, mi_robe, mi_dark])
    # Heavy Armored Front Tabard/Stole + Side Hip Plates
    add_plate_shard("stole_front", (-0.11 * b, -0.16 * b, 0.80), (0.11 * b, -0.16 * b, 0.80), (0.0, -0.34 * b, 0.08), (0, -1, 0.18), 0.040, mats, mi_trim, 0.024)
    for sx in (-1, 1):
        add_plate_shard(
            f"robe_tasset_{sx}",
            (sx * 0.12 * b, -0.14 * b, 0.78), (sx * 0.24 * b, 0.06, 0.76),
            (sx * 0.36 * b, -0.08, 0.38), (sx * 0.80, -0.45, 0.12), 0.038, mats, mi_in, 0.025,
        )


def add_astaroth_arms(mats, bulk=1.0, mi_arm=0, mi_dark=1, mi_hi=2, clawed_left=False):
    b = bulk
    r_hand = Vector((-0.44 * b, -0.16, 0.77))
    l_hand = Vector(( 0.45 * b, -0.14, 0.78))
    add_limb_tube(
        "arm_R",
        [(-0.27 * b, -0.01, 1.18), (-0.34 * b, -0.03, 1.05), (-0.38 * b, -0.05, 0.95), (-0.42 * b, -0.11, 0.84), r_hand],
        [(0.096 * b, 0.094 * b), (0.088 * b, 0.088 * b), (0.078 * b, 0.078 * b), (0.092 * b, 0.092 * b), (0.072 * b, 0.072 * b)],
        mats, n=6, mat_per_seg=[mi_dark, mi_arm, mi_hi, mi_arm],
    )
    add_diamond_gem("fist_R", r_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.070 * b, 0.072 * b, 0.068 * b, mats, mi_arm)

    add_limb_tube(
        "arm_L",
        [(0.27 * b, 0.00, 1.18), (0.35 * b, 0.00, 1.05), (0.39 * b, -0.02, 0.95), (0.43 * b, -0.08, 0.85), l_hand],
        [(0.096 * b, 0.094 * b), (0.088 * b, 0.088 * b), (0.078 * b, 0.078 * b), (0.092 * b, 0.092 * b), (0.070 * b, 0.070 * b)],
        mats, n=6, mat_per_seg=[mi_dark, mi_arm, mi_hi, mi_arm],
    )
    add_diamond_gem("fist_L", l_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.068 * b, 0.070 * b, 0.066 * b, mats, mi_arm)
    if clawed_left:
        for fi, foff in enumerate((-0.030, 0.0, 0.030)):
            add_plate_shard(
                f"lclaw_{fi}",
                l_hand + Vector((0.025, foff - 0.014, -0.050)),
                l_hand + Vector((0.025, foff + 0.014, -0.050)),
                l_hand + Vector((-0.035, foff - 0.010, -0.145)),
                (1, 0, 0), 0.022, mats, mi_hi, 0.014,
            )
    return r_hand, l_hand


def add_astaroth_cape(mats, width_mult=1.0, mi_out=3, mi_in=4):
    """Sweeping thick 3D billowing cape behind (+Y) with dark outer and vivid inner lining."""
    w = width_mult
    rows = [
        (1.28, 0.14, 0.24 * w),
        (1.02, 0.24, 0.36 * w),
        (0.68, 0.32, 0.46 * w),
        (0.32, 0.38, 0.54 * w),
        (0.06, 0.44, 0.60 * w),
    ]
    bm = bmesh.new()
    cols = 5
    grid_out = []
    grid_in = []
    for ri, (z, y, hw) in enumerate(rows):
        ro, ri_v = [], []
        for ci in range(cols):
            u = (ci / (cols - 1)) * 2.0 - 1.0
            x = u * hw
            wave = math.sin(u * math.pi * 1.5) * 0.04 * (ri / 4.0)
            drop = -0.04 * (abs(u) ** 1.5) if ri == len(rows) - 1 else 0.0
            ro.append(bm.verts.new(Vector((x, y + wave + 0.022, z + drop))))
            ri_v.append(bm.verts.new(Vector((x, y + wave - 0.016, z + drop))))
        grid_out.append(ro)
        grid_in.append(ri_v)
    for r in range(len(rows) - 1):
        for c in range(cols - 1):
            bm.faces.new((grid_out[r][c], grid_out[r][c + 1], grid_out[r + 1][c + 1], grid_out[r + 1][c])).material_index = mi_out
            bm.faces.new((grid_in[r][c + 1], grid_in[r][c], grid_in[r + 1][c], grid_in[r + 1][c + 1])).material_index = mi_in
    # Side edges
    for r in range(len(rows) - 1):
        bm.faces.new((grid_in[r][0], grid_out[r][0], grid_out[r + 1][0], grid_in[r + 1][0])).material_index = mi_out
        bm.faces.new((grid_out[r][-1], grid_in[r][-1], grid_in[r + 1][-1], grid_out[r + 1][-1])).material_index = mi_out
    for c in range(cols - 1):
        bm.faces.new((grid_out[-1][c], grid_out[-1][c + 1], grid_in[-1][c + 1], grid_in[-1][c])).material_index = mi_out
    link_flat("cape", bm, mats, mi_out)


def add_astaroth_helm(mats, bulk=1.0, headgear="knight", mi_helm=0, mi_dark=1, mi_hi=2, mi_glow=6):
    b = bulk
    if headgear in ("knight", "horned_knight", "crown_knight"):
        add_loft("helmet", [
            ellipse_ring((0, -0.015, 1.31), 0.102 * b, 0.118 * b, n=8, front_peak=1.18, diamond=True),
            ellipse_ring((0, -0.025, 1.42), 0.120 * b, 0.135 * b, n=8, front_peak=1.22, diamond=True),
            ellipse_ring((0, -0.015, 1.52), 0.114 * b, 0.126 * b, n=8, front_peak=1.14, diamond=True),
            ellipse_ring((0,  0.005, 1.60), 0.076 * b, 0.088 * b, n=8, diamond=True),
            ellipse_ring((0,  0.020, 1.66), 0.022 * b, 0.030 * b, n=8),
        ], mats, mat_per_ring=[mi_dark, mi_helm, mi_hi, mi_helm])
        add_plate_shard("helm_crest", (0, -0.125 * b, 1.50), (0, 0.095 * b, 1.55), (0, 0.01, 1.71), (1, 0, 0), 0.030, mats, mi_hi, 0.014)
        for sx in (-1, 1):
            add_plate_shard(
                f"visor_{sx}",
                (sx * 0.018 * b, -0.150 * b, 1.435), (sx * 0.078 * b, -0.118 * b, 1.466),
                (sx * 0.034 * b, -0.146 * b, 1.380), (sx * 0.25, -0.96, 0.0), 0.016, mats, mi_glow, 0.006,
            )
        if headgear == "horned_knight":
            for sx in (-1, 1):
                add_curved_horn(
                    f"h_horn_{sx}",
                    [
                        (sx * 0.09 * b, -0.02, 1.50),
                        (sx * 0.19 * b, -0.02, 1.58),
                        (sx * 0.21 * b, -0.005, 1.70),
                        (sx * 0.15 * b,  0.010, 1.80),
                    ],
                    [0.044, 0.034, 0.022], [0.030, 0.022, 0.012], (0, -1, 0), mats, base_mi=mi_hi, glow_mi=mi_glow,
                )
        elif headgear == "crown_knight":
            add_halo_ring("k_crown", (0, -0.01, 1.56), 0.135 * b, 0.022, 8, rot=(0, 0, 0), mats=mats, mi=mi_hi)
            for k in range(3):
                a = -0.65 + k * 0.65
                add_diamond_gem(f"kc_{k}", (math.sin(a) * 0.135 * b, -0.01 - math.cos(a) * 0.135 * b, 1.66), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.028, 0.022, 0.10, mats, mi_glow)

    elif headgear in ("hood", "horned_hood", "witch", "crown_hood"):
        # Shadowed inner face + glowing fierce eyes
        add_loft("face_sh", [
            ellipse_ring((0, -0.02, 1.32), 0.105 * b, 0.115 * b, n=8),
            ellipse_ring((0, -0.02, 1.48), 0.110 * b, 0.120 * b, n=8),
            ellipse_ring((0, -0.01, 1.58), 0.075 * b, 0.085 * b, n=8),
        ], mats, mat_per_ring=[mi_dark, mi_dark])
        for sx in (-1, 1):
            add_plate_shard(
                f"eye_{sx}",
                (sx * 0.020 * b, -0.135 * b, 1.44), (sx * 0.075 * b, -0.112 * b, 1.465),
                (sx * 0.042 * b, -0.132 * b, 1.40), (sx * 0.2, -0.98, 0.0), 0.016, mats, mi_glow, 0.006,
            )
        # Heavy Layered Armored Cowl / Hood
        add_loft("cowl", [
            ellipse_ring((0, 0.04, 1.30), 0.180 * b, 0.170 * b, n=8),
            ellipse_ring((0, 0.04, 1.48), 0.195 * b, 0.185 * b, n=8),
            ellipse_ring((0, 0.10, 1.64), 0.135 * b, 0.145 * b, n=8),
            ellipse_ring((0, 0.24, 1.69), 0.038 * b, 0.042 * b, n=8),
        ], mats, mat_per_ring=[mi_helm, mi_hi, mi_helm])
        if headgear == "horned_hood":
            for sx in (-1, 1):
                add_curved_horn(
                    f"c_horn_{sx}",
                    [(sx * 0.12 * b, 0.00, 1.52), (sx * 0.24 * b, -0.02, 1.62), (sx * 0.22 * b, -0.04, 1.76)],
                    [0.042, 0.030], [0.028, 0.018], (0, -1, 0), mats, base_mi=mi_hi, glow_mi=mi_glow,
                )
        elif headgear == "witch":
            add_loft("witch_hat", [
                ellipse_ring((0, 0.00, 1.56), 0.34 * b, 0.32 * b, n=10),
                ellipse_ring((0, 0.01, 1.62), 0.17 * b, 0.17 * b, n=10),
                ellipse_ring((0.06, 0.06, 1.78), 0.10 * b, 0.10 * b, n=10),
                ellipse_ring((0.15, 0.14, 1.92), 0.022, 0.022, n=10),
            ], mats, mat_per_ring=[mi_helm, mi_hi, mi_helm])
        elif headgear == "crown_hood":
            add_halo_ring("c_crown", (0, 0.00, 1.60), 0.165 * b, 0.024, 8, rot=(0, 0, 0), mats=mats, mi=mi_hi)
            for k in range(5):
                a = -1.1 + k * 0.55
                add_diamond_gem(f"cr_{k}", (math.sin(a) * 0.165 * b, -math.cos(a) * 0.165 * b, 1.70), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.028, 0.022, 0.11 if k == 2 else 0.075, mats, mi_glow if k == 2 else mi_hi)

    elif headgear in ("orc", "goblin", "kobold", "berserker", "hunter", "smith"):
        # Muscular humanoid head with strong jaw & brow ridge
        add_loft("head", [
            ellipse_ring((0, -0.02, 1.32), 0.118 * b, 0.128 * b, n=8, front_peak=1.18),
            ellipse_ring((0, -0.03, 1.44), 0.135 * b, 0.142 * b, n=8, front_peak=1.24),
            ellipse_ring((0, -0.01, 1.56), 0.118 * b, 0.128 * b, n=8),
            ellipse_ring((0,  0.01, 1.63), 0.065 * b, 0.075 * b, n=8),
        ], mats, mat_per_ring=[4, 4, 4])
        for sx in (-1, 1):
            add_plate_shard(
                f"eye_{sx}",
                (sx * 0.024 * b, -0.200 * b, 1.45), (sx * 0.088 * b, -0.168 * b, 1.475),
                (sx * 0.048 * b, -0.196 * b, 1.415), (sx * 0.2, -0.98, 0.0), 0.018, mats, mi_glow, 0.008,
            )
        if headgear == "orc":
            # Heavy iron war-helm brow + protruding tusks!
            add_loft("orc_cap", [
                ellipse_ring((0, -0.01, 1.49), 0.145 * b, 0.150 * b, n=8),
                ellipse_ring((0,  0.00, 1.63), 0.115 * b, 0.125 * b, n=8),
                ellipse_ring((0,  0.01, 1.69), 0.040 * b, 0.045 * b, n=8),
            ], mats, mat_per_ring=[mi_helm, mi_hi])
            for sx in (-1, 1):
                add_diamond_gem(f"tusk_{sx}", (sx * 0.072 * b, -0.185 * b, 1.37), (1, 0, 0), (0, -1, 0), (sx * 0.2, -0.3, 1), 0.028, 0.028, 0.085, mats, mi_hi)
                add_curved_horn(f"ohorn_{sx}", [(sx * 0.12 * b, -0.01, 1.54), (sx * 0.24 * b, -0.04, 1.64), (sx * 0.20 * b, -0.06, 1.74)], [0.038, 0.026], [0.026, 0.016], (0, -1, 0), mats, base_mi=mi_hi, glow_mi=mi_hi)
        elif headgear == "goblin":
            for sx in (-1, 1):
                add_plate_shard(f"gear_{sx}", (sx * 0.11 * b, -0.03, 1.42), (sx * 0.11 * b, 0.05, 1.49), (sx * 0.34 * b, 0.02, 1.52), (0, -1, 0.2), 0.036, mats, 4, 0.018)
            add_box_flat("g_goggles", (0.20 * b, 0.08, 0.06), (0, -0.14 * b, 1.52), mats=mats, mi=mi_hi, bevel=0.012)
        elif headgear == "kobold":
            # Armored snout + brass bombardier visor helmet
            add_box_flat("ksnout", (0.13 * b, 0.18, 0.10), (0, -0.19 * b, 1.39), mats=mats, mi=4, bevel=0.02)
            add_loft("khelm", [
                ellipse_ring((0, 0.00, 1.49), 0.145 * b, 0.155 * b, n=8),
                ellipse_ring((0, 0.01, 1.64), 0.105 * b, 0.115 * b, n=8),
            ], mats, mat_per_ring=[mi_helm])
            add_box_flat("kgog", (0.19 * b, 0.07, 0.055), (0, -0.15 * b, 1.52), mats=mats, mi=mi_glow, bevel=0.01)
        elif headgear == "berserker":
            add_loft("bhelm", [
                ellipse_ring((0, -0.01, 1.48), 0.148 * b, 0.152 * b, n=8),
                ellipse_ring((0,  0.00, 1.64), 0.112 * b, 0.120 * b, n=8),
            ], mats, mat_per_ring=[mi_hi])
            for sx in (-1, 1):
                add_curved_horn(f"bhorn_{sx}", [(sx * 0.12 * b, -0.01, 1.52), (sx * 0.26 * b, -0.03, 1.62), (sx * 0.24 * b, -0.06, 1.78)], [0.044, 0.032], [0.030, 0.018], (0, -1, 0), mats, base_mi=mi_hi, glow_mi=mi_glow)
        elif headgear == "hunter":
            # Heavy nomad fur-trimmed hood + scarf
            add_loft("h_hood", [
                ellipse_ring((0, 0.03, 1.34), 0.175 * b, 0.168 * b, n=8),
                ellipse_ring((0, 0.03, 1.52), 0.185 * b, 0.180 * b, n=8),
                ellipse_ring((0, 0.12, 1.66), 0.115 * b, 0.125 * b, n=8),
            ], mats, mat_per_ring=[mi_helm, mi_hi])
        elif headgear == "smith":
            # Heavy furnace iron welder mask + glowing forge vents
            add_loft("shelm", [
                ellipse_ring((0, -0.02, 1.32), 0.135 * b, 0.145 * b, n=8, front_peak=1.22),
                ellipse_ring((0, -0.03, 1.50), 0.148 * b, 0.158 * b, n=8, front_peak=1.24),
                ellipse_ring((0, -0.01, 1.65), 0.110 * b, 0.120 * b, n=8),
            ], mats, mat_per_ring=[mi_helm, mi_hi])
            add_box_flat("s_grill", (0.16 * b, 0.06, 0.07), (0, -0.175 * b, 1.39), mats=mats, mi=mi_glow, bevel=0.01)


def add_chunky_wings(mats, style="blade", mi_bone=2, mi_web=4, mi_blade=6):
    """Compact, dramatic Astaroth-scale wings that add silhouette without shrinking the body."""
    if style == "bat":
        for sx in (-1, 1):
            p0 = Vector((sx * 0.18, 0.16, 1.18))
            p1 = Vector((sx * 0.44, 0.30, 1.50))
            p2 = Vector((sx * 0.72, 0.38, 1.62))
            p3 = Vector((sx * 0.64, 0.40, 0.94))
            p4 = Vector((sx * 0.36, 0.30, 0.88))
            add_limb_tube(f"bw_a_{sx}", [p0, p1, p2], [0.044, 0.034, 0.016], mats, 5, [mi_bone, mi_bone])
            add_limb_tube(f"bw_s1_{sx}", [p1, p3], [0.024, 0.012], mats, 5, [mi_bone])
            add_limb_tube(f"bw_s2_{sx}", [p1, p4], [0.024, 0.012], mats, 5, [mi_bone])
            bm = bmesh.new()
            vs = [bm.verts.new(p0), bm.verts.new(p1), bm.verts.new(p2), bm.verts.new(p3), bm.verts.new(p4)]
            vs_b = [bm.verts.new(v.co + Vector((0, 0.028, 0))) for v in vs]
            for tri in ((0, 1, 4), (1, 3, 4), (1, 2, 3)):
                bm.faces.new((vs[tri[0]], vs[tri[1]], vs[tri[2]])).material_index = mi_web
                bm.faces.new((vs_b[tri[2]], vs_b[tri[1]], vs_b[tri[0]])).material_index = mi_web
            link_flat(f"bw_w_{sx}", bm, mats, mi_web)
    elif style == "blade":
        for sx in (-1, 1):
            for k, (dz, span) in enumerate([(0.44, 0.68), (0.20, 0.64), (-0.04, 0.54), (-0.26, 0.42)]):
                base = Vector((sx * 0.18, 0.18, 1.24 - k * 0.06))
                tip = base + Vector((sx * span, 0.22 + k * 0.03, dz))
                add_plate_shard(
                    f"seraph_w_{sx}_{k}",
                    base + Vector((0, 0, -0.05)), base + Vector((0, 0, 0.05)),
                    tip, (0, -1, 0.2), 0.030, mats, mi_blade if k % 2 == 0 else mi_bone, 0.016,
                )


def add_heavy_weapon(weapon, r_hand, l_hand, mats, mi_hilt=1, mi_metal=2, mi_glow=6, mi_body=0):
    if weapon == "greatsword":
        sw_dir = Vector((-0.55, -0.35, -0.76)).normalized()
        sw_up = Vector((-0.48, -0.18, 0.86)).normalized()
        sw_side = sw_dir.cross(sw_up).normalized()
        sw_up = sw_side.cross(sw_dir).normalized()
        gp0 = r_hand - sw_dir * 0.24
        gp1 = r_hand + sw_dir * 0.10
        add_limb_tube("sw_grip", [gp0, gp1], [0.032, 0.038], mats, 6, [mi_hilt])
        add_diamond_gem("sw_pom", gp0, sw_side, sw_up, sw_dir, 0.050, 0.050, 0.058, mats, mi_metal)
        for su in (-1, 1):
            add_plate_shard(f"sw_grd_{su}", gp1 - sw_dir * 0.05 + sw_up * (su * 0.02), gp1 + sw_dir * 0.06 + sw_up * (su * 0.02), gp1 - sw_dir * 0.02 + sw_up * (su * 0.22), sw_side, 0.052, mats, mi_body, 0.022)
        add_diamond_gem("sw_ggem", gp1 + sw_dir * 0.02, sw_dir, sw_side, sw_up, 0.042, 0.040, 0.046, mats, mi_glow)
        # Broad beveled greatsword blade
        bm = bmesh.new()
        rings = []
        for dist, w, th in [(0.05, 0.095, 0.034), (0.35, 0.102, 0.032), (0.72, 0.092, 0.026), (0.96, 0.008, 0.006)]:
            c = gp1 + sw_dir * dist
            rings.append([bm.verts.new(c + sw_up * w), bm.verts.new(c + sw_side * th), bm.verts.new(c - sw_up * w), bm.verts.new(c - sw_side * th)])
        for i in range(len(rings) - 1):
            ra, rb = rings[i], rings[i + 1]
            for s in range(4):
                sn = (s + 1) % 4
                bm.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi_glow if (i >= 2 or s in (0, 3)) else mi_metal
        link_flat("sw_blade", bm, mats, mi_metal)

    elif weapon == "sword_shield":
        sw_dir = Vector((-0.25, -0.62, 0.74)).normalized()
        sw_up = Vector((-0.85, 0.30, 0.40)).normalized()
        sw_side = sw_dir.cross(sw_up).normalized()
        sw_up = sw_side.cross(sw_dir).normalized()
        gp0 = r_hand - sw_dir * 0.18
        gp1 = r_hand + sw_dir * 0.08
        add_limb_tube("sw_grip", [gp0, gp1], [0.030, 0.034], mats, 6, [mi_hilt])
        for su in (-1, 1):
            add_plate_shard(f"sw_g_{su}", gp1 - sw_dir * 0.04, gp1 + sw_dir * 0.05, gp1 + sw_up * (su * 0.18), sw_side, 0.044, mats, mi_metal, 0.018)
        bm = bmesh.new()
        rings = []
        for dist, w, th in [(0.04, 0.082, 0.030), (0.42, 0.080, 0.026), (0.76, 0.008, 0.006)]:
            c = gp1 + sw_dir * dist
            rings.append([bm.verts.new(c + sw_up * w), bm.verts.new(c + sw_side * th), bm.verts.new(c - sw_up * w), bm.verts.new(c - sw_side * th)])
        for i in range(len(rings) - 1):
            ra, rb = rings[i], rings[i + 1]
            for s in range(4):
                sn = (s + 1) % 4
                bm.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi_glow if s in (0, 3) else mi_metal
        link_flat("sw_bl", bm, mats, mi_metal)
        # Heavy Faceted Kite/Tower Shield on Left Arm!
        sh_c = l_hand + Vector((0.10, -0.10, 0.04))
        add_box_flat("shield_body", (0.42, 0.11, 0.64), sh_c, rot=(0.06, 0.0, -0.42), mats=mats, mi=mi_body, bevel=0.03)
        add_diamond_gem("shield_boss", sh_c + Vector((0.05, -0.08, 0.02)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.10, 0.045, 0.16, mats, mi_glow)

    elif weapon == "dual_blades":
        for tag, hd, sx in (("R", r_hand, -1), ("L", l_hand, 1)):
            d = Vector((sx * 0.35, -0.68, 0.64)).normalized()
            up = Vector((sx * -0.5, 0.3, 0.8)).normalized()
            side = d.cross(up).normalized()
            up = side.cross(d).normalized()
            add_limb_tube(f"db_g_{tag}", [hd - d * 0.14, hd + d * 0.06], [0.028, 0.032], mats, 6, [mi_hilt])
            bm = bmesh.new()
            rings = []
            for dist, w, th in [(0.05, 0.072, 0.026), (0.40, 0.068, 0.022), (0.72, 0.006, 0.005)]:
                c = hd + d * dist
                rings.append([bm.verts.new(c + up * w), bm.verts.new(c + side * th), bm.verts.new(c - up * w), bm.verts.new(c - side * th)])
            for i in range(len(rings) - 1):
                ra, rb = rings[i], rings[i + 1]
                for s in range(4):
                    sn = (s + 1) % 4
                    bm.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi_glow if s in (0, 3) else mi_metal
            link_flat(f"db_bl_{tag}", bm, mats, mi_metal)

    elif weapon == "spear":
        d = Vector((-0.14, -0.45, 0.88)).normalized()
        add_limb_tube("sp_shaft", [r_hand - d * 0.62, r_hand + d * 0.72], [0.032, 0.036], mats, 6, [mi_metal])
        tip_b = r_hand + d * 0.72
        add_diamond_gem("sp_head", tip_b + d * 0.18, (1, 0, 0), (0, -1, 0), d, 0.085, 0.040, 0.24, mats, mi_glow)
        add_box_flat("sp_collar", (0.14, 0.10, 0.08), tip_b, rot=(0.45, 0, 0), mats=mats, mi=mi_body, bevel=0.015)

    elif weapon == "scythe":
        d = Vector((-0.12, -0.32, 0.94)).normalized()
        top = r_hand + d * 0.78
        add_limb_tube("sc_shaft", [r_hand - d * 0.68, top], [0.034, 0.038], mats, 6, [mi_hilt])
        add_diamond_gem("sc_hub", top, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.075, 0.065, 0.085, mats, mi_metal)
        add_plate_shard("sc_blade1", top + Vector((0, 0, 0.09)), top + Vector((0, 0, -0.08)), top + Vector((0.46, -0.10, -0.14)), (0, -1, 0.2), 0.042, mats, mi_glow, 0.022)
        add_plate_shard("sc_blade2", top + Vector((0.18, -0.04, 0.04)), top + Vector((0.18, -0.04, -0.08)), top + Vector((0.62, -0.14, -0.34)), (0, -1, 0.2), 0.034, mats, mi_metal, 0.016)

    elif weapon == "axe_shield":
        d = Vector((-0.16, -0.45, 0.88)).normalized()
        top = r_hand + d * 0.56
        add_limb_tube("ax_sh", [r_hand - d * 0.34, top], [0.036, 0.042], mats, 6, [mi_hilt])
        add_plate_shard("ax_bl_f", top + Vector((0, 0.04, 0.14)), top + Vector((0, 0.04, -0.14)), top + Vector((0, -0.30, 0.02)), (1, 0, 0), 0.056, mats, mi_metal, 0.025)
        add_plate_shard("ax_bl_b", top + Vector((0, -0.02, 0.09)), top + Vector((0, -0.02, -0.09)), top + Vector((0, 0.20, 0.02)), (1, 0, 0), 0.042, mats, mi_glow, 0.016)
        sh_c = l_hand + Vector((0.10, -0.08, 0.02))
        add_box_flat("osh", (0.38, 0.12, 0.52), sh_c, rot=(0.05, 0, -0.38), mats=mats, mi=mi_body, bevel=0.03)
        add_diamond_gem("osh_b", sh_c + Vector((0.04, -0.08, 0)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.08, 0.04, 0.10, mats, mi_metal)

    elif weapon == "dual_axe":
        for tag, hd, sx in (("R", r_hand, -1), ("L", l_hand, 1)):
            d = Vector((sx * 0.28, -0.52, 0.80)).normalized()
            top = hd + d * 0.48
            add_limb_tube(f"da_sh_{tag}", [hd - d * 0.26, top], [0.034, 0.038], mats, 6, [mi_hilt])
            add_plate_shard(f"da_bl_{tag}", top + Vector((0, 0.04, 0.12)), top + Vector((0, 0.04, -0.12)), top + Vector((sx * 0.08, -0.26, 0.02)), (1, 0, 0), 0.050, mats, mi_glow, 0.022)

    elif weapon == "hammer":
        d = Vector((-0.14, -0.40, 0.90)).normalized()
        top = r_hand + d * 0.62
        add_limb_tube("hm_sh", [r_hand - d * 0.36, top], [0.038, 0.044], mats, 6, [mi_hilt])
        add_box_flat("hm_hd", (0.26, 0.42, 0.26), top, rot=(0.42, 0, 0), mats=mats, mi=mi_metal, bevel=0.035)
        add_diamond_gem("hm_gl", top + Vector((0, -0.22, -0.08)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.10, 0.04, 0.10, mats, mi_glow)

    elif weapon == "dagger":
        d = Vector((-0.30, -0.78, 0.54)).normalized()
        add_limb_tube("dg_g", [r_hand - d * 0.14, r_hand + d * 0.06], [0.030, 0.034], mats, 6, [mi_hilt])
        add_plate_shard("dg_bl", r_hand + Vector((0, 0, 0.06)), r_hand + Vector((0, 0, -0.06)), r_hand + d * 0.54, (1, 0, 0), 0.042, mats, mi_glow, 0.018)

    elif weapon == "gun":
        # Heavy dwarven/kobold blunderbuss cannon!
        add_box_flat("gun_stock", (0.14, 0.48, 0.16), r_hand + Vector((0.06, -0.16, 0.04)), mats=mats, mi=mi_hilt, bevel=0.022)
        add_limb_tube("gun_bar", [r_hand + Vector((0.06, -0.36, 0.08)), r_hand + Vector((0.06, -0.70, 0.08))], [0.068, 0.095], mats, 8, [mi_metal])
        add_diamond_gem("gun_fl", r_hand + Vector((0.06, -0.72, 0.08)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.065, 0.04, 0.065, mats, mi_glow)

    elif weapon == "bow":
        add_limb_tube("hbow", [l_hand + Vector((0, 0.16, -0.48)), l_hand + Vector((0, -0.06, 0)), l_hand + Vector((0, 0.16, 0.48))], [0.026, 0.042, 0.026], mats, 6, [mi_metal, mi_metal])
        add_limb_tube("harr", [l_hand + Vector((0, 0.18, 0)), l_hand + Vector((0, -0.42, 0))], [0.016, 0.016], mats, 4, [mi_glow])
        add_diamond_gem("harr_h", l_hand + Vector((0, -0.44, 0)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.04, 0.08, 0.04, mats, mi_glow)

    elif weapon == "staff":
        # Chunky battle-staff angled slightly so it doesn't tower way above the head
        d = Vector((-0.14, -0.22, 0.96)).normalized()
        bot = r_hand - d * 0.72
        top = r_hand + d * 0.78
        add_limb_tube("st_sh", [bot, r_hand, top], [0.036, 0.040, 0.046], mats, 6, [mi_hilt, mi_metal])
        for sx in (-1, 1):
            add_limb_tube(f"st_p_{sx}", [top, top + Vector((sx * 0.14, 0, 0.10)), top + Vector((sx * 0.08, 0, 0.24))], [0.032, 0.026, 0.012], mats, 5, [mi_metal, mi_metal])
        add_diamond_gem("st_gem", top + Vector((0, 0, 0.14)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.085, 0.085, 0.135, mats, mi_glow)
        # Glowing spell focus orb floating over left gauntlet
        add_diamond_gem("l_orb", l_hand + Vector((0.02, -0.06, 0.14)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.085, 0.085, 0.115, mats, mi_glow)


def finalize_astaroth_mob(key, target_body_h=1.12, ref_body_h=1.64):
    """Joins into a single flat-shaded GLB scaled strictly by BODY height (never shrunk by tall weapons/horns!)."""
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    mob = bpy.context.view_layer.objects.active
    mob.name = key

    scale = target_body_h / ref_body_h
    mob.scale = (scale, scale, scale)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bb = [mob.matrix_world @ Vector(c) for c in mob.bound_box]
    cx = (min(v.x for v in bb) + max(v.x for v in bb)) * 0.5
    cy = (min(v.y for v in bb) + max(v.y for v in bb)) * 0.5
    min_z = min(v.z for v in bb)
    mob.location = (-cx, -cy, -min_z)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)

    out_path = os.path.join(MODELS_DIR, f"{key}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
    )
    sz = os.path.getsize(out_path)
    print(f"[ASTAROTH-MOB] {key}.glb -> {sz:,} B ({len(mob.data.polygons)} tris)")


# =============================================================================
# 1. CHAMPIONS (13) — FULL ASTAROTH ARMORED SOVEREIGN SILHOUETTE
# =============================================================================
def sculpt_champion(key, c_armor, c_dark, c_hi, c_cape_out, c_cape_in, c_glow,
                    headgear="knight", wings="none", halo=False, weapon="greatsword",
                    bulk=1.0, target_body_h=1.14):
    clear_scene()
    mats = [
        make_mat("armor",    c_armor,    roughness=0.42, metallic=0.35),
        make_mat("armor_d",  c_dark,     roughness=0.54, metallic=0.28),
        make_mat("armor_hi", c_hi,       roughness=0.34, metallic=0.62),
        make_mat("cape_out", c_cape_out, roughness=0.66, metallic=0.08),
        make_mat("cape_in",  c_cape_in,  roughness=0.50, metallic=0.10, emission_hex=c_cape_in, emission_strength=0.18),
        make_mat("glow",     c_glow,     roughness=0.18, metallic=0.12, emission_hex=c_glow, emission_strength=0.95),
        make_mat("glow_hi",  c_glow,     roughness=0.10, metallic=0.08, emission_hex=c_glow, emission_strength=2.60),
    ]
    add_astaroth_torso(mats, bulk=bulk)
    add_astaroth_pauldrons(mats, bulk=bulk, style="winged")
    add_astaroth_legs(mats, bulk=bulk)
    r_hand, l_hand = add_astaroth_arms(mats, bulk=bulk, clawed_left=(weapon in ("greatsword", "spear", "scythe")))
    add_astaroth_helm(mats, bulk=bulk, headgear=headgear)
    add_astaroth_cape(mats, width_mult=bulk)
    if halo:
        add_halo_ring("halo", (0, 0.22, 1.48), 0.36 * bulk, 0.024, 12, mats=mats, mi=6)
    if wings != "none":
        add_chunky_wings(mats, style=wings, mi_bone=2, mi_web=4, mi_blade=6)
    add_heavy_weapon(weapon, r_hand, l_hand, mats)
    finalize_astaroth_mob(key, target_body_h=target_body_h)


# =============================================================================
# 2. RAIDERS & WARRIORS (6) — HEAVY BRUTE / WARRIOR SILHOUETTE
# =============================================================================
def sculpt_raider(key, c_armor, c_dark, c_hi, c_cloth, c_skin, c_glow,
                  headgear="orc", weapon="axe_shield", bulk=1.08, target_body_h=1.10):
    clear_scene()
    mats = [
        make_mat("armor",  c_armor, roughness=0.52, metallic=0.28),
        make_mat("dark",   c_dark,  roughness=0.62, metallic=0.22),
        make_mat("hi",     c_hi,    roughness=0.35, metallic=0.68),
        make_mat("cloth",  c_cloth, roughness=0.68, metallic=0.06),
        make_mat("skin",   c_skin,  roughness=0.62, metallic=0.04),
        make_mat("glow",   c_glow,  roughness=0.18, emission_hex=c_glow, emission_strength=0.95),
        make_mat("glowhi", c_glow,  roughness=0.10, emission_hex=c_glow, emission_strength=2.50),
    ]
    add_astaroth_torso(mats, bulk=bulk, mi_chest=0 if headgear != "berserker" else 4, with_gorget=(headgear != "goblin"))
    add_astaroth_pauldrons(mats, bulk=bulk, style="brute")
    add_astaroth_legs(mats, bulk=bulk)
    r_hand, l_hand = add_astaroth_arms(mats, bulk=bulk, mi_arm=4, mi_dark=0, mi_hi=2, clawed_left=(weapon in ("hammer", "dagger", "gun")))
    add_astaroth_helm(mats, bulk=bulk, headgear=headgear)
    if headgear in ("hunter", "berserker", "orc"):
        add_astaroth_cape(mats, width_mult=bulk * 0.92, mi_out=3, mi_in=1)
    add_heavy_weapon(weapon, r_hand, l_hand, mats)
    finalize_astaroth_mob(key, target_body_h=target_body_h)


# =============================================================================
# 3. CULTISTS, WITCHES & DARK CASTERS (10) — HEAVY BATTLE-MAGE SILHOUETTE
# =============================================================================
def sculpt_caster(key, c_robe, c_dark, c_trim, c_cape_out, c_accent, c_glow,
                  headgear="hood", back="halo", wings=False, bulk=1.02, target_body_h=1.12):
    clear_scene()
    mats = [
        make_mat("robe",     c_robe,     roughness=0.52, metallic=0.16),
        make_mat("dark",     c_dark,     roughness=0.64, metallic=0.18),
        make_mat("trim",     c_trim,     roughness=0.30, metallic=0.78),
        make_mat("cape_out", c_cape_out, roughness=0.64, metallic=0.08),
        make_mat("accent",   c_accent,   roughness=0.45, metallic=0.22, emission_hex=c_accent, emission_strength=0.16),
        make_mat("glow",     c_glow,     roughness=0.18, emission_hex=c_glow, emission_strength=1.0),
        make_mat("glow_hi",  c_glow,     roughness=0.08, emission_hex=c_glow, emission_strength=2.8),
    ]
    add_astaroth_torso(mats, bulk=bulk, with_tassets=False)
    add_astaroth_robe_skirt(mats, bulk=bulk)
    add_astaroth_pauldrons(mats, bulk=bulk, style="mantle")
    r_hand, l_hand = add_astaroth_arms(mats, bulk=bulk, mi_arm=0, mi_dark=1, mi_hi=2)
    add_astaroth_helm(mats, bulk=bulk, headgear=headgear)
    add_astaroth_cape(mats, width_mult=bulk * 0.96, mi_out=3, mi_in=4)
    if back == "halo":
        add_halo_ring("chalo", (0, 0.24, 1.46), 0.36 * bulk, 0.022, 12, mats=mats, mi=6)
    elif back == "clock":
        add_halo_ring("cclock", (0, 0.24, 1.46), 0.38 * bulk, 0.024, 12, mats=mats, mi=2)
        add_box_flat("ch1", (0.04, 0.025, 0.28), (0, 0.24, 1.56), rot=(0, 0.45, 0), mats=mats, mi=6)
    elif back == "tablets":
        for sx in (-1, 1):
            add_box_flat(f"ctab_{sx}", (0.14, 0.05, 0.34), (sx * 0.46, 0.18, 1.46), mats=mats, mi=1, bevel=0.012)
            add_diamond_gem(f"ctabg_{sx}", (sx * 0.46, 0.14, 1.46), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.045, 0.022, 0.095, mats, 6)
    if wings:
        add_chunky_wings(mats, style="bat", mi_bone=2, mi_web=4, mi_blade=6)
    add_heavy_weapon("staff", r_hand, l_hand, mats)
    finalize_astaroth_mob(key, target_body_h=target_body_h)


# =============================================================================
# 4. SPECTRAL / GLITCH HUMANOIDS (3) — HEAVY ARMORED WRAITH / NIGHTMARE
# =============================================================================
def sculpt_wraith(key, c_main, c_dark, c_hi, c_inner, c_glow, headgear="hood", glitch=False, target_body_h=1.14):
    clear_scene()
    mats = [
        make_mat("main",  c_main,  roughness=0.48, metallic=0.35),
        make_mat("dark",  c_dark,  roughness=0.62, metallic=0.25),
        make_mat("hi",    c_hi,    roughness=0.32, metallic=0.65),
        make_mat("cloth", c_dark,  roughness=0.68, metallic=0.08),
        make_mat("inner", c_inner, roughness=0.45, emission_hex=c_inner, emission_strength=0.25),
        make_mat("glow",  c_glow,  roughness=0.16, emission_hex=c_glow, emission_strength=1.1),
        make_mat("glowh", c_glow,  roughness=0.08, emission_hex=c_glow, emission_strength=2.9),
    ]
    add_astaroth_torso(mats, bulk=1.04, with_tassets=False)
    add_astaroth_robe_skirt(mats, bulk=1.04)
    add_astaroth_pauldrons(mats, bulk=1.06, style="winged")
    r_hand, l_hand = add_astaroth_arms(mats, bulk=1.04, clawed_left=True)
    # Clawed right hand too!
    for fi, foff in enumerate((-0.030, 0.0, 0.030)):
        add_plate_shard(
            f"rclaw_{fi}",
            r_hand + Vector((-0.025, foff - 0.014, -0.050)),
            r_hand + Vector((-0.025, foff + 0.014, -0.050)),
            r_hand + Vector((0.035, foff - 0.010, -0.155)),
            (-1, 0, 0), 0.022, mats, 6, 0.014,
        )
    add_astaroth_helm(mats, bulk=1.04, headgear=headgear)
    add_astaroth_cape(mats, width_mult=1.04, mi_out=1, mi_in=4)
    if glitch:
        add_halo_ring("gw_h", (0, 0.22, 1.48), 0.36, 0.024, 8, mats=mats, mi=6, gap_every=4)
        for i, (px, py, pz) in enumerate([(-0.48, 0.14, 1.42), (0.48, 0.14, 1.32), (-0.42, 0.22, 0.88), (0.44, 0.22, 0.96)]):
            add_box_flat(f"gpx_{i}", (0.11, 0.11, 0.11), (px, py, pz), rot=(0.4 * i, 0.5, 0.2), mats=mats, mi=6 if i % 2 == 0 else 2)
    finalize_astaroth_mob(key, target_body_h=target_body_h)


def render_contact_sheet():
    """Render a side-by-side comparison of Astaroth + 5 newly rebuilt humanoid monsters!"""
    clear_scene()
    samples = [
        ("astaroth_boss",   -3.0),
        ("fallen_knight",   -1.8),
        ("orc",             -0.6),
        ("dark_mage",        0.6),
        ("fallen_seraph",    1.8),
        ("living_nightmare", 3.0),
    ]
    for key, x_pos in samples:
        p = os.path.join(MODELS_DIR, f"{key}.glb")
        bpy.ops.import_scene.gltf(filepath=p)
        for o in bpy.context.selected_objects:
            if o.parent is None:
                o.location.x += x_pos
    bpy.context.view_layer.update()

    # Lighting & camera
    sun_d = bpy.data.lights.new("sun", "SUN")
    sun_d.energy = 3.2
    sun = bpy.data.objects.new("sun", sun_d)
    sun.rotation_euler = Euler((0.75, 0.2, 0.55), "XYZ")
    bpy.context.scene.collection.objects.link(sun)

    fill_d = bpy.data.lights.new("fill", "AREA")
    fill_d.energy = 260
    fill_d.size = 6.0
    fill = bpy.data.objects.new("fill", fill_d)
    fill.location = (-3.5, -5.0, 3.2)
    fill.rotation_euler = Euler((1.1, 0.0, -0.55), "XYZ")
    bpy.context.scene.collection.objects.link(fill)

    cam_d = bpy.data.cameras.new("cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("cam", cam_d)
    cam.location = (0.0, -7.8, 1.65)
    direction = Vector((0.0, 0.0, 0.65)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.03, 0.035, 0.055, 1.0)
    bg.inputs[1].default_value = 0.8

    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 1400
    sc.render.resolution_y = 560
    sc.render.filepath = PREVIEW_PNG
    os.makedirs(os.path.dirname(PREVIEW_PNG), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW] Rendered {PREVIEW_PNG}")


if __name__ == "__main__":
    # --- 13 Champions & Glitch Champions ---
    sculpt_champion("fallen_knight",     0x3E2723, 0x1E1210, 0x8D6E63, 0x2A1612, 0x7A2B1D, 0xFF7043, headgear="knight",        weapon="sword_shield")
    sculpt_champion("dark_valkyrie",     0x2A143B, 0x150A20, 0xCE93D8, 0x1F0E2E, 0x6A1B9A, 0xE040FB, headgear="horned_knight", wings="bat",   weapon="spear")
    sculpt_champion("astral_stalker",    0x1A103D, 0x0C0720, 0x7C4DFF, 0x120A2E, 0x311B92, 0x00E5FF, headgear="knight",        weapon="dual_blades")
    sculpt_champion("black_sun_templar", 0x1C1917, 0x0E0C0A, 0xF59E0B, 0x261406, 0x78350F, 0xFACC15, headgear="crown_knight",  halo=True,     weapon="greatsword")
    sculpt_champion("eclipse_herald",    0x241620, 0x120A10, 0xFF9800, 0x381206, 0xBF360C, 0xFF6D00, headgear="horned_knight", halo=True,     weapon="spear")
    sculpt_champion("doom_inquisitor",   0x281414, 0x140808, 0xD97706, 0x3A0C0C, 0x7F1D1D, 0xFF3D00, headgear="crown_knight",  halo=True,     weapon="greatsword")
    sculpt_champion("fallen_seraph",     0x221234, 0x11081C, 0xE2E8F0, 0x1D0E2E, 0x5B189A, 0xE040FB, headgear="crown_knight",  wings="blade", halo=True, weapon="greatsword")
    sculpt_champion("twilight_reaper",   0x20121C, 0x10080E, 0x94A3B8, 0x2A0A10, 0x7F1D1D, 0xFF1744, headgear="horned_hood",   wings="bat",   weapon="scythe")
    sculpt_champion("celestial_slayer",  0xCBD5E1, 0x64748B, 0xF59E0B, 0x78350F, 0xF59E0B, 0xFEF08A, headgear="crown_knight",  wings="blade", halo=True, weapon="dual_blades")
    sculpt_champion("chaos_praetorian",  0x2B1116, 0x16070A, 0xF59E0B, 0x3A0A10, 0x991B1B, 0xFF1744, headgear="horned_knight", weapon="sword_shield", bulk=1.06)
    sculpt_champion("cataclysm_avatar",  0x200C10, 0x100508, 0xFF6D00, 0x380A0C, 0xB71C1C, 0xFF1744, headgear="horned_knight", wings="blade", halo=True, weapon="greatsword", bulk=1.08, target_body_h=1.18)
    sculpt_champion("glitch_binary_assassin", 0x141828, 0x0A0C16, 0x22D3EE, 0x1E0828, 0x701A75, 0xD946EF, headgear="knight",   halo=True, weapon="dual_blades")
    sculpt_champion("glitch_error_weaver",    0x1E1B4B, 0x0E0C26, 0x8B5CF6, 0x1E1048, 0x4C1D95, 0x38BDF8, headgear="crown_knight", halo=True, weapon="spear")

    # --- 6 Raiders & Warriors ---
    sculpt_raider("goblin",            0x6D4C41, 0x3E2723, 0x9E9E9E, 0x4E342E, 0x4CAF50, 0xFFEA00, headgear="goblin",    weapon="dagger",     bulk=0.96, target_body_h=0.90)
    sculpt_raider("orc",               0x4E342E, 0x261815, 0x78909C, 0x3E2723, 0x388E3C, 0xFF5252, headgear="orc",       weapon="axe_shield", bulk=1.16, target_body_h=1.14)
    sculpt_raider("kobold_gunner",     0x455A64, 0x263238, 0xF59E0B, 0x37474F, 0xBF360C, 0xFF7043, headgear="kobold",    weapon="gun",        bulk=0.98, target_body_h=0.94)
    sculpt_raider("berserker_warrior", 0x7F1D1D, 0x3B0D0D, 0x94A3B8, 0x450A0A, 0xD99B78, 0xFF1744, headgear="berserker", weapon="dual_axe",   bulk=1.14, target_body_h=1.14)
    sculpt_raider("steppe_hunter",     0x2E7D32, 0x1B4320, 0xA1887F, 0x3E2723, 0xC8966E, 0x69F0AE, headgear="hunter",    weapon="bow",        bulk=1.00, target_body_h=1.08)
    sculpt_raider("cursed_blacksmith", 0x263238, 0x141A1E, 0xA1887F, 0x3E2723, 0x5D4037, 0xFF6D00, headgear="smith",     weapon="hammer",     bulk=1.16, target_body_h=1.14)

    # --- 10 Cultists, Witches & Dark Casters ---
    sculpt_caster("dark_mage",      0x311B92, 0x160C3E, 0x9575CD, 0x1A102E, 0x5E35B1, 0xE040FB, headgear="hood",        back="halo")
    sculpt_caster("thorn_witch",    0x1B5E20, 0x0E2F10, 0x66BB6A, 0x2E1C16, 0x388E3C, 0x76FF03, headgear="witch",       back="none")
    sculpt_caster("pyromancer",     0x991B1B, 0x3B0A0A, 0xFF9800, 0x211210, 0xD84315, 0xFF5722, headgear="horned_hood", back="halo")
    sculpt_caster("storm_shaman",   0x01579B, 0x082A4A, 0x38BDF8, 0x1E293B, 0x0288D1, 0xFFEA00, headgear="horned_hood", back="halo")
    sculpt_caster("glyph_weaver",   0x1A237E, 0x0D1242, 0xF59E0B, 0x161D5C, 0x3949AB, 0x40C4FF, headgear="crown_hood",  back="tablets")
    sculpt_caster("void_cultist",   0x4A148C, 0x1A0633, 0xAB47BC, 0x12061E, 0x6A1B9A, 0xE040FB, headgear="hood",        back="halo")
    sculpt_caster("cronos_cultist", 0x78350F, 0x381806, 0xF59E0B, 0x291A0E, 0xB45309, 0xFDE047, headgear="hood",        back="clock")
    sculpt_caster("time_weaver",    0x581C87, 0x260C3D, 0xF59E0B, 0x1E1B4B, 0x7E22CE, 0x38BDF8, headgear="crown_hood",  back="clock")
    sculpt_caster("fate_scribe",    0x4A148C, 0x1D0A38, 0xF59E0B, 0x1E293B, 0x7E22CE, 0xC084FC, headgear="crown_hood",  back="tablets")
    sculpt_caster("abyssal_siren",  0x006064, 0x062C30, 0x26C6DA, 0x0D1B2A, 0x00838F, 0x00E5FF, headgear="crown_hood",  back="none", wings=True)

    # --- 3 Spectral / Glitch Humanoids ---
    sculpt_wraith("ash_specter",         0x455A64, 0x263238, 0xB0BEC5, 0x546E7A, 0xFF7043, headgear="hood")
    sculpt_wraith("living_nightmare",    0x1A0A24, 0x0C0412, 0xF48FB1, 0x880E4F, 0xFF1744, headgear="horned_hood")
    sculpt_wraith("glitch_pixel_wraith", 0x0E7490, 0x082F49, 0x22D3EE, 0x701A75, 0x06B6D4, headgear="hood", glitch=True)

    render_contact_sheet()
