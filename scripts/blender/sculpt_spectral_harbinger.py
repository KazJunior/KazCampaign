"""
Custom High-Craft Faceted Low-Poly Sculpt v2: Arauto dos Espectros (spectral_harbinger_boss.glb)
Refined via Blender EEVEE multi-angle visual verification in the exact style of Leviatã, Astaroth & Devorador:
- Open-front sculpted pointed Grim-Reaper Cowl/Hood cleanly framing a crisp faceted Ivory Skull
- Deep shadowed face cavity with piercing slanted blazing-cyan Eyes, cheekbones & articulated jagged Jaw
- Swept dark-iron & glowing-cyan Crown Horns emerging cleanly beside the pointed cowl
- Floating tattered abyssal shroud hovering above a tight swirling spectral ectoplasm vortex (no legs!)
- Exposed curved faceted Ivory Ribcage wrapping around a blazing electric-cyan Soul Core diamond
- Massive 3D sculpted dark-iron winged Pauldrons with cyan shoulder jewels & draped grim-reaper sleeves
- Titanic Gothic Crescent Soul Scythe arching high behind/above the head like a sinister halo (unobstructed face!)
- Ornate Gothic Hexagonal Soul-Cage Lantern dangling on faceted iron chains from the clawed left hand
- Asymmetric billowing tattered ghost-cape (deep obsidian outer + luminous spectral cyan-teal inner lining)
- Single joined multi-material flat-shaded GLB (~80-135 KB, ~2k tris).

Orientation convention:
  -Y = FRONT (faces +Z camera in Three.js after export_yup=True)
  +Y = BACK
  +Z = UP    (grounded cleanly at Z = 0.0)
  +X = Character's LEFT (viewer's right from front)
  -X = Character's RIGHT (viewer's left from front)
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "spectral_harbinger_boss.glb"))
PREVIEW_DIR = os.environ.get(
    "HARBINGER_PREVIEW_DIR",
    r"C:\Users\RKHJ\.gemini\antigravity\brain\806c3324-4111-4a4d-adf2-0f93bc09c8dd\scratch",
)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.50, metallic=0.15, emission_hex=None, emission_strength=0.0):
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


def ellipse_ring(center, rx, ry, n=8, rot_x=0.0, rot_y=0.0, rot_z=0.0, front_peak=1.0, diamond=False, wave_amp=0.0, wave_freq=3, wave_phase=0.0):
    c = Vector(center)
    R = Euler((rot_x, rot_y, rot_z), "XYZ").to_matrix()
    pts = []
    for k in range(n):
        ang = (2.0 * math.pi * k) / n
        w = 1.0 + wave_amp * math.sin(ang * wave_freq + wave_phase)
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


def add_ribbon_wisp(name, pts, widths, thicks, mats, base_mi=2, glow_mi=7):
    """Twisted angular faceted spectral wisp / ghost flame ribbon."""
    bm = bmesh.new()
    P = [Vector(p) for p in pts]
    rings = []
    for i in range(len(P) - 1):
        d = (P[i + 1] - P[i]).normalized()
        rad = Vector((P[i].x, P[i].y, 0.0))
        if rad.length < 1e-4:
            rad = Vector((1, 0, 0))
        else:
            rad.normalize()
        side = d.cross(rad)
        if side.length < 1e-4:
            side = d.cross(Vector((0, 0, 1)))
        side.normalize()
        out = side.cross(d).normalized()
        w, th = widths[i], thicks[i]
        rings.append([
            bm.verts.new(P[i] + side * w),
            bm.verts.new(P[i] + out * th),
            bm.verts.new(P[i] - side * w),
            bm.verts.new(P[i] - out * th),
        ])
    tip = bm.verts.new(P[-1])
    # Tapered start cap
    v_start = bm.verts.new(P[0] - (P[1] - P[0]).normalized() * 0.04)
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((rings[0][sn], rings[0][s], v_start)).material_index = base_mi
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        mi = glow_mi if i >= len(rings) - 2 else base_mi
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi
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


def add_open_hood(name, mats, outer_mi=0, inner_mi=1, trim_mi=2):
    """
    Sculpts a true OPEN-FRONT pointed Grim-Reaper Cowl/Hood!
    Wraps around the left, back, top, and right of the head while leaving the
    front opening (-Y) completely unobstructed so the skull & blazing eyes shine!
    """
    bm = bmesh.new()
    # Profile arcs going from front-right (-X, -Y) around back (+Y) to front-left (+X, -Y)
    # Using angles in XY where -pi/2 is straight front (-Y), +pi/2 is straight back (+Y):
    # Open front gap spans roughly [-0.72*pi .. -0.28*pi] (centered on -pi/2)!
    # So the hood arc goes from ang_start = -0.24*pi (front-left edge) around +pi/2 (back) to ang_end = +1.24*pi (front-right edge).
    n_arc = 9
    # (z, y_off, rx, ry, gap_half_rad, thick)
    # As z rises, the hood arches over the top and closes forward into a fierce overhanging brow!
    layers = [
        (1.24,  0.02, 0.175, 0.165, 0.24 * math.pi, 0.028),  # 0: draped collar neck base
        (1.36,  0.01, 0.198, 0.195, 0.26 * math.pi, 0.030),  # 1: wide cheek cowl
        (1.48, -0.01, 0.195, 0.210, 0.23 * math.pi, 0.032),  # 2: temple & brow flare
        (1.58, -0.01, 0.145, 0.195, 0.12 * math.pi, 0.030),  # 3: overhanging forehead arch!
        (1.65,  0.06, 0.082, 0.145, 0.04 * math.pi, 0.024),  # 4: upper crown slope
        (1.67,  0.19, 0.036, 0.068, 0.01 * math.pi, 0.018),  # 5: swept-back reaper hood tail
    ]

    outer_grid = []
    inner_grid = []
    for li, (lz, ly, rx, ry, gap, th) in enumerate(layers):
        a_start = -0.5 * math.pi + gap
        a_end   =  1.5 * math.pi - gap
        o_row, i_row = [], []
        for k in range(n_arc):
            u = k / float(n_arc - 1)
            ang = a_start + (a_end - a_start) * u
            ca, sa = math.cos(ang), math.sin(ang)
            # Crisp angular ridge down the back-center spine
            ridge = 1.08 if abs(u - 0.5) < 0.08 else 1.0
            ox = ca * rx * ridge
            oy = ly + sa * ry * ridge
            # Pull front brow overhang slightly forward & down at layer 3
            oz = lz
            if li == 3 and (k == 0 or k == n_arc - 1):
                oy -= 0.045
                oz -= 0.020
            if li == 2 and (k == 0 or k == n_arc - 1):
                oy -= 0.030
            # Inner surface inset toward head center
            ix = ca * max(0.015, rx - th)
            iy = ly + sa * max(0.015, ry - th)
            iz = oz - (0.018 if li >= 3 else 0.0)
            o_row.append(bm.verts.new(Vector((ox, oy, oz))))
            i_row.append(bm.verts.new(Vector((ix, iy, iz))))
        outer_grid.append(o_row)
        inner_grid.append(i_row)

    # Outer & inner hood shells
    for r in range(len(layers) - 1):
        for c in range(n_arc - 1):
            fo = bm.faces.new((outer_grid[r][c], outer_grid[r][c + 1], outer_grid[r + 1][c + 1], outer_grid[r + 1][c]))
            fo.material_index = outer_mi if (r + c) % 2 == 0 else inner_mi
            fi = bm.faces.new((inner_grid[r][c], inner_grid[r + 1][c], inner_grid[r + 1][c + 1], inner_grid[r][c + 1]))
            fi.material_index = inner_mi

    # Stitch crisp beveled front cowl rim edges (left & right vertical opening) with glowing teal trim!
    for r in range(len(layers) - 1):
        bm.faces.new((outer_grid[r][0], outer_grid[r + 1][0], inner_grid[r + 1][0], inner_grid[r][0])).material_index = trim_mi
        bm.faces.new((outer_grid[r][-1], inner_grid[r][-1], inner_grid[r + 1][-1], outer_grid[r + 1][-1])).material_index = trim_mi

    # Close the overhanging front brow bridge between left & right of layers 3..5
    for r in range(3, len(layers) - 1):
        bm.faces.new((outer_grid[r][0], outer_grid[r][-1], outer_grid[r + 1][-1], outer_grid[r + 1][0])).material_index = outer_mi
        bm.faces.new((inner_grid[r][-1], inner_grid[r][0], inner_grid[r + 1][0], inner_grid[r + 1][-1])).material_index = inner_mi
    # Front underside lip of the overhanging brow (layer 3)
    bm.faces.new((outer_grid[3][0], inner_grid[3][0], inner_grid[3][-1], outer_grid[3][-1])).material_index = trim_mi

    # Pointed swept-back hood tip cap
    v_tip = bm.verts.new(Vector((0.0, 0.30, 1.62)))
    for c in range(n_arc - 1):
        bm.faces.new((outer_grid[-1][c], outer_grid[-1][c + 1], v_tip)).material_index = outer_mi
    bm.faces.new((outer_grid[-1][-1], outer_grid[-1][0], v_tip)).material_index = outer_mi

    # Bottom collar rim closure
    for c in range(n_arc - 1):
        bm.faces.new((outer_grid[0][c + 1], outer_grid[0][c], inner_grid[0][c], inner_grid[0][c + 1])).material_index = inner_mi

    return link_flat(name, bm, mats)


def build_spectral_harbinger():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # SATURATED HIGH-CONTRAST SPECTRAL HARBINGER PALETTE (V2)
    # Deep abyssal midnight-indigo robes + forged iron + crisp ivory bone + ELECTRIC CYAN (#00E5FF)!
    # =========================================================================
    m_shroud    = make_mat("shb_shroud",    0x121d33, roughness=0.62, metallic=0.10)   # 0: midnight abyssal shroud
    m_shroud_d  = make_mat("shb_shroud_d",  0x080d1a, roughness=0.72, metallic=0.06)   # 1: deep shadow hollow / dark folds
    m_shroud_in = make_mat("shb_shroud_in", 0x074b68, roughness=0.44, metallic=0.12,
                           emission_hex=0x065c80, emission_strength=0.34)              # 2: luminous spectral teal lining
    m_iron      = make_mat("shb_iron",      0x25324a, roughness=0.36, metallic=0.60)   # 3: forged dark spectral iron
    m_iron_hi   = make_mat("shb_iron_hi",   0x495c80, roughness=0.28, metallic=0.72)   # 4: highlighted beveled steel edges
    m_bone      = make_mat("shb_bone",      0xe6eff5, roughness=0.38, metallic=0.04)   # 5: crisp bright ivory skull & ribs
    m_bone_d    = make_mat("shb_bone_d",    0x8ea4ba, roughness=0.50, metallic=0.04)   # 6: shadowed weathered bone
    m_cyan      = make_mat("shb_cyan",      0x0088cc, roughness=0.20, metallic=0.14,
                           emission_hex=0x00c4ff, emission_strength=0.55)              # 7: rich vivid electric cyan!
    m_cyan_hi   = make_mat("shb_cyan_hi",   0x00b8f0, roughness=0.14, metallic=0.10,
                           emission_hex=0x00e5ff, emission_strength=0.95)              # 8: blazing electric cyan eyes/core/edge!
    m_violet    = make_mat("shb_violet",    0x1e1648, roughness=0.46, metallic=0.14,
                           emission_hex=0x2c1b70, emission_strength=0.24)              # 9: dark abyssal indigo-violet shadow
    mats = [m_shroud, m_shroud_d, m_shroud_in, m_iron, m_iron_hi, m_bone, m_bone_d, m_cyan, m_cyan_hi, m_violet]

    # =========================================================================
    # 1. TIGHT SWIRLING SPECTRAL VORTEX BASE & FLOATING TATTERED SHROUD (NO LEGS!)
    # =========================================================================
    # Cohesive flaring ectoplasm vortex pedestal tapering upward into a ghostly spiral tail!
    vortex_rings = [
        ellipse_ring(( 0.00,  0.02, 0.00), 0.30, 0.28, n=10, rot_z=0.0, wave_amp=0.10, wave_freq=5),
        ellipse_ring(( 0.02,  0.03, 0.09), 0.24, 0.22, n=10, rot_z=0.35, wave_amp=0.12, wave_freq=5),
        ellipse_ring(( 0.04,  0.05, 0.20), 0.20, 0.18, n=10, rot_z=0.80, wave_amp=0.10, wave_freq=5),
        ellipse_ring(( 0.01,  0.02, 0.36), 0.23, 0.19, n=10, rot_z=1.20, wave_amp=0.08, wave_freq=5),
        ellipse_ring((-0.01,  0.00, 0.56), 0.21, 0.17, n=10, rot_z=1.50),
        ellipse_ring(( 0.00, -0.01, 0.78), 0.15, 0.13, n=10),
    ]
    def vortex_mat(i, s):
        if i == 0:
            return 7 if s % 2 == 0 else 2
        if i == 1:
            return 2 if s % 2 == 0 else 0
        if i == 2:
            return 0 if s % 2 == 0 else 2
        return 1 if (i + s) % 3 == 0 else 0
    add_loft("ghost_vortex", vortex_rings, mats, face_mat_fn=vortex_mat)

    # 3 Sleek Swirling Ectoplasm Flame Ribbons hugging closely & curving UPWARD from the vortex base!
    for k in range(3):
        base_ang = k * (2.0 * math.pi / 3.0) + 0.90
        wisp_pts, wisp_w, wisp_t = [], [], []
        n_steps = 8
        for st in range(n_steps):
            t = st / float(n_steps - 1)
            ang = base_ang + t * 2.10
            rad = (0.28 - 0.06 * t) * (1.0 + 0.12 * math.sin(t * math.pi))
            z = 0.04 + (t ** 1.15) * (0.58 + 0.08 * (k % 2))
            wisp_pts.append((math.cos(ang) * rad, math.sin(ang) * rad, z))
            wisp_w.append(0.042 * (1.0 - 0.72 * t) + 0.008)
            wisp_t.append(0.018 * (1.0 - 0.68 * t) + 0.005)
        add_ribbon_wisp(
            f"base_wisp_{k}",
            wisp_pts,
            wisp_w[:-1],
            wisp_t[:-1],
            mats,
            base_mi=2 if k != 1 else 9,
            glow_mi=8 if k != 1 else 7,
        )

    # Jagged Tattered Floating Skirt Panels draping down over the spectral vortex!
    n_tatters = 8
    rng = random.Random(15)
    for k in range(n_tatters):
        a0 = (2.0 * math.pi * k) / n_tatters - 0.15
        a1 = a0 + (2.0 * math.pi / n_tatters) * 0.85
        amid = 0.5 * (a0 + a1)
        if abs(math.cos(amid)) < 0.22 and math.sin(amid) < -0.8:
            continue
        r_top = 0.180
        r_tip = 0.30 + rng.uniform(-0.03, 0.06)
        z_tip = 0.18 + (0.14 if k % 2 == 0 else 0.02) + rng.uniform(-0.03, 0.04)
        p_l = (math.cos(a0) * r_top, math.sin(a0) * r_top, 0.78)
        p_r = (math.cos(a1) * r_top, math.sin(a1) * r_top, 0.78)
        p_t = (math.cos(amid + 0.18) * r_tip, math.sin(amid + 0.18) * r_tip, z_tip)
        out_dir = (math.cos(amid), math.sin(amid), 0.12)
        add_plate_shard(
            f"tatter_{k}", p_l, p_r, p_t, out_dir,
            thick=0.026, mats=mats, mi=0 if k % 2 == 0 else 1, mid_bulge=0.024,
        )

    # =========================================================================
    # 2. EXPOSED SCULPTED IVORY RIB-CAGE, HOLLOW CHEST & BLAZING SOUL CORE!
    # =========================================================================
    spine_rings = [
        ellipse_ring((0, 0.04, 0.76), 0.065, 0.060, n=6),
        ellipse_ring((0, 0.05, 0.96), 0.075, 0.068, n=6),
        ellipse_ring((0, 0.05, 1.16), 0.095, 0.082, n=6),
        ellipse_ring((0, 0.03, 1.30), 0.082, 0.074, n=6),
    ]
    add_loft("spine_core", spine_rings, mats, mat_per_ring=[1, 6, 1])

    back_torso_rings = [
        ellipse_ring((0, 0.05, 0.78), 0.15, 0.11, n=8, diamond=True),
        ellipse_ring((0, 0.06, 0.98), 0.22, 0.14, n=8, diamond=True),
        ellipse_ring((0, 0.05, 1.18), 0.27, 0.15, n=8, diamond=True),
        ellipse_ring((0, 0.03, 1.30), 0.21, 0.13, n=8, diamond=True),
    ]
    add_loft("upper_shroud", back_torso_rings, mats, mat_per_ring=[0, 1, 0])

    # Blazing Faceted Diamond Soul Core hovering inside the exposed ribcage!
    add_diamond_gem("soul_core", (0.0, -0.085, 1.07), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.084, 0.076, 0.140, mats, 8)
    add_diamond_gem("soul_core_aura", (0.0, -0.050, 1.07), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.112, 0.050, 0.168, mats, 7)

    # Sculpted Curved Faceted Ivory Bone Ribs wrapping fiercely around the glowing Soul Core!
    rib_specs = [
        (1.20, 1.16, 0.215, -0.178, 0.025),
        (1.10, 1.06, 0.200, -0.184, 0.023),
        (1.00, 0.96, 0.175, -0.170, 0.021),
        (0.91, 0.87, 0.145, -0.144, 0.019),
    ]
    for ri, (zb, zf, wx, dy, th) in enumerate(rib_specs):
        for sx in (-1, 1):
            pts_rib = [
                (sx * 0.05,  0.04, zb),
                (sx * wx,   -0.01, (zb + zf) * 0.5 + 0.02),
                (sx * (wx * 0.82), dy * 0.72, zf + 0.01),
                (sx * (0.068 if ri < 2 else 0.092), dy, zf - 0.02),
            ]
            add_curved_horn(
                f"rib_{ri}_{sx}",
                pts_rib,
                [th, th * 1.05, th * 0.85],
                [th * 0.75, th * 0.80, th * 0.65],
                (0, 0, 1),
                mats, base_mi=6, glow_mi=5,
            )

    # Sharp Armored Clavicle / Sternum Bridge above the soul core
    add_plate_shard("sternum_top", (-0.11, -0.13, 1.24), (0.11, -0.13, 1.24), (0.0, -0.17, 1.13), (0, -1, 0.2), 0.032, mats, 3, 0.018)

    # Heavy Dark-Iron Belt / Soul-Shackle Waist Clasp + Front Loin-Banner!
    belt_rings = [
        ellipse_ring((0, 0.00, 0.75), 0.180, 0.142, n=8, front_peak=1.18),
        ellipse_ring((0, 0.00, 0.83), 0.175, 0.138, n=8, front_peak=1.18),
    ]
    add_loft("waist_shackle", belt_rings, mats, mat_per_ring=[3])
    add_diamond_gem("belt_gem", (0.0, -0.172, 0.79), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.050, 0.035, 0.070, mats, 8)
    for sx in (-1, 1):
        add_plate_shard(
            f"belt_fang_{sx}",
            (sx * 0.04, -0.155, 0.82), (sx * 0.145, -0.11, 0.84),
            (sx * 0.10, -0.165, 0.72), (sx * 0.3, -0.95, 0.0), 0.026, mats, 4, 0.012,
        )
    add_plate_shard("loin_banner", (-0.086, -0.152, 0.77), (0.086, -0.152, 0.77), (0.0, -0.192, 0.25), (0, -1, 0.12), 0.028, mats, 0, 0.022)
    add_plate_shard("loin_trim", (-0.040, -0.168, 0.74), (0.040, -0.168, 0.74), (0.0, -0.202, 0.36), (0, -1, 0.12), 0.016, mats, 7, 0.012)

    # =========================================================================
    # 3. OPEN-FRONT REAPER HOOD, CRISP FACETED SKULL & BLAZING CYAN EYES!
    # =========================================================================
    # True open-front sculpted pointed hood — zero obstruction of face!
    add_open_hood("reaper_hood", mats, outer_mi=0, inner_mi=1, trim_mi=2)

    # Dramatic Pointed Overhanging Brow Peak & Glowing Cyan Hood Rune casting menacing shadow over the skull!
    add_plate_shard(
        "hood_brow_peak",
        (-0.125, -0.150, 1.565), (0.125, -0.150, 1.565),
        (0.0, -0.258, 1.488), (0, -0.35, 0.94), 0.032, mats, 0, 0.022,
    )
    add_diamond_gem("hood_rune", (0.0, -0.218, 1.535), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.020, 0.016, 0.038, mats, 8)

    # Fierce Angular Lich/Reaper Ivory Skull (gaunt sculpted cheekbones, sharp brow, sinister jaw!)
    skull_v = [
        ( 0.00,  0.01, 1.535),  # 0 top-back
        ( 0.092, -0.02, 1.485), # 1 temple-L
        (-0.092, -0.02, 1.485), # 2 temple-R
        ( 0.00, -0.145, 1.500), # 3 forehead center
        ( 0.088, -0.132, 1.472),# 4 sharp brow-L
        (-0.088, -0.132, 1.472),# 5 sharp brow-R
        ( 0.098, -0.130, 1.400),# 6 gaunt sharp cheekbone-L
        (-0.098, -0.130, 1.400),# 7 gaunt sharp cheekbone-R
        ( 0.00, -0.168, 1.418), # 8 sharp nose bridge
        ( 0.052, -0.150, 1.348),# 9 narrow upper-jaw-L
        (-0.052, -0.150, 1.348),# 10 narrow upper-jaw-R
        ( 0.00, -0.166, 1.344), # 11 upper-teeth center
        ( 0.052, -0.03, 1.348), # 12 back-jaw-L
        (-0.052, -0.03, 1.348), # 13 back-jaw-R
    ]
    skull_f = [
        (0, 1, 4, 3), (0, 3, 5, 2),
        (1, 6, 4), (2, 5, 7),
        (3, 4, 8), (3, 8, 5),
        (4, 6, 9, 8), (5, 8, 10, 7),
        (8, 9, 11), (8, 11, 10),
        (6, 12, 9), (7, 10, 13),
        (1, 12, 6), (2, 7, 13),
        (9, 12, 13, 10), (9, 10, 11),
        (0, 2, 13, 12, 1),
    ]
    add_hull("skull_cranium", skull_v, skull_f, mats, 5)

    # Sharp Pointed Skeletal Lower Jaw (weathered pale bone, menacing gothic chin!)
    jaw_v = [
        ( 0.052, -0.055, 1.345), (-0.052, -0.055, 1.345),
        ( 0.042, -0.146, 1.300), (-0.042, -0.146, 1.300),
        ( 0.00,  -0.162, 1.280), ( 0.00,  -0.095, 1.284),
    ]
    jaw_f = [
        (0, 2, 4, 5), (1, 5, 4, 3), (2, 3, 4),
        (0, 1, 3, 2), (0, 5, 1),
    ]
    add_hull("skull_jaw", jaw_v, jaw_f, mats, 6)

    # Deep Dark Sunken Eye Sockets + Fierce Slanted Blazing Cyan Eyes + Dark Sinister Mouth Gap!
    for sx in (-1, 1):
        add_diamond_gem(
            f"eye_socket_{sx}",
            (sx * 0.046, -0.142, 1.434), (1, 0, 0), (0, -1, 0), (0, 0, 1),
            0.039, 0.024, 0.032, mats, 1,
        )
        # Fierce slanted angry V-slit blazing electric cyan wraith eyes!
        add_plate_shard(
            f"eye_glow_{sx}",
            (sx * 0.018, -0.170, 1.425), (sx * 0.076, -0.150, 1.454),
            (sx * 0.052, -0.162, 1.418), (sx * 0.25, -0.96, 0.0), 0.015, mats, 8, 0.008,
        )
    add_diamond_gem("nose_cavity", (0.0, -0.167, 1.384), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.015, 0.016, 0.025, mats, 1)
    # Dark sinister recessed mouth cavity (makes skeletal grin razor-clear!)
    add_diamond_gem("mouth_gap", (0.0, -0.146, 1.326), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.042, 0.022, 0.016, mats, 1)

    # Iconic Swept Spectral Crown Horns bursting cleanly through the sides of the reaper hood!
    for sx in (-1, 1):
        add_curved_horn(
            f"crown_horn_{sx}",
            [
                (sx * 0.140,  0.00, 1.50),
                (sx * 0.240,  0.03, 1.58),
                (sx * 0.275,  0.07, 1.71),
                (sx * 0.220,  0.11, 1.83),
            ],
            [0.044, 0.034, 0.020],
            [0.028, 0.020, 0.011],
            (0, -1, 0),
            mats, base_mi=3, glow_mi=8,
        )
        add_curved_horn(
            f"crown_spike_{sx}",
            [
                (sx * 0.165, 0.05, 1.43),
                (sx * 0.255, 0.11, 1.47),
                (sx * 0.315, 0.17, 1.54),
            ],
            [0.032, 0.020],
            [0.020, 0.012],
            (0, 0, 1),
            mats, base_mi=4, glow_mi=7,
        )

    # =========================================================================
    # 4. MASSIVE 3D SCULPTED WINGED WRAITH PAULDRONS & HIGH COLLAR SPINES
    # =========================================================================
    for sx in (-1, 1):
        p_rings = [
            ellipse_ring((sx * 0.25, 0.01, 1.15), 0.115, 0.128, n=6, rot_y=sx * -0.24),
            ellipse_ring((sx * 0.31, 0.01, 1.26), 0.145, 0.148, n=6, rot_y=sx * -0.34),
            ellipse_ring((sx * 0.36, 0.02, 1.35), 0.095, 0.108, n=6, rot_y=sx * -0.42),
        ]
        add_loft(f"pauldron_dome_{sx}", p_rings, mats, mat_per_ring=[3, 4])

        add_plate_shard(
            f"pauldron_wing_{sx}",
            (sx * 0.24, -0.12, 1.25), (sx * 0.25, 0.13, 1.25),
            (sx * 0.56, 0.05, 1.36), (sx * 0.25, -0.12, 0.96), 0.068, mats, 3, 0.048,
        )
        add_plate_shard(
            f"pauldron_crest_{sx}",
            (sx * 0.19, -0.09, 1.28), (sx * 0.27, 0.11, 1.28),
            (sx * 0.36, 0.06, 1.54), (sx * 0.42, -0.28, 0.86), 0.056, mats, 4, 0.036,
        )
        add_plate_shard(
            f"pauldron_flange_{sx}",
            (sx * 0.28, -0.11, 1.16), (sx * 0.28, 0.12, 1.16),
            (sx * 0.47, 0.02, 1.01), (sx * 0.88, -0.15, 0.42), 0.048, mats, 0, 0.028,
        )
        add_diamond_gem(
            f"pauldron_gem_{sx}",
            (sx * 0.275, -0.128, 1.255), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.026, 0.044, mats, 8,
        )

    # =========================================================================
    # 5. SCULPTED ARMS, DRAPED REAPER SLEEVES & SKELETAL CLAW HANDS
    # =========================================================================
    r_elbow = Vector((-0.40, -0.02, 0.99))
    r_hand  = Vector((-0.48, -0.15, 0.85))
    add_limb_tube(
        "arm_R",
        [(-0.26, 0.00, 1.20), (-0.34, -0.01, 1.09), r_elbow, (-0.45, -0.09, 0.92), r_hand],
        [(0.088, 0.088), (0.080, 0.080), (0.072, 0.076), (0.078, 0.078), (0.052, 0.052)],
        mats, n=6, mat_per_seg=[0, 0, 3, 4],
    )
    add_plate_shard(
        "sleeve_R",
        (-0.35, -0.04, 1.02), (-0.45, -0.11, 0.91),
        (-0.50,  0.03, 0.56), (-0.85, -0.35, 0.2), 0.034, mats, 0, 0.022,
    )
    add_diamond_gem("hand_R", r_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.056, 0.058, 0.054, mats, 5)

    l_elbow = Vector((0.39, -0.02, 1.00))
    l_hand  = Vector((0.47, -0.22, 0.90))
    add_limb_tube(
        "arm_L",
        [(0.26, 0.00, 1.20), (0.34, 0.00, 1.09), l_elbow, (0.43, -0.12, 0.95), l_hand],
        [(0.088, 0.088), (0.080, 0.080), (0.072, 0.076), (0.076, 0.076), (0.050, 0.050)],
        mats, n=6, mat_per_seg=[0, 0, 3, 4],
    )
    add_plate_shard(
        "sleeve_L",
        (0.35, -0.04, 1.02), (0.44, -0.14, 0.95),
        (0.49,  0.02, 0.58), (0.85, -0.35, 0.2), 0.034, mats, 0, 0.022,
    )
    add_diamond_gem("hand_L", l_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.052, 0.054, 0.050, mats, 5)
    for fi, foff in enumerate((-0.026, 0.0, 0.026)):
        add_plate_shard(
            f"lclaw_{fi}",
            l_hand + Vector((foff - 0.012, -0.030, -0.020)),
            l_hand + Vector((foff + 0.012, -0.030, -0.020)),
            l_hand + Vector((foff * 1.15, -0.075, -0.095)),
            (0, -1, 0.2), 0.016, mats, 5, 0.010,
        )

    # =========================================================================
    # 6. TITANIC CRESCENT SOUL SCYTHE (Framing HIGH behind/above the head cleanly!)
    # =========================================================================
    # Positioned slightly back (+Y) and tall so the glowing crescent crowns the boss silhouette
    # WITHOUT ever obstructing the hooded skull, eyes, or crown horns from front views!
    sc_dir  = Vector((-0.18, 0.24, 0.954)).normalized()    # rises tall & sweeps gently backward (+Y)
    sc_side = Vector((0.97, 0.14, 0.0)).normalized()       # crescent arches cleanly behind the head to +X!
    sc_norm = sc_dir.cross(sc_side).normalized()
    sc_side = sc_norm.cross(sc_dir).normalized()

    p_bot  = r_hand - sc_dir * 0.66
    p_mid1 = r_hand - sc_dir * 0.28
    p_mid2 = r_hand + sc_dir * 0.45
    p_top  = r_hand + sc_dir * 0.96   # ~z = 1.77, y = +0.08 (clearly ABOVE & BEHIND the skull!)
    add_limb_tube(
        "scythe_pole",
        [p_bot, p_mid1, r_hand, p_mid2, p_top],
        [(0.026, 0.026), (0.032, 0.032), (0.034, 0.034), (0.036, 0.036), (0.044, 0.044)],
        mats, n=6, mat_per_seg=[4, 3, 3, 4],
    )
    add_plate_shard(
        "scythe_pommel",
        p_bot - sc_side * 0.038, p_bot + sc_side * 0.038,
        p_bot - sc_dir * 0.16, sc_norm, 0.040, mats, 4, 0.018,
    )
    add_diamond_gem("scythe_head_core", p_top, sc_side, sc_norm, sc_dir, 0.066, 0.056, 0.072, mats, 8)
    add_plate_shard(
        "scythe_back_hook",
        p_top - sc_dir * 0.06, p_top + sc_dir * 0.06,
        p_top - sc_side * 0.26 + sc_dir * 0.12, sc_norm, 0.046, mats, 3, 0.022,
    )
    add_plate_shard(
        "scythe_finial",
        p_top - sc_side * 0.05, p_top + sc_side * 0.05,
        p_top + sc_dir * 0.25 + sc_side * 0.06, sc_norm, 0.042, mats, 4, 0.020,
    )

    # Massive Swept Faceted Crescent Scythe Blade arching HIGH above the crown like a reaper's eclipse!
    bm_bl = bmesh.new()
    blade_stations = [
        (0.02,  0.04, 0.092, 0.105, 0.034),
        (0.24,  0.16, 0.088, 0.138, 0.032),
        (0.52,  0.20, 0.078, 0.148, 0.028),
        (0.80,  0.11, 0.062, 0.130, 0.024),
        (1.02, -0.08, 0.042, 0.098, 0.018),
        (1.14, -0.32, 0.022, 0.058, 0.012),
    ]
    bl_centers = [p_top + sc_side * s_off + sc_dir * d_off for (s_off, d_off, _, _, _) in blade_stations]
    bl_rings = []
    for i, (s_off, d_off, sw, ew, th) in enumerate(blade_stations):
        c = bl_centers[i]
        if i == 0:
            tang = (bl_centers[1] - bl_centers[0]).normalized()
        elif i == len(bl_centers) - 1:
            tang = (bl_centers[-1] - bl_centers[-2]).normalized()
        else:
            tang = (bl_centers[i + 1] - bl_centers[i - 1]).normalized()
        out_spine = sc_norm.cross(tang).normalized()
        if i == 0 and out_spine.dot(sc_dir) < 0:
            out_spine = -out_spine
        if i > 0:
            prev_out = (bl_rings[-1][0].co - bl_centers[i - 1]).normalized()
            if out_spine.dot(prev_out) < 0:
                out_spine = -out_spine
        bl_rings.append([
            bm_bl.verts.new(c + out_spine * sw),
            bm_bl.verts.new(c + sc_norm * th),
            bm_bl.verts.new(c - out_spine * ew),
            bm_bl.verts.new(c - sc_norm * th),
        ])
    v_bl_tip = bm_bl.verts.new(p_top + sc_side * 1.15 - sc_dir * 0.56)

    for i in range(len(bl_rings) - 1):
        ra, rb = bl_rings[i], bl_rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            f = bm_bl.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
            if s in (1, 2):
                f.material_index = 7 if i < 2 else 8
            else:
                f.material_index = 3 if i < 2 else (4 if i < 4 else 7)
    for s in range(4):
        sn = (s + 1) % 4
        bm_bl.faces.new((bl_rings[-1][s], bl_rings[-1][sn], v_bl_tip)).material_index = 8
    v_root = bm_bl.verts.new(p_top - sc_side * 0.02)
    for s in range(4):
        sn = (s + 1) % 4
        bm_bl.faces.new((bl_rings[0][sn], bl_rings[0][s], v_root)).material_index = 3
    link_flat("scythe_blade", bm_bl, mats)

    # =========================================================================
    # 7. DANGLING GOTHIC IRON SOUL-CAGE LANTERN (Left Hand +X)
    # =========================================================================
    l_anchor = l_hand + Vector((0.02, -0.05, -0.05))
    lantern_top = l_anchor + Vector((0.03, -0.04, -0.22))
    lantern_ctr = lantern_top + Vector((0.00, 0.00, -0.14))
    lantern_bot = lantern_top + Vector((0.00, 0.00, -0.28))

    n_links = 4
    for lk in range(n_links):
        t0 = lk / float(n_links)
        t1 = (lk + 1) / float(n_links)
        pc = l_anchor.lerp(lantern_top, 0.5 * (t0 + t1))
        if lk % 2 == 0:
            add_diamond_gem(f"chain_{lk}", pc, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.024, 0.012, 0.036, mats, 4)
        else:
            add_diamond_gem(f"chain_{lk}", pc, (0, -1, 0), (1, 0, 0), (0, 0, 1), 0.024, 0.012, 0.036, mats, 3)

    cap_rings = [
        ellipse_ring(lantern_top + Vector((0, 0, -0.02)), 0.118, 0.118, n=6),
        ellipse_ring(lantern_top + Vector((0, 0,  0.04)), 0.072, 0.072, n=6),
        ellipse_ring(lantern_top + Vector((0, 0,  0.085)), 0.018, 0.018, n=6),
    ]
    add_loft("lantern_cap", cap_rings, mats, mat_per_ring=[3, 4])

    base_rings = [
        ellipse_ring(lantern_bot + Vector((0, 0, -0.075)), 0.016, 0.016, n=6),
        ellipse_ring(lantern_bot + Vector((0, 0,  0.015)), 0.105, 0.105, n=6),
        ellipse_ring(lantern_bot + Vector((0, 0,  0.045)), 0.095, 0.095, n=6),
    ]
    add_loft("lantern_base", base_rings, mats, mat_per_ring=[4, 3])

    for bi in range(6):
        ang = (2.0 * math.pi * bi) / 6.0
        bx, by = math.cos(ang), math.sin(ang)
        p0 = lantern_top + Vector((bx * 0.102, by * 0.102, -0.015))
        pm = lantern_ctr + Vector((bx * 0.118, by * 0.118,  0.000))
        p1 = lantern_bot + Vector((bx * 0.092, by * 0.092,  0.030))
        add_limb_tube(f"lantern_bar_{bi}", [p0, pm, p1], [(0.013, 0.013), (0.015, 0.015), (0.013, 0.013)], mats, n=4, mat_per_seg=[4, 3])

    add_diamond_gem("lantern_soul", lantern_ctr, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.070, 0.070, 0.100, mats, 8)
    add_ribbon_wisp(
        "lantern_wisp",
        [
            lantern_ctr + Vector((0.0, 0.0, 0.06)),
            lantern_ctr + Vector((0.06, -0.03, 0.18)),
            lantern_ctr + Vector((0.12,  0.02, 0.30)),
            lantern_ctr + Vector((0.15,  0.06, 0.42)),
        ],
        [0.030, 0.024, 0.014],
        [0.016, 0.012, 0.007],
        mats, base_mi=7, glow_mi=8,
    )

    # =========================================================================
    # 8. ASYMMETRIC BILLOWING TATTERED SPECTRAL CAPE (Organic Wind-Swept Folds!)
    # =========================================================================
    bm_c = bmesh.new()
    rows_spec = [
        (1.29, 0.14, -0.25, 0.25, 0.018),
        (1.04, 0.22, -0.34, 0.42, 0.038),
        (0.74, 0.30, -0.44, 0.58, 0.052),
        (0.42, 0.38, -0.48, 0.72, 0.060),
        (0.18, 0.44, -0.42, 0.78, 0.055),
    ]
    hem_dz = [0.04, 0.19, -0.07, 0.16, -0.09, 0.15, -0.05]
    n_cols = 7
    front_grid, back_grid = [], []
    thick_c = 0.026
    for r_idx, (rz, ry, xmin, xmax, wamp) in enumerate(rows_spec):
        fg_row, bg_row = [], []
        for c_idx in range(n_cols):
            u = c_idx / float(n_cols - 1)
            x = xmin + (xmax - xmin) * u
            # Smooth asymmetric wind-billow (no central crease!)
            fold = math.sin(u * math.pi * 2.1 + r_idx * 0.42 + 0.35) * wamp
            bow = 0.065 * (1.0 - (2.0 * u - 1.0) ** 2)  # gently arches outward in the middle
            y = ry + fold + bow
            z = rz + (hem_dz[c_idx] if r_idx == len(rows_spec) - 1 else 0.0)
            fg_row.append(bm_c.verts.new(Vector((x, y - thick_c * 0.5, z))))
            bg_row.append(bm_c.verts.new(Vector((x, y + thick_c * 0.5, z))))
        front_grid.append(fg_row)
        back_grid.append(bg_row)

    for r in range(len(rows_spec) - 1):
        for c in range(n_cols - 1):
            fi = bm_c.faces.new((front_grid[r][c], front_grid[r + 1][c], front_grid[r + 1][c + 1], front_grid[r][c + 1]))
            fi.material_index = 7 if r == len(rows_spec) - 2 else 2
            fo = bm_c.faces.new((back_grid[r][c], back_grid[r][c + 1], back_grid[r + 1][c + 1], back_grid[r + 1][c]))
            fo.material_index = 0 if (r + c) % 2 == 0 else 1

    for r in range(len(rows_spec) - 1):
        bm_c.faces.new((front_grid[r][0], back_grid[r][0], back_grid[r + 1][0], front_grid[r + 1][0])).material_index = 2
        bm_c.faces.new((front_grid[r][-1], front_grid[r + 1][-1], back_grid[r + 1][-1], back_grid[r][-1])).material_index = 2
    for c in range(n_cols - 1):
        bm_c.faces.new((front_grid[-1][c], back_grid[-1][c], back_grid[-1][c + 1], front_grid[-1][c + 1])).material_index = 7
    link_flat("spectral_cape", bm_c, mats)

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
    hero.name = "spectral_harbinger_boss"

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
    print(f"[SPECTRAL HARBINGER V2 GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    # =========================================================================
    # 10. RENDER MULTI-ANGLE EEVEE PREVIEWS (Including Close-up Front!)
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
        bg.inputs["Color"].default_value = (0.012, 0.018, 0.032, 1.0)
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

    add_light("key", "AREA", (-1.8, -3.4, 2.8), 185, (0.90, 0.96, 1.0), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.4, 1.8, 2.6), 150, (0.18, 0.88, 1.0), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 70, (0.62, 0.76, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 44
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_harbinger_v3_front34.png", Vector((0.75, -3.15, 1.38)), Vector((0.0, 0.0, 0.80))),
        ("preview_harbinger_v3_left34.png",  Vector((-1.90, -2.55, 1.35)), Vector((0.0, 0.0, 0.80))),
        ("preview_harbinger_v3_back.png",    Vector((0.75,  3.10, 1.45)), Vector((0.0, 0.0, 0.80))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW V2] Rendered {out_png}")


if __name__ == "__main__":
    build_spectral_harbinger()
