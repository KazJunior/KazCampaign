"""
Custom High-Craft Faceted Low-Poly Sculpt: A Quimera Ancestral (venom_chimera_boss.glb)
Crafted in the same organic faceted low-poly boss aesthetic as Leviatã do Vazio & Devorador:
- Muscular prowling quadrupedal faceted Lion body with 4 clawed paws planted cleanly at Z=0
- HEAD 1 (Front-Right, -X): Roaring Lion Head with 12-shard jagged mahogany mane, open jaws, saber fangs & venom eyes
- HEAD 2 (Front-Left, +X, higher): Horned Arcane Goat Head with elongated snout, ivory goatee, arcane brow gem & curved spiral ram horns
- HEAD 3 (Rearing Tail, high center-back): S-curved emerald Viper/Cobra Tail arching high overhead with flared cobra hood, gaping venomous jaws & fangs
- Sweeping sculpted Bat/Dragon Wings with dark articulated wing-bones, wrist claws & scalloped abyssal violet membranes
- Cohesive high-contrast palette anchored by blazing Toxic Emerald (#00C853 / #00E676)
- Single joined multi-material flat-shaded GLB (~110-165 KB, ~2.2k tris).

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
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "venom_chimera_boss.glb"))
PREVIEW_DIR = os.environ.get(
    "BOSS_PREVIEW_DIR",
    r"C:\Users\RKHJ\.gemini\antigravity\brain\806c3324-4111-4a4d-adf2-0f93bc09c8dd\scratch",
)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.52, metallic=0.14, emission_hex=None, emission_strength=0.0):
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


def add_limb_tube(name, joints, radii_xy, mats, n=6, mat_per_seg=None, up_ref=(0, 0, 1)):
    rings = []
    P = [Vector(j) for j in joints]
    uref = Vector(up_ref).normalized()
    for i, p in enumerate(P):
        if i == 0:
            d = (P[1] - P[0]).normalized()
        elif i == len(P) - 1:
            d = (P[-1] - P[-2]).normalized()
        else:
            d = ((P[i + 1] - P[i]).normalized() + (P[i] - P[i - 1]).normalized()).normalized()
        side = d.cross(uref)
        if side.length < 1e-4:
            side = d.cross(Vector((1, 0, 0)))
        side.normalize()
        up = side.cross(d).normalized()
        rx, ry = radii_xy[i]
        ring = []
        for k in range(n):
            a = 2.0 * math.pi * k / n
            ring.append(p + side * (math.cos(a) * rx) + up * (math.sin(a) * ry))
        rings.append(ring)
    return add_loft(name, rings, mats, mat_per_ring=mat_per_seg)


def add_smooth_tube_pt(name, joints, radii_xy, mats, n=8, mat_per_seg=None):
    """Twist-free parallel-transport lofted tube (zero pinching on vertical S-curves like viper tails!)."""
    P = [Vector(j) for j in joints]
    rings = []
    frames = []
    prev_up = Vector((0, 0, 1))
    for i, p in enumerate(P):
        if i == 0:
            tang = (P[1] - P[0]).normalized()
        elif i == len(P) - 1:
            tang = (P[-1] - P[-2]).normalized()
        else:
            tang = (P[i + 1] - P[i - 1]).normalized()
        up = prev_up - tang * prev_up.dot(tang)
        if up.length < 1e-4:
            up = Vector((0, -1, 0)) if abs(tang.y) < 0.9 else Vector((1, 0, 0))
            up = up - tang * up.dot(tang)
        up.normalize()
        prev_up = up
        side = tang.cross(up).normalized()
        rx, ry = radii_xy[i]
        frames.append((p, tang, side, up, rx, ry))
        ring = []
        for k in range(n):
            a = 2.0 * math.pi * k / n
            ring.append(p + side * (math.cos(a) * rx) + up * (math.sin(a) * ry))
        rings.append(ring)
    add_loft(name, rings, mats, mat_per_ring=mat_per_seg)
    return frames


def add_curved_horn(name, pts, widths, thicknesses, up_hint, mats, base_mi=0, tip_mi=1):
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
            f.material_index = tip_mi if (i >= len(rings) - 2 or s == 0) else base_mi
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((rings[-1][s], rings[-1][sn], tip)).material_index = tip_mi
    return link_flat(name, bm, mats)


def add_plate_shard(name, base_l, base_r, tip, thickness_dir, thick=0.03, mats=None, mi=0, mid_bulge=0.018):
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


def add_local_hull(name, origin, right_v, fwd_v, up_v, v_local, f_idx, mats, mi=0):
    bm = bmesh.new()
    bv = [bm.verts.new(origin + right_v * vx + fwd_v * vy + up_v * vz) for (vx, vy, vz) in v_local]
    for f in f_idx:
        bm.faces.new([bv[k] for k in f]).material_index = mi
    return link_flat(name, bm, mats)


def add_bat_wing_faceted(name, side, loc, span, height, sweep_back, mats, bone_mi=3, mem_mi=7):
    """Sculpted faceted dragon/chimera bat wing with solid double-sided angular membrane."""
    bx, by, bz = loc
    p_sh = Vector((bx + side * 0.06, by, bz))
    p_el = Vector((bx + side * span * 0.34, by + sweep_back * 0.40, bz + height * 0.44))
    p_wr = Vector((bx + side * span * 0.62, by + sweep_back * 0.24, bz + height * 0.78))
    p_t1 = Vector((bx + side * span * 1.04, by + sweep_back * 0.78, bz + height * 0.64))
    p_t2 = Vector((bx + side * span * 0.90, by + sweep_back * 0.88, bz + height * 0.16))
    p_t3 = Vector((bx + side * span * 0.60, by + sweep_back * 0.84, bz - height * 0.18))
    p_t4 = Vector((bx + side * span * 0.28, by + sweep_back * 0.62, bz - height * 0.24))
    p_hip = Vector((bx + side * 0.10, by + 0.14, bz - height * 0.16))

    # Leading bone arm + wrist thumb claw + finger ribs
    add_limb_tube(f"{name}_arm", [p_sh, p_el, p_wr, p_t1], [(0.036, 0.036), (0.032, 0.032), (0.026, 0.026), (0.012, 0.012)], mats, n=5, mat_per_seg=[bone_mi] * 3)
    add_curved_horn(f"{name}_claw", [p_wr, p_wr + Vector((side * 0.03, -0.05, 0.11)), p_wr + Vector((side * 0.01, -0.10, 0.17))], [0.022, 0.012], [0.016, 0.008], (0, 0, 1), mats, bone_mi, 4)
    for fi, tip in enumerate((p_t2, p_t3, p_t4)):
        add_limb_tube(f"{name}_rib{fi}", [p_wr, tip], [(0.018, 0.018), (0.008, 0.008)], mats, n=4, mat_per_seg=[bone_mi])

    # Solidified crisp faceted wing membrane
    bm = bmesh.new()
    v_sh, v_el, v_wr = bm.verts.new(p_sh), bm.verts.new(p_el), bm.verts.new(p_wr)
    v_t1, v_t2, v_t3, v_t4, v_hip = bm.verts.new(p_t1), bm.verts.new(p_t2), bm.verts.new(p_t3), bm.verts.new(p_t4), bm.verts.new(p_hip)
    for fc in [(v_wr, v_t1, v_t2), (v_wr, v_t2, v_t3), (v_wr, v_t3, v_t4), (v_el, v_wr, v_t4, v_hip), (v_sh, v_el, v_hip)]:
        f = bm.faces.new(fc)
        f.material_index = mem_mi
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.018)
    for f in bm.faces:
        f.material_index = mem_mi
    link_flat(f"{name}_mem", bm, mats, mem_mi)


def build_chimera():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # COHESIVE MYTHIC 3-HEADED CHIMERA PALETTE (Lion + Arcane Goat + Venom Viper!)
    # =========================================================================
    m_lion     = make_mat("q_lion",     0xa85a18, roughness=0.58, metallic=0.10)   # 0: warm amber-ochre lion hide
    m_lion_d   = make_mat("q_lion_d",   0x6e350b, roughness=0.64, metallic=0.10)   # 1: chestnut muscle shadow facets
    m_mane     = make_mat("q_mane",     0x3d1908, roughness=0.72, metallic=0.06)   # 2: deep mahogany spiked lion mane
    m_goat     = make_mat("q_goat",     0x3c3b57, roughness=0.58, metallic=0.16)   # 3: arcane charcoal-violet goat hide & wing bones
    m_horn     = make_mat("q_horn",     0xe8e0cc, roughness=0.40, metallic=0.05)   # 4: ivory ram horns, claws, goatee & lion fangs
    m_snake    = make_mat("q_snake",    0x10683c, roughness=0.36, metallic=0.18)   # 5: venomous emerald-jade viper scales
    m_snake_d  = make_mat("q_snake_d",  0x0a3822, roughness=0.46, metallic=0.16)   # 6: dark forest-jade viper shadow scales
    m_wing_mem = make_mat("q_wing_mem", 0x36145c, roughness=0.44, metallic=0.10,
                          emission_hex=0x4c1885, emission_strength=0.28)           # 7: abyssal arcane-violet wing membranes
    m_venom    = make_mat("q_venom",    0x00a840, roughness=0.18, metallic=0.10,
                          emission_hex=0x00d957, emission_strength=0.68)           # 8: rich toxic emerald venom!
    m_venom_hi = make_mat("q_venom_hi", 0x1aff66, roughness=0.14, metallic=0.06,
                          emission_hex=0x14f55c, emission_strength=1.05)           # 9: blazing neon acid-emerald core!
    mats = [m_lion, m_lion_d, m_mane, m_goat, m_horn, m_snake, m_snake_d, m_wing_mem, m_venom, m_venom_hi]

    # =========================================================================
    # 1. PROWLING MUSCULAR QUADRUPED LION BODY & 4 CLAWED PAWS (Grounded at Z=0!)
    # =========================================================================
    body_pts = [
        (0.0, -0.40, 0.56),   # broad muscular chest
        (0.0, -0.18, 0.54),   # ribcage
        (0.0,  0.08, 0.49),   # athletic feline waist
        (0.0,  0.34, 0.50),   # powerful hindquarters
        (0.0,  0.48, 0.47),   # rump transitioning into serpent tail
    ]
    body_r = [(0.26, 0.24), (0.27, 0.25), (0.21, 0.20), (0.23, 0.22), (0.16, 0.16)]
    add_limb_tube("lion_body", body_pts, body_r, mats, n=8, mat_per_seg=[0, 1, 0, 1], up_ref=(0, 0, 1))

    # Muscular Front & Rear Legs with Wide Clawed Lion Paws planted firmly at Z = 0.0!
    leg_defs = [
        ("fl_R", -1, [(-0.22, -0.32, 0.52), (-0.26, -0.36, 0.34), (-0.25, -0.34, 0.18), (-0.26, -0.40, 0.05)], [(0.11, 0.12), (0.085, 0.092), (0.075, 0.080), (0.095, 0.115)], 0),
        ("fl_L",  1, [( 0.22, -0.32, 0.52), ( 0.26, -0.36, 0.34), ( 0.25, -0.34, 0.18), ( 0.26, -0.40, 0.05)], [(0.11, 0.12), (0.085, 0.092), (0.075, 0.080), (0.095, 0.115)], 0),
        ("bl_R", -1, [(-0.21,  0.34, 0.48), (-0.25,  0.46, 0.32), (-0.23,  0.48, 0.17), (-0.24,  0.40, 0.05)], [(0.12, 0.13), (0.090, 0.095), (0.074, 0.080), (0.092, 0.110)], 1),
        ("bl_L",  1, [( 0.21,  0.34, 0.48), ( 0.25,  0.46, 0.32), ( 0.23,  0.48, 0.17), ( 0.24,  0.40, 0.05)], [(0.12, 0.13), (0.090, 0.095), (0.074, 0.080), (0.092, 0.110)], 1),
    ]
    for lname, sx, lpts, lrads, lmi in leg_defs:
        add_limb_tube(lname, lpts, lrads, mats, n=6, mat_per_seg=[lmi, 0, lmi], up_ref=(0, -1, 0))
        paw = Vector(lpts[-1])
        # Flat grounded paw pad + 3 sharp ivory feline claws!
        add_diamond_gem(f"{lname}_paw", paw + Vector((0, -0.02, -0.01)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.105, 0.125, 0.042, mats, lmi)
        for ci, coff in enumerate((-0.055, 0.0, 0.055)):
            add_plate_shard(
                f"{lname}_claw_{ci}",
                paw + Vector((coff - 0.018, -0.10, -0.01)), paw + Vector((coff + 0.018, -0.10, -0.01)),
                paw + Vector((coff * 1.1, -0.19, -0.045)), (0, 0, 1), 0.022, mats, 4, 0.010,
            )

    # =========================================================================
    # 2. HEAD 1 (Front-Right, -X): ROARING FACETED LION HEAD + DOUBLE LAYERED MANE!
    # =========================================================================
    l_pos = Vector((-0.26, -0.66, 0.72))
    add_limb_tube("lion_neck", [(-0.12, -0.34, 0.58), (-0.19, -0.50, 0.65), l_pos + Vector((0.02, 0.08, -0.02))], [(0.18, 0.17), (0.16, 0.15), (0.14, 0.14)], mats, n=8, mat_per_seg=[2, 2])

    l_fwd = Vector((-0.28, -0.95, -0.10)).normalized()
    l_up  = Vector((0.0, -0.10, 0.99)).normalized()
    l_rgt = l_fwd.cross(l_up).normalized()
    l_up  = l_rgt.cross(l_fwd).normalized()

    # Double-Layered Majestic 20-Shard Jagged Faceted Lion Mane Ruff framing cheeks, crown & throat!
    mane_c = l_pos - l_fwd * 0.02
    for layer, (count, r_in, r_out, back_off, ang_off, th) in enumerate([
        (12, 0.10, 0.29, 0.07, 0.00, 0.058),
        (10, 0.11, 0.34, 0.16, 0.31, 0.062),
    ]):
        for mk in range(count):
            ang = (2.0 * math.pi * mk) / count + ang_off
            rad_dir = (l_rgt * math.cos(ang) + l_up * math.sin(ang)).normalized()
            tan_dir = (-l_rgt * math.sin(ang) + l_up * math.cos(ang)).normalized()
            bl = mane_c - l_fwd * (back_off * 0.4) + rad_dir * r_in - tan_dir * 0.085
            br = mane_c - l_fwd * (back_off * 0.4) + rad_dir * r_in + tan_dir * 0.085
            mlen = r_out * (1.06 if mk % 2 == 0 else 0.90)
            tip = mane_c + rad_dir * mlen - l_fwd * back_off
            add_plate_shard(f"mane_{layer}_{mk}", bl, br, tip, l_fwd, thick=th, mats=mats, mi=2 if (mk + layer) % 3 != 0 else 1, mid_bulge=0.030)

    # Angular Sculpted Broad Lion Skull & Open Roaring Lower Jaw + Dark Nose Tip!
    l_uv = [
        ( 0.00, -0.08,  0.14), ( 0.15, -0.04,  0.07), ( 0.15, -0.02, -0.04), (-0.15, -0.02, -0.04), (-0.15, -0.04,  0.07),
        ( 0.00,  0.10,  0.15), ( 0.13,  0.10,  0.06), ( 0.12,  0.14, -0.04), (-0.12,  0.14, -0.04), (-0.13,  0.10,  0.06),
        ( 0.00,  0.26,  0.04), ( 0.09,  0.24, -0.06), (-0.09,  0.24, -0.06), ( 0.00,  0.27, -0.08), ( 0.00,  0.08, -0.05),
    ]
    l_uf = [
        (0, 1, 6, 5), (1, 2, 7, 6), (0, 5, 9, 4), (4, 9, 8, 3),
        (5, 6, 10), (5, 10, 9), (6, 7, 11, 10), (9, 10, 12, 8),
        (10, 11, 13), (10, 13, 12), (11, 12, 13),
        (2, 14, 7), (7, 14, 11), (3, 8, 14), (8, 12, 14), (11, 14, 12), (0, 4, 3, 2, 1),
    ]
    add_local_hull("lion_upper", l_pos, l_rgt, l_fwd, l_up, l_uv, l_uf, mats, 0)
    add_diamond_gem("lion_nose", l_pos + l_fwd * 0.265 + l_up * 0.01, l_rgt, l_fwd, l_up, 0.034, 0.024, 0.026, mats, 2)
    lj_v = [(0.10, 0.00, -0.05), (-0.10, 0.00, -0.05), (0.00, 0.02, -0.14), (0.08, 0.15, -0.16), (-0.08, 0.15, -0.16), (0.00, 0.17, -0.22), (0.00, 0.24, -0.18)]
    lj_f = [(0, 3, 5, 2), (1, 2, 5, 4), (3, 6, 5), (4, 5, 6), (0, 1, 4, 3), (3, 4, 6), (0, 2, 1)]
    add_local_hull("lion_jaw", l_pos, l_rgt, l_fwd, l_up, lj_v, lj_f, mats, 1)
    add_diamond_gem("lion_maw", l_pos + l_fwd * 0.12 - l_up * 0.10, l_rgt, l_fwd, l_up, 0.065, 0.075, 0.042, mats, 8)
    for sx in (-1, 1):
        add_diamond_gem(f"lion_eye_{sx}", l_pos + l_rgt * (sx * 0.112) + l_fwd * 0.12 + l_up * 0.048, l_rgt, l_fwd, l_up, 0.028, 0.036, 0.024, mats, 9)
        add_plate_shard(f"lion_fang_{sx}", l_pos + l_rgt * (sx * 0.058) + l_fwd * 0.22 - l_up * 0.04, l_pos + l_rgt * (sx * 0.078) + l_fwd * 0.18 - l_up * 0.04, l_pos + l_rgt * (sx * 0.064) + l_fwd * 0.22 - l_up * 0.155, l_fwd, 0.022, mats, 4, 0.008)
        add_plate_shard(f"lion_ear_{sx}", l_pos + l_rgt * (sx * 0.08) + l_up * 0.11, l_pos + l_rgt * (sx * 0.14) + l_up * 0.07, l_pos + l_rgt * (sx * 0.15) - l_fwd * 0.04 + l_up * 0.21, l_fwd, 0.030, mats, 1, 0.012)

    # =========================================================================
    # 3. HEAD 2 (Front-Left, +X, rising higher!): HORNED ARCANE GOAT HEAD!
    # =========================================================================
    g_pos = Vector((0.32, -0.46, 1.04))
    g_fwd = Vector((0.30, -0.92, -0.24)).normalized()
    g_up  = Vector((0.0, -0.24, 0.97)).normalized()
    g_rgt = g_fwd.cross(g_up).normalized()
    g_up  = g_rgt.cross(g_fwd).normalized()

    # Smooth parallel-transport goat neck seamlessly embedded inside goat cranium!
    add_smooth_tube_pt(
        "goat_neck",
        [(0.12, -0.18, 0.60), (0.22, -0.30, 0.80), (0.29, -0.40, 0.96), g_pos + g_fwd * 0.03 - g_up * 0.02],
        [(0.145, 0.135), (0.118, 0.112), (0.102, 0.098), (0.088, 0.085)],
        mats, n=8, mat_per_seg=[3, 3, 3],
    )

    g_v = [
        ( 0.00, -0.06,  0.12), ( 0.11, -0.02,  0.06), ( 0.10,  0.00, -0.05), (-0.10,  0.00, -0.05), (-0.11, -0.02,  0.06),
        ( 0.00,  0.12,  0.11), ( 0.09,  0.11,  0.03), ( 0.08,  0.14, -0.06), (-0.08,  0.14, -0.06), (-0.09,  0.11,  0.03),
        ( 0.00,  0.30, -0.01), ( 0.06,  0.29, -0.08), (-0.06,  0.29, -0.08), ( 0.00,  0.31, -0.10), ( 0.00,  0.10, -0.09),
    ]
    add_local_hull("goat_skull", g_pos, g_rgt, g_fwd, g_up, g_v, l_uf, mats, 3)
    add_plate_shard("goat_beard", g_pos + g_rgt * (-0.05) + g_fwd * 0.22 - g_up * 0.07, g_pos + g_rgt * 0.05 + g_fwd * 0.22 - g_up * 0.07, g_pos + g_fwd * 0.25 - g_up * 0.24, g_fwd, 0.034, mats, 4, 0.014)
    add_diamond_gem("goat_brow_gem", g_pos + g_fwd * 0.15 + g_up * 0.095, g_rgt, g_fwd, g_up, 0.028, 0.024, 0.044, mats, 9)

    for sx in (-1, 1):
        add_diamond_gem(f"goat_eye_{sx}", g_pos + g_rgt * (sx * 0.088) + g_fwd * 0.10 + g_up * 0.025, g_rgt, g_fwd, g_up, 0.024, 0.032, 0.022, mats, 9)
        add_curved_horn(
            f"goat_horn_{sx}",
            [
                g_pos + g_rgt * (sx * 0.075) + g_fwd * 0.01 + g_up * 0.09,
                g_pos + g_rgt * (sx * 0.165) - g_fwd * 0.12 + g_up * 0.24,
                g_pos + g_rgt * (sx * 0.245) - g_fwd * 0.30 + g_up * 0.32,
                g_pos + g_rgt * (sx * 0.255) - g_fwd * 0.44 + g_up * 0.22,
            ],
            [0.050, 0.040, 0.026],
            [0.036, 0.028, 0.016],
            g_up,
            mats, base_mi=4, tip_mi=4,
        )

    # =========================================================================
    # 4. HEAD 3 (Soaring High Center-Right -X!): TWIST-FREE VENOMOUS VIPER TAIL!
    # =========================================================================
    snake_pts = [
        ( 0.00,  0.46, 0.48),
        (-0.04,  0.74, 0.56),
        (-0.08,  0.90, 0.80),
        (-0.14,  0.84, 1.12),
        (-0.20,  0.60, 1.38),
        (-0.22,  0.30, 1.52),
        (-0.20,  0.04, 1.46),  # arching high & slightly right (-X) so all 3 heads form a clean triangle!
    ]
    snake_r = [(0.135, 0.135), (0.120, 0.120), (0.108, 0.108), (0.100, 0.100), (0.094, 0.094), (0.088, 0.088), (0.080, 0.080)]
    snake_frames = add_smooth_tube_pt("serpent_tail", snake_pts, snake_r, mats, n=8, mat_per_seg=[5, 6, 5, 6, 5, 6])

    # Swept Glowing Emerald Dorsal Fin-Barbs along the outer spine of the S-curved Viper Tail!
    for fi in range(2, 6):
        fp, ftang, fside, fup, frx, _ = snake_frames[fi]
        out_v = (Vector((fp.x * 0.4, 0.65, 0.72)).normalized())
        add_plate_shard(
            f"snake_fin_{fi}",
            fp - ftang * 0.09 + out_v * (frx * 0.65),
            fp + ftang * 0.09 + out_v * (frx * 0.65),
            fp - ftang * 0.12 + out_v * (frx + 0.15),
            fside, thick=0.028, mats=mats, mi=8, mid_bulge=0.012,
        )

    s_pos = Vector(snake_pts[-1])
    s_fwd = Vector((-0.14, -0.92, -0.36)).normalized()
    s_up  = Vector((0.0, -0.36, 0.93)).normalized()
    s_rgt = s_fwd.cross(s_up).normalized()
    s_up  = s_rgt.cross(s_fwd).normalized()

    # Flared Faceted Cobra Hood Crest Fins right behind the striking viper head!
    for sx in (-1, 1):
        add_plate_shard(
            f"cobra_hood_{sx}",
            s_pos + s_rgt * (sx * 0.05) - s_fwd * 0.24 + s_up * 0.02,
            s_pos + s_rgt * (sx * 0.06) - s_fwd * 0.02 + s_up * 0.03,
            s_pos + s_rgt * (sx * 0.26) - s_fwd * 0.14 - s_up * 0.04,
            s_up, thick=0.034, mats=mats, mi=5, mid_bulge=0.018,
        )
        add_plate_shard(
            f"cobra_hood_glow_{sx}",
            s_pos + s_rgt * (sx * 0.07) - s_fwd * 0.18 + s_up * 0.025,
            s_pos + s_rgt * (sx * 0.08) - s_fwd * 0.06 + s_up * 0.030,
            s_pos + s_rgt * (sx * 0.22) - s_fwd * 0.13 - s_up * 0.02,
            s_up, thick=0.018, mats=mats, mi=8, mid_bulge=0.010,
        )

    # Sleek Angular Viper Head (like Leviathan!) with Open Dripping Venom Jaws!
    s_uv = [
        ( 0.00, -0.06,  0.11), ( 0.12, -0.02,  0.05), ( 0.12,  0.00, -0.03), (-0.12,  0.00, -0.03), (-0.12, -0.02,  0.05),
        ( 0.00,  0.12,  0.12), ( 0.11,  0.11,  0.05), ( 0.09,  0.14, -0.03), (-0.09,  0.14, -0.03), (-0.11,  0.11,  0.05),
        ( 0.00,  0.30,  0.02), ( 0.06,  0.28, -0.05), (-0.06,  0.28, -0.05), ( 0.00,  0.32, -0.08), ( 0.00,  0.08, -0.04),
    ]
    add_local_hull("viper_upper", s_pos, s_rgt, s_fwd, s_up, s_uv, l_uf, mats, 5)
    sj_v = [(0.09, 0.00, -0.04), (-0.09, 0.00, -0.04), (0.00, 0.02, -0.12), (0.07, 0.14, -0.14), (-0.07, 0.14, -0.14), (0.00, 0.16, -0.20), (0.00, 0.25, -0.16)]
    add_local_hull("viper_jaw", s_pos, s_rgt, s_fwd, s_up, sj_v, lj_f, mats, 6)
    add_diamond_gem("viper_maw", s_pos + s_fwd * 0.12 - s_up * 0.09, s_rgt, s_fwd, s_up, 0.055, 0.072, 0.038, mats, 9)
    for sx in (-1, 1):
        add_diamond_gem(f"viper_eye_{sx}", s_pos + s_rgt * (sx * 0.095) + s_fwd * 0.13 + s_up * 0.042, s_rgt, s_fwd, s_up, 0.026, 0.034, 0.020, mats, 9)
        add_plate_shard(f"viper_fang_{sx}", s_pos + s_rgt * (sx * 0.052) + s_fwd * 0.23 - s_up * 0.03, s_pos + s_rgt * (sx * 0.072) + s_fwd * 0.19 - s_up * 0.03, s_pos + s_rgt * (sx * 0.058) + s_fwd * 0.24 - s_up * 0.155, s_fwd, 0.020, mats, 9, 0.008)

    # =========================================================================
    # 5. SWEEPING SCULPTED ABYSSAL BAT/DRAGON WINGS!
    # =========================================================================
    add_bat_wing_faceted("wing_R", side=-1, loc=(-0.16, 0.04, 0.66), span=0.96, height=0.72, sweep_back=0.46, mats=mats, bone_mi=3, mem_mi=7)
    add_bat_wing_faceted("wing_L", side= 1, loc=( 0.16, 0.04, 0.66), span=0.96, height=0.72, sweep_back=0.46, mats=mats, bone_mi=3, mem_mi=7)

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
    hero.name = "venom_chimera_boss"

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in hero.bound_box:
        w = hero.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.56 / h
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
    print(f"[CHIMERA GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    # =========================================================================
    # 7. RENDER MULTI-ANGLE EEVEE PREVIEWS
    # =========================================================================
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 800
    scene.render.resolution_y = 580

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.012, 0.020, 0.018, 1.0)
        bg.inputs["Strength"].default_value = 0.80

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.62, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.5, 2.8), 195, (1.0, 0.96, 0.92), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.6, 1.8, 2.6), 155, (0.30, 1.0, 0.55), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 85, (0.88, 0.94, 0.88))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_chimera_v2_front34.png", Vector((1.15, -3.35, 1.48)), Vector((0.0, 0.0, 0.72))),
        ("preview_chimera_v2_left34.png",  Vector((-2.25, -2.55, 1.45)), Vector((0.0, 0.0, 0.72))),
        ("preview_chimera_v2_back.png",    Vector((1.00,  3.35, 1.55)), Vector((0.0, 0.0, 0.72))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW CHIMERA] Rendered {out_png}")


if __name__ == "__main__":
    build_chimera()
