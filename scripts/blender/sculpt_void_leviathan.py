"""
Custom High-Craft Faceted Low-Poly Sculpt v2: Leviatã do Vazio (void_leviathan_boss.glb)
Refined directly against the user's reference concept art via Blender visual verification:
- Rich deep obsidian-violet carapace + dusty lavender-slate ventral belly (flat-shaded triangles)
- Broad swept-back crystalline fin-blades along neck & upturned curling tail (no skinny cones!)
- Sleek angular crystal-dragon head with swept-back curved crown horns, flush glowing
  magenta-violet forehead diamond, open glowing roaring jaws & cheek-blade fangs
- Chunky faceted violet crystal clusters nestled along the thick coiled base.
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "void_leviathan_boss.glb"))
PREVIEW_PNG = r"C:\Users\Aluno\.gemini\antigravity\brain\e6cdfd24-1096-4c35-9d5e-1452eaa61e2a\scratch\preview_leviathan_v2.png"


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.55, metallic=0.12, emission_hex=None, emission_strength=0.0):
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


def catmull_rom(pts, samples_per_seg=2):
    P = [Vector(p) for p in pts]
    P = [P[0]] + P + [P[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for s in range(samples_per_seg):
            t = s / float(samples_per_seg)
            t2, t3 = t * t, t * t * t
            pt = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            out.append(pt)
    out.append(P[-2])
    return out


def add_fin_blade(name, base_pos, out_dir, sweep_dir, length=0.26, base_w=0.20, thickness=0.055,
                  sweep_amt=0.14, m_base=None, m_glow=None):
    """
    Broad, swept shark-fin / crystalline dragon crest blade (triangular faceted fin, NOT a skinny cone!).
    out_dir = direction away from body; sweep_dir = direction along spine toward tail (sweeps tip back!).
    """
    o = Vector(out_dir).normalized()
    sw = Vector(sweep_dir).normalized()
    side = o.cross(sw)
    if side.length < 1e-4:
        side = o.cross(Vector((1, 0, 0)))
    side.normalize()
    sw = side.cross(o).normalized()

    bp = Vector(base_pos)
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    # Broad diamond base embedded into scales, curving sharply along sweep_dir to a razor tip
    p_front = bm.verts.new(bp - sw * (base_w * 0.55) - o * 0.03)
    p_back = bm.verts.new(bp + sw * (base_w * 0.55) - o * 0.03)
    p_sl = bm.verts.new(bp + side * (thickness * 0.65) + o * 0.01)
    p_sr = bm.verts.new(bp - side * (thickness * 0.65) + o * 0.01)

    # Mid-blade ridge (dark base transitions to glowing purple outer blade)
    mid_c = bp + o * (length * 0.48) + sw * (sweep_amt * 0.40)
    m_front = bm.verts.new(mid_c - sw * (base_w * 0.24))
    m_back = bm.verts.new(mid_c + sw * (base_w * 0.28))
    m_sl = bm.verts.new(mid_c + side * (thickness * 0.36))
    m_sr = bm.verts.new(mid_c - side * (thickness * 0.36))

    tip = bm.verts.new(bp + o * length + sw * sweep_amt)

    base_ring = [p_front, p_sl, p_back, p_sr]
    mid_ring = [m_front, m_sl, m_back, m_sr]

    for i in range(4):
        inext = (i + 1) % 4
        f0 = bm.faces.new((base_ring[i], base_ring[inext], mid_ring[inext], mid_ring[i]))
        f0.material_index = 0
        f1 = bm.faces.new((mid_ring[i], mid_ring[inext], tip))
        f1.material_index = 1

    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(m_base)
    obj.data.materials.append(m_glow)
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def add_curved_horn(name, pts, widths, thicknesses, up_hint, m_outer, m_glow):
    """Multi-segment swept curved angular crystal dragon horn (flat-shaded diamond cross-section)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    P = [Vector(p) for p in pts]
    u_ref = Vector(up_hint).normalized()
    rings = []
    for i in range(len(P) - 1):
        d = (P[i + 1] - P[i]).normalized()
        side = d.cross(u_ref)
        if side.length < 1e-4:
            side = d.cross(Vector((1, 0, 0)))
        side.normalize()
        up = side.cross(d).normalized()
        w, th = widths[i], thicknesses[i]
        rings.append([
            bm.verts.new(P[i] + up * w),
            bm.verts.new(P[i] + side * th),
            bm.verts.new(P[i] - up * (w * 0.7)),
            bm.verts.new(P[i] - side * th),
        ])
    tip = bm.verts.new(P[-1])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            f = bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
            # Glowing neon purple ONLY along upper crest ridge & tip; dark carapace on sides/base!
            f.material_index = 1 if (i >= len(rings) - 1 or s == 0) else 0
    for s in range(4):
        sn = (s + 1) % 4
        f = bm.faces.new((rings[-1][s], rings[-1][sn], tip))
        f.material_index = 1

    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(m_outer)
    obj.data.materials.append(m_glow)
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def build_leviathan_v2():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Rich Saturated Reference Palette (deep royal electric purple, NO washed-out lilac!)
    m_dorsal = make_mat("lev_dorsal", 0x261842, roughness=0.56, metallic=0.14)
    m_dorsal_d = make_mat("lev_dorsal_d", 0x180e2c, roughness=0.62, metallic=0.16)
    m_belly = make_mat("lev_belly", 0x766e96, roughness=0.56, metallic=0.06)
    m_cryst_d = make_mat("lev_cryst_d", 0x45108c, roughness=0.28, metallic=0.18, emission_hex=0x520eb0, emission_strength=0.32)
    m_cryst_g = make_mat("lev_cryst_g", 0x7814f5, roughness=0.20, metallic=0.12, emission_hex=0x8214ff, emission_strength=0.68)
    m_gem = make_mat("lev_gem", 0xaa20ff, roughness=0.14, metallic=0.08, emission_hex=0xb824ff, emission_strength=1.18)

    # =========================================================================
    # 1. COILED BASE + UPTURNED TAIL + S-ARCHED STRIKING NECK
    # =========================================================================
    # Oriented with -Y = FRONT (+Z in Three.js), +X = RIGHT (where the curling tail rises!)
    ctrl_pts = [
        # Upturned Curling Tail Fin prominently arching high & inward on the RIGHT (+X)!
        ( 0.64,  0.04, 0.66),  # sharp curved tail tip curling slightly inward
        ( 0.88,  0.08, 0.44),  # bold outer crescent of tail
        ( 0.84,  0.14, 0.18),  # tail sweep down into coil
        # Wide heavy coiled base loop resting flat on pedestal
        ( 0.50,  0.34, 0.15),
        (-0.02,  0.38, 0.16),
        (-0.44,  0.22, 0.17),
        (-0.50, -0.14, 0.17),
        (-0.18, -0.42, 0.18),
        ( 0.28, -0.36, 0.18),
        ( 0.42, -0.06, 0.24),
        # Muscular S-curved rising neck arching back, high, then striking sharply forward (-Y)
        ( 0.18,  0.14, 0.42),
        ( 0.06,  0.24, 0.68),
        ( 0.02,  0.16, 0.94),
        ( 0.00, -0.06, 1.08),
        ( 0.00, -0.30, 0.98),
        ( 0.00, -0.42, 0.86),  # neck attaches to downward-angled striking dragon head
    ]
    ctrl_r = [
        0.020, 0.075, 0.120,
        0.165, 0.195, 0.205, 0.212, 0.218, 0.210, 0.195,
        0.180, 0.175, 0.170, 0.162, 0.148, 0.130,
    ]

    raw_pts = catmull_rom(ctrl_pts, samples_per_seg=2)
    raw_r = []
    for i in range(len(ctrl_r) - 1):
        for s in range(2):
            t = s / 2.0
            raw_r.append(ctrl_r[i] * (1 - t) + ctrl_r[i + 1] * t)
    raw_r.append(ctrl_r[-1])
    n_rings = len(raw_pts)

    mesh = bpy.data.meshes.new("leviathan_body")
    bm = bmesh.new()
    rng = random.Random(77)

    # Sculpted 8-sided angular reptile cross-section (sharp dorsal keel + flat segmented belly)
    profile = [
        ( 0.00,  1.15),  # 0: dorsal keel
        ( 0.70,  0.75),  # 1: upper-right
        ( 1.08,  0.06),  # 2: mid-right flank
        ( 0.74, -0.64),  # 3: lower-right belly edge
        ( 0.00, -0.82),  # 4: belly center
        (-0.74, -0.64),  # 5: lower-left belly edge
        (-1.08,  0.06),  # 6: mid-left flank
        (-0.70,  0.75),  # 7: upper-left
    ]

    rings = []
    ring_frames = []
    for i in range(n_rings):
        p = raw_pts[i]
        r = raw_r[i]
        tang = (raw_pts[min(n_rings - 1, i + 1)] - raw_pts[max(0, i - 1)]).normalized()

        if i < 18:
            out_xy = Vector((p.x, p.y, 0.0))
            if out_xy.length > 0.05:
                out_xy.normalize()
            up_hint = (Vector((0, 0, 1.0)) + out_xy * 0.25).normalized()
        else:
            t_n = min(1.0, (i - 18) / float(max(1, n_rings - 19)))
            up_hint = Vector((0.0, (1.0 - t_n) * 0.96 + 0.14, 0.30 + t_n * 0.88)).normalized()

        side = tang.cross(up_hint)
        side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
        up = side.cross(tang).normalized()
        ring_frames.append((p, tang, side, up, r))

        rv = []
        for s_idx, (su, sv) in enumerate(profile):
            jit = 1.0 + (rng.uniform(-0.04, 0.04) if s_idx not in (0, 4) else 0.0)
            vp = p + side * (su * r * jit) + up * (sv * r * jit)
            if 3 <= i <= 18 and vp.z < 0.01:
                vp.z = 0.01
            rv.append(bm.verts.new(vp))
        rings.append(rv)

    for i in range(n_rings - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(8):
            sn = (s + 1) % 8
            if s in (3, 4, 5):
                mi = 2  # lighter lavender-slate belly (clearly visible along inner S-curve!)
            elif (i + s) % 3 == 0:
                mi = 1
            else:
                mi = 0
            if (i + s) % 2 == 0:
                f1 = bm.faces.new((ra[s], ra[sn], rb[sn]))
                f2 = bm.faces.new((ra[s], rb[sn], rb[s]))
            else:
                f1 = bm.faces.new((ra[s], ra[sn], rb[s]))
                f2 = bm.faces.new((ra[sn], rb[sn], rb[s]))
            f1.material_index = mi
            f2.material_index = mi

    ct0 = bm.verts.new(raw_pts[0] + Vector((-0.10, -0.02, 0.08)))
    ct1 = bm.verts.new(raw_pts[-1])
    for s in range(8):
        sn = (s + 1) % 8
        bm.faces.new((rings[0][sn], rings[0][s], ct0)).material_index = 0
        bm.faces.new((rings[-1][s], rings[-1][sn], ct1)).material_index = 0

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    body_obj = bpy.data.objects.new("leviathan_body", mesh)
    bpy.context.scene.collection.objects.link(body_obj)
    for mm in (m_dorsal, m_dorsal_d, m_belly):
        body_obj.data.materials.append(mm)
    for poly in body_obj.data.polygons:
        poly.use_smooth = False

    # =========================================================================
    # 2. SLEEK ANGULAR CRYSTAL-DRAGON HEAD (Swept-Back Crown Horns + Flush Gem!)
    # =========================================================================
    hp = ring_frames[-1][0]
    fwd = Vector((0.0, -0.86, -0.51)).normalized()
    up_h = Vector((0.0, -0.51, 0.86)).normalized()
    right_h = fwd.cross(up_h).normalized()

    def build_hull(name, v_local, f_idx, mats):
        msh = bpy.data.meshes.new(name)
        b = bmesh.new()
        bv = [b.verts.new(hp + right_h * vx + fwd * vy + up_h * vz) for (vx, vy, vz) in v_local]
        for f in f_idx:
            b.faces.new([bv[k] for k in f])
        bmesh.ops.triangulate(b, faces=list(b.faces))
        b.normal_update()
        b.to_mesh(msh)
        b.free()
        o = bpy.data.objects.new(name, msh)
        bpy.context.scene.collection.objects.link(o)
        for mm in mats:
            o.data.materials.append(mm)
        for poly in o.data.polygons:
            poly.use_smooth = False
        return o

    # Larger, sleeker armored dragon skull tapering sharply forward
    u_verts = [
        ( 0.00, -0.10,  0.19),  # 0 back-top
        ( 0.19, -0.06,  0.09),  # 1 back-ur
        ( 0.20, -0.04, -0.05),  # 2 back-cr
        (-0.20, -0.04, -0.05),  # 3 back-cl
        (-0.19, -0.06,  0.09),  # 4 back-ul
        ( 0.00,  0.18,  0.22),  # 5 forehead apex
        ( 0.16,  0.17,  0.10),  # 6 brow-r
        ( 0.15,  0.21, -0.03),  # 7 jaw-r
        (-0.15,  0.21, -0.03),  # 8 jaw-l
        (-0.16,  0.17,  0.10),  # 9 brow-l
        ( 0.00,  0.42,  0.04),  # 10 snout bridge
        ( 0.07,  0.39, -0.07),  # 11 lip-r
        (-0.07,  0.39, -0.07),  # 12 lip-l
        ( 0.00,  0.45, -0.12),  # 13 hooked beak tip
        ( 0.00,  0.12, -0.06),  # 14 inner palate
    ]
    u_faces = [
        (0, 1, 6, 5), (1, 2, 7, 6), (0, 5, 9, 4), (4, 9, 8, 3),
        (5, 6, 10), (5, 10, 9), (6, 7, 11, 10), (9, 10, 12, 8),
        (10, 11, 13), (10, 13, 12), (11, 12, 13),
        (2, 14, 7), (7, 14, 11), (3, 8, 14), (8, 12, 14), (11, 14, 12),
        (0, 4, 3, 2, 1),
    ]
    build_hull("head_upper", u_verts, u_faces, [m_dorsal])

    # Open Hinged Lower Jaw
    lj_verts = [
        ( 0.13,  0.00, -0.06), ( -0.13,  0.00, -0.06), ( 0.00,  0.02, -0.17),
        ( 0.10,  0.18, -0.19), ( -0.10,  0.18, -0.19), ( 0.00,  0.21, -0.27),
        ( 0.00,  0.35, -0.23),
    ]
    lj_faces = [(0, 3, 5, 2), (1, 2, 5, 4), (3, 6, 5), (4, 5, 6), (0, 1, 4, 3), (3, 4, 6), (0, 2, 1)]
    build_hull("head_jaw", lj_verts, lj_faces, [m_dorsal_d])

    # Flush Faceted Glowing Forehead Diamond Crystal embedded into forehead slope!
    # Forehead slope runs from (0, 0.18, 0.22) down to (0, 0.42, 0.04)
    g_verts = [
        ( 0.00,  0.34,  0.115),  # front tip
        ( 0.052, 0.25,  0.175),  # right
        ( 0.00,  0.15,  0.228),  # top-back tip
        (-0.052, 0.25,  0.175),  # left
        ( 0.00,  0.26,  0.210),  # crisp raised diamond apex
        ( 0.00,  0.24,  0.145),  # embedded base
    ]
    g_faces = [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)]
    build_hull("forehead_gem", g_verts, g_faces, [m_gem])

    # Glowing Violet Inner Mouth Core
    m_verts = [
        ( 0.09,  0.08, -0.07), (-0.09,  0.08, -0.07), ( 0.00,  0.26, -0.12),
        ( 0.07,  0.16, -0.16), (-0.07,  0.16, -0.16), ( 0.00,  0.04, -0.12),
    ]
    m_faces = [(0, 1, 2), (0, 2, 3), (1, 4, 2), (3, 2, 4), (0, 3, 5), (1, 5, 4), (3, 4, 5), (0, 5, 1)]
    build_hull("maw_core", m_verts, m_faces, [m_gem])

    # Swept-Back Curved Crown Horns, Side Brow Blades, Eyes & Fangs!
    for sx in (-1, 1):
        # Primary Swept-Back Curved Crown Horn (sleek, starting behind forehead gem so gem shines clearly!)
        add_curved_horn(
            f"crown_horn_{sx}",
            [
                hp + right_h * (sx * 0.095) + fwd * 0.03 + up_h * 0.16,
                hp + right_h * (sx * 0.135) - fwd * 0.14 + up_h * 0.27,
                hp + right_h * (sx * 0.165) - fwd * 0.34 + up_h * 0.36,
                hp + right_h * (sx * 0.155) - fwd * 0.54 + up_h * 0.43,
            ],
            [0.062, 0.048, 0.028],
            [0.034, 0.025, 0.014],
            up_h,
            m_dorsal,
            m_cryst_g,
        )
        # Secondary Outer Cheek-Crest Horn sweeping cleanly back along jawline
        add_curved_horn(
            f"cheek_horn_{sx}",
            [
                hp + right_h * (sx * 0.16) + fwd * 0.04 + up_h * 0.03,
                hp + right_h * (sx * 0.21) - fwd * 0.14 + up_h * 0.12,
                hp + right_h * (sx * 0.23) - fwd * 0.34 + up_h * 0.20,
            ],
            [0.052, 0.036],
            [0.028, 0.018],
            up_h,
            m_dorsal,
            m_cryst_g,
        )
        # Fierce slanted glowing violet eye-crest
        add_fin_blade(
            f"eye_{sx}",
            hp + right_h * (sx * 0.14) + fwd * 0.18 + up_h * 0.04,
            fwd * 0.72 + right_h * (sx * 0.55) - up_h * 0.20,
            -fwd,
            length=0.11, base_w=0.065, thickness=0.035, sweep_amt=0.05,
            m_base=m_cryst_g, m_glow=m_gem,
        )
        # Sharp hooked upper fang blades
        add_fin_blade(
            f"ufang_{sx}",
            hp + right_h * (sx * 0.09) + fwd * 0.31 - up_h * 0.04,
            -up_h * 0.90 + fwd * 0.30,
            -fwd,
            length=0.16, base_w=0.075, thickness=0.038, sweep_amt=0.04,
            m_base=m_cryst_d, m_glow=m_cryst_g,
        )
        # Glowing jagged lower jaw crystal teeth
        add_fin_blade(
            f"lfang_{sx}",
            hp + right_h * (sx * 0.08) + fwd * 0.22 - up_h * 0.16,
            up_h * 0.85 + fwd * 0.40,
            -fwd,
            length=0.13, base_w=0.075, thickness=0.035, sweep_amt=0.03,
            m_base=m_cryst_g, m_glow=m_gem,
        )

    # =========================================================================
    # 3. BROAD SWEPT CRYSTAL DORSAL FINS, TAIL BARBS & CHUNKY COIL CRYSTALS
    # =========================================================================
    # Broad swept-back shark-fin crystal crests running continuously down the S-arched neck!
    for idx in range(18, n_rings - 2):
        if idx % 2 == 0 or idx >= n_rings - 7:
            p, tang, side, up, r = ring_frames[idx]
            t_prog = (idx - 18) / float(max(1, n_rings - 20))
            fin_len = 0.22 + 0.06 * math.sin(t_prog * math.pi)
            add_fin_blade(
                f"dfin_{idx}",
                p + up * (r * 0.85),
                up,
                -tang,
                length=fin_len,
                base_w=0.22,
                thickness=0.056,
                sweep_amt=0.20,
                m_base=m_cryst_d,
                m_glow=m_cryst_g,
            )

    # Upturned Curling Tail Fin Barbs (bold glowing purple blades fanning along outer curve!)
    for idx in range(1, 7):
        p, tang, side, up, r = ring_frames[idx]
        out_dir = (Vector((p.x, p.y, 0.10)).normalized() * 0.88 + up * 0.38).normalized()
        add_fin_blade(
            f"tfin_{idx}",
            p + out_dir * (r * 0.52),
            out_dir,
            -tang,
            length=0.17 + (6 - idx) * 0.012,
            base_w=0.14,
            thickness=0.046,
            sweep_amt=0.11,
            m_base=m_cryst_d,
            m_glow=m_cryst_g,
        )

    # Chunky Pyramidal Glowing Crystal Shards nestled around the coiled base!
    for idx in range(7, 19, 2):
        p, tang, side, up, r = ring_frames[idx]
        rad = Vector((p.x, p.y, 0.0))
        rad = rad.normalized() if rad.length > 0.05 else side
        if idx % 4 == 0:
            sp_dir = (rad * 0.65 + Vector((0, 0, 0.76))).normalized()
        else:
            sp_dir = (rad * 0.90 + Vector((0, 0, 0.44))).normalized()
        add_fin_blade(
            f"cshard_{idx}",
            p + sp_dir * (r * 0.72),
            sp_dir,
            -tang,
            length=0.22,
            base_w=0.16,
            thickness=0.10,
            sweep_amt=0.06,
            m_base=m_cryst_d,
            m_glow=m_cryst_g,
        )

    # =========================================================================
    # 4. NORMALIZE & EXPORT COMPACT .GLB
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
    scale = 1.50 / h
    cx, cy, cz = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5, mn.z
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * scale, (o.location.y - cy) * scale, (o.location.z - cz) * scale))
        o.scale = o.scale * scale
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
    print(f"[SCULPT V2 GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes)")

    # =========================================================================
    # 5. RENDER PREVIEW FROM EXACT REFERENCE 3/4 ANGLE (Showing Head + Tail!)
    # =========================================================================
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 800
    scene.render.resolution_y = 500
    scene.render.filepath = PREVIEW_PNG

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.018, 0.032, 1.0)
        bg.inputs["Strength"].default_value = 0.7

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.72, depth=0.07, location=(0, 0, -0.035))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-2.0, -3.2, 2.8), 160, (0.95, 0.90, 1.0), (0.85, 0.0, -0.55))
    add_light("rim", "AREA", (2.6, 1.8, 2.6), 140, (0.72, 0.40, 1.0), (1.0, 0.0, 2.4))
    add_light("fill", "POINT", (2.2, -2.0, 1.2), 55, (0.65, 0.68, 0.95))

    # Camera framed from front-right 3/4 (matching the reference photo where head faces left and tail curls on right!)
    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("Cam", cam_d)
    cam.location = Vector((2.65, -2.35, 1.60))
    direction = Vector((0.05, 0.0, 0.68)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam

    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW V2] Rendered {PREVIEW_PNG}")


if __name__ == "__main__":
    build_leviathan_v2()
