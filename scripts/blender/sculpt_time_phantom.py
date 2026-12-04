"""
Custom High-Craft Faceted Low-Poly Sculpt: Fantasma do Tempo (time_phantom_boss.glb)
Crafted in the same faceted low-poly boss aesthetic as Leviatã, Astaroth, Devorador, Arauto, Vulcanus & Arquimago:
- Floating Chrono-Wraith hovering over a grounded Clockwork Brass Gear-Seal & cerulean temporal vortex (no legs)
- Ornate Faceted Golden Hourglass Torso with blazing cyan time-sand core & 4 gilded brass cage pillars
- Open-front pointed midnight-cerulean Chrono-Cowl framing a dark void visage with blazing crimson clockwork eyes
- Giant Faceted Golden Roman Clock-Dial Halo behind the head & shoulders (+Y) with 12 cyan hour-ticks & crossed hands
- Layered gilded clockwork pauldrons, flowing tattered paradox veil cape & draped phantom sleeves
- Twin Asymmetric Clock-Hand Weapons:
    - Right Hand (-X): Long slender Golden Minute-Hand Blade with gear crossguard
    - Left Hand (+X): Broad ornate Cerulean-Crystal Hour-Hand Blade
- Single joined multi-material flat-shaded GLB (~100-150 KB, ~1.9k tris).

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
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "time_phantom_boss.glb"))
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


def add_faceted_ring(name, center, major_r, minor_r, segs=16, rot=(0, 0, 0), mats=None, mi=0):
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


def add_beveled_block(name, center, sx, sy, sz, rot=(0, 0, 0), bevel=0.012, mats=None, mi=0):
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


def add_open_chrono_hood(name, mats, outer_mi=0, inner_mi=1, trim_mi=3):
    """Open-front pointed gilded chrono-cowl cleanly framing the shadowed void visage & crimson eyes!"""
    bm = bmesh.new()
    n_arc = 9
    layers = [
        (1.18,  0.02, 0.165, 0.160, 0.24 * math.pi, 0.026),
        (1.30,  0.01, 0.188, 0.188, 0.26 * math.pi, 0.028),
        (1.42, -0.01, 0.182, 0.200, 0.23 * math.pi, 0.030),
        (1.52, -0.01, 0.138, 0.185, 0.12 * math.pi, 0.028),
        (1.59,  0.06, 0.078, 0.138, 0.04 * math.pi, 0.022),
        (1.62,  0.19, 0.034, 0.064, 0.01 * math.pi, 0.016),
    ]
    outer_grid, inner_grid = [], []
    for li, (lz, ly, rx, ry, gap, th) in enumerate(layers):
        a_start = -0.5 * math.pi + gap
        a_end   =  1.5 * math.pi - gap
        o_row, i_row = [], []
        for k in range(n_arc):
            u = k / float(n_arc - 1)
            ang = a_start + (a_end - a_start) * u
            ca, sa = math.cos(ang), math.sin(ang)
            ridge = 1.08 if abs(u - 0.5) < 0.08 else 1.0
            ox, oy, oz = ca * rx * ridge, ly + sa * ry * ridge, lz
            if li == 3 and (k == 0 or k == n_arc - 1):
                oy -= 0.042
                oz -= 0.018
            ix, iy = ca * max(0.015, rx - th), ly + sa * max(0.015, ry - th)
            iz = oz - (0.016 if li >= 3 else 0.0)
            o_row.append(bm.verts.new(Vector((ox, oy, oz))))
            i_row.append(bm.verts.new(Vector((ix, iy, iz))))
        outer_grid.append(o_row)
        inner_grid.append(i_row)

    for r in range(len(layers) - 1):
        for c in range(n_arc - 1):
            bm.faces.new((outer_grid[r][c], outer_grid[r][c + 1], outer_grid[r + 1][c + 1], outer_grid[r + 1][c])).material_index = outer_mi if (r + c) % 2 == 0 else inner_mi
            bm.faces.new((inner_grid[r][c], inner_grid[r + 1][c], inner_grid[r + 1][c + 1], inner_grid[r][c + 1])).material_index = inner_mi
    for r in range(len(layers) - 1):
        bm.faces.new((outer_grid[r][0], outer_grid[r + 1][0], inner_grid[r + 1][0], inner_grid[r][0])).material_index = trim_mi
        bm.faces.new((outer_grid[r][-1], inner_grid[r][-1], inner_grid[r + 1][-1], outer_grid[r + 1][-1])).material_index = trim_mi
    for r in range(3, len(layers) - 1):
        bm.faces.new((outer_grid[r][0], outer_grid[r][-1], outer_grid[r + 1][-1], outer_grid[r + 1][0])).material_index = outer_mi
        bm.faces.new((inner_grid[r][-1], inner_grid[r][0], inner_grid[r + 1][0], inner_grid[r + 1][-1])).material_index = inner_mi
    bm.faces.new((outer_grid[3][0], inner_grid[3][0], inner_grid[3][-1], outer_grid[3][-1])).material_index = trim_mi
    v_tip = bm.verts.new(Vector((0.0, 0.30, 1.56)))
    for c in range(n_arc - 1):
        bm.faces.new((outer_grid[-1][c], outer_grid[-1][c + 1], v_tip)).material_index = outer_mi
    bm.faces.new((outer_grid[-1][-1], outer_grid[-1][0], v_tip)).material_index = outer_mi
    for c in range(n_arc - 1):
        bm.faces.new((outer_grid[0][c + 1], outer_grid[0][c], inner_grid[0][c], inner_grid[0][c + 1])).material_index = inner_mi
    return link_flat(name, bm, mats)


def build_time_phantom():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # CHRONO-PHANTOM PALETTE (Cerulean Time-Cyan + Clockwork Gold + Crimson Eyes!)
    # =========================================================================
    m_cloak   = make_mat("tp_cloak",   0x0e2a3e, roughness=0.58, metallic=0.14)   # 0: midnight cerulean chrono-cloak
    m_cloak_d = make_mat("tp_cloak_d", 0x07111e, roughness=0.72, metallic=0.10)   # 1: deep abyssal void shadow & face hollow
    m_cloak_i = make_mat("tp_cloak_i", 0x095c78, roughness=0.42, metallic=0.14,
                         emission_hex=0x086c8c, emission_strength=0.34)           # 2: luminous teal inner veil lining
    m_gold    = make_mat("tp_gold",    0xd99b16, roughness=0.26, metallic=0.86)   # 3: antique clockwork brass-gold
    m_gold_hi = make_mat("tp_gold_hi", 0xf8cc46, roughness=0.20, metallic=0.90)   # 4: bright gilded clock-hand bevels
    m_cyan    = make_mat("tp_cyan",    0x0096c7, roughness=0.18, metallic=0.12,
                         emission_hex=0x06b6d4, emission_strength=0.68)           # 5: vivid cerulean time-sand (#06B6D4)
    m_cyan_hi = make_mat("tp_cyan_hi", 0x22d3ee, roughness=0.12, metallic=0.08,
                         emission_hex=0x22d3ee, emission_strength=1.12)           # 6: blazing hourglass core & blade edge
    m_crim    = make_mat("tp_crim",    0xdc2626, roughness=0.16, metallic=0.10,
                         emission_hex=0xff2a2a, emission_strength=1.22)           # 7: fierce midnight crimson eyes & clock-hand!
    mats = [m_cloak, m_cloak_d, m_cloak_i, m_gold, m_gold_hi, m_cyan, m_cyan_hi, m_crim]

    # =========================================================================
    # 1. GROUNDED CLOCKWORK GEAR-SEAL & HOVERING SPECTRAL VORTEX TAIL (NO LEGS!)
    # =========================================================================
    add_faceted_ring("base_clock_ring", (0, 0, 0.022), major_r=0.42, minor_r=0.022, segs=16, mats=mats, mi=3)
    add_faceted_ring("base_cyan_ring",  (0, 0, 0.026), major_r=0.28, minor_r=0.018, segs=12, mats=mats, mi=5)
    # 8 Golden Clockwork Gear Teeth around the grounded seal!
    for k in range(8):
        a = (2.0 * math.pi * k) / 8.0
        add_beveled_block(f"base_tooth_{k}", (math.cos(a) * 0.45, math.sin(a) * 0.45, 0.022), 0.065, 0.048, 0.028, rot=(0, 0, a), bevel=0.005, mats=mats, mi=4)

    # Tapered Ethereal Vortex Tail rising from the gear-seal into the Hourglass base!
    tail_rings = [
        ellipse_ring(( 0.02,  0.04, 0.02), 0.14, 0.13, n=8, rot_z=0.0),
        ellipse_ring(( 0.06,  0.05, 0.16), 0.18, 0.16, n=8, rot_z=0.45, wave_amp=0.12, wave_freq=4),
        ellipse_ring(( 0.02,  0.02, 0.34), 0.22, 0.19, n=8, rot_z=0.90, wave_amp=0.08, wave_freq=4),
        ellipse_ring(( 0.00,  0.00, 0.54), 0.20, 0.17, n=8, rot_z=1.20),
    ]
    add_loft("phantom_tail", tail_rings, mats, mat_per_ring=[5, 2, 0])

    # Jagged Tattered Paradox Veil Strips fluttering downward around the hourglass waist!
    for k in range(6):
        a0 = (2.0 * math.pi * k) / 6.0 - 0.12
        a1 = a0 + 0.65
        amid = 0.5 * (a0 + a1)
        add_plate_shard(
            f"veil_strip_{k}",
            (math.cos(a0) * 0.20, math.sin(a0) * 0.20, 0.56),
            (math.cos(a1) * 0.20, math.sin(a1) * 0.20, 0.56),
            (math.cos(amid + 0.15) * 0.32, math.sin(amid + 0.15) * 0.32, 0.18 if k % 2 == 0 else 0.28),
            (math.cos(amid), math.sin(amid), 0.15), thick=0.024, mats=mats, mi=0 if k % 2 == 0 else 2, mid_bulge=0.020,
        )

    # =========================================================================
    # 2. ORNATE FACETED GOLDEN HOURGLASS TORSO (ICONIC CENTERPIECE!)
    # =========================================================================
    # Bottom & Top Gilded Octagonal Hourglass End-Plates (Z = 0.54 and Z = 1.12)
    add_loft("hg_bot_plate", [ellipse_ring((0, 0, 0.52), 0.24, 0.22, n=8), ellipse_ring((0, 0, 0.58), 0.25, 0.23, n=8)], mats, mat_per_ring=[3])
    add_loft("hg_top_plate", [ellipse_ring((0, 0, 1.08), 0.26, 0.23, n=8), ellipse_ring((0, 0, 1.15), 0.25, 0.22, n=8)], mats, mat_per_ring=[3])

    # Blazing Faceted Twin-Cone Cyan Time-Sand Hourglass Core!
    hg_core_rings = [
        ellipse_ring((0, 0, 0.58), 0.175, 0.165, n=8),   # bottom sand pile
        ellipse_ring((0, 0, 0.72), 0.130, 0.122, n=8),
        ellipse_ring((0, 0, 0.83), 0.038, 0.038, n=8),   # pinched glowing sand neck!
        ellipse_ring((0, 0, 0.94), 0.135, 0.125, n=8),
        ellipse_ring((0, 0, 1.08), 0.180, 0.168, n=8),   # upper sand chamber
    ]
    add_loft("hourglass_sand", hg_core_rings, mats, mat_per_ring=[5, 6, 6, 5])
    # Blazing pinch-nexus gem right at the center of the hourglass!
    add_diamond_gem("hg_nexus", (0, -0.05, 0.83), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.055, 0.045, 0.068, mats, 6)

    # 4 Ornate Faceted Brass Hourglass Cage Pillars framing the glowing time-sand!
    for i in range(4):
        a = (2.0 * math.pi * i) / 4.0 + math.pi * 0.25
        px, py = math.cos(a) * 0.215, math.sin(a) * 0.195
        add_limb_tube(f"hg_pillar_{i}", [(px, py, 0.56), (px * 1.06, py * 1.06, 0.83), (px, py, 1.10)], [(0.024, 0.024), (0.030, 0.030), (0.024, 0.024)], mats, n=6, mat_per_seg=[4, 3])
    # Front gilded ornate belt buckle & chest collar crest
    add_diamond_gem("hg_front_clasp", (0, -0.235, 0.55), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.048, 0.032, 0.055, mats, 7)

    # =========================================================================
    # 3. OPEN-FRONT CHRONO-COWL, VOID VISAGE, CRIMSON EYES & ROMAN CLOCK HALO!
    # =========================================================================
    add_open_chrono_hood("chrono_hood", mats, outer_mi=0, inner_mi=1, trim_mi=4)
    add_plate_shard("hood_brow_peak", (-0.115, -0.145, 1.505), (0.115, -0.145, 1.505), (0.0, -0.245, 1.435), (0, -0.35, 0.94), 0.030, mats, 0, 0.020)
    # Ornate Gilded Crown Fin & Crimson Midnight Gem on Hood Brow!
    add_plate_shard("chrono_crown_crest", (-0.045, -0.175, 1.48), (0.045, -0.175, 1.48), (0.0, -0.165, 1.66), (0, -1, 0.2), 0.024, mats, 4, 0.012)
    add_diamond_gem("hood_gem", (0.0, -0.210, 1.475), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.022, 0.018, 0.040, mats, 7)

    # Dark Abyssal Void Visage Mask inside the open cowl with FIERCE BLAZING CRIMSON EYES!
    void_rings = [
        ellipse_ring((0, -0.04, 1.21), 0.092, 0.098, n=8, front_peak=1.15),
        ellipse_ring((0, -0.05, 1.34), 0.105, 0.112, n=8, front_peak=1.18),
        ellipse_ring((0, -0.03, 1.45), 0.088, 0.095, n=8),
    ]
    add_loft("void_visage", void_rings, mats, mat_per_ring=[1, 1])
    for sx in (-1, 1):
        add_plate_shard(
            f"eye_crimson_{sx}",
            (sx * 0.018, -0.168, 1.355), (sx * 0.082, -0.142, 1.384),
            (sx * 0.058, -0.156, 1.342), (sx * 0.25, -0.96, 0.0), 0.016, mats, 7, 0.008,
        )

    # GIANT FACETED GOLDEN ROMAN CLOCK-DIAL HALO hovering behind Head & Shoulders (+Y = 0.24)!
    clk_c = Vector((0.0, 0.24, 1.28))
    add_faceted_ring("clock_halo_outer", clk_c, major_r=0.48, minor_r=0.028, segs=16, rot=(math.pi * 0.5, 0, 0), mats=mats, mi=3)
    add_faceted_ring("clock_halo_inner", clk_c + Vector((0, -0.01, 0)), major_r=0.39, minor_r=0.016, segs=16, rot=(math.pi * 0.5, 0, 0), mats=mats, mi=5)
    # 12 Radiating Glowing Cyan/Gold Hour-Ticks around the Giant Clock Halo!
    for i in range(12):
        a = (2.0 * math.pi * i) / 12.0
        cx, cz = math.cos(a), math.sin(a)
        is_cardinal = (i % 3 == 0)
        p_in = clk_c + Vector((cx * 0.38, 0.0, cz * 0.38))
        p_out = clk_c + Vector((cx * (0.58 if is_cardinal else 0.52), 0.0, cz * (0.58 if is_cardinal else 0.52)))
        tv = Vector((-cz, 0.0, cx))
        add_plate_shard(f"clock_tick_{i}", p_in - tv * 0.022, p_in + tv * 0.022, p_out, (0, -1, 0), 0.020, mats, 4 if is_cardinal else 6, 0.008)
    # Crossed Golden & Crimson Clock-Hands inside the Halo (pointing toward Midnight 11:55!)
    add_plate_shard("halo_hand_min", clk_c + Vector((-0.02, -0.02, 0)), clk_c + Vector((0.02, -0.02, 0)), clk_c + Vector((-0.14, -0.02, 0.38)), (0, -1, 0), 0.018, mats, 4, 0.008)
    add_plate_shard("halo_hand_hr",  clk_c + Vector((-0.02, -0.03, 0)), clk_c + Vector((0.02, -0.03, 0)), clk_c + Vector(( 0.24, -0.03, 0.20)), (0, -1, 0), 0.018, mats, 7, 0.008)

    # =========================================================================
    # 4. GILDED CLOCKWORK PAULDRONS, DRAPED SLEEVES & TWIN CLOCK-HAND BLADES!
    # =========================================================================
    for sx in (-1, 1):
        p_rings = [
            ellipse_ring((sx * 0.24, 0.00, 1.06), 0.105, 0.115, n=6, rot_y=sx * -0.22),
            ellipse_ring((sx * 0.30, 0.00, 1.16), 0.135, 0.138, n=6, rot_y=sx * -0.32),
            ellipse_ring((sx * 0.35, 0.01, 1.24), 0.090, 0.098, n=6, rot_y=sx * -0.40),
        ]
        add_loft(f"pauldron_{sx}", p_rings, mats, mat_per_ring=[0, 3])
        add_plate_shard(f"pauld_wing_{sx}", (sx * 0.24, -0.11, 1.16), (sx * 0.24, 0.11, 1.16), (sx * 0.50, 0.03, 1.25), (sx * 0.25, -0.10, 0.96), 0.052, mats, 3, 0.030)
        add_diamond_gem(f"pauld_gem_{sx}", (sx * 0.27, -0.125, 1.16), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.024, 0.044, mats, 6)

    # Right Arm (-X): Wielding the Long Slender GOLDEN MINUTE-HAND BLADE!
    r_hand = Vector((-0.44, -0.24, 0.84))
    add_limb_tube("arm_R", [(-0.25, 0.00, 1.12), (-0.34, -0.05, 1.00), (-0.39, -0.13, 0.91), r_hand], [(0.084, 0.084), (0.076, 0.078), (0.078, 0.080), (0.050, 0.050)], mats, n=6, mat_per_seg=[0, 0, 3])
    add_plate_shard("sleeve_R", (-0.32, -0.06, 0.98), (-0.42, -0.18, 0.88), (-0.46, -0.04, 0.54), (-0.85, -0.35, 0.2), 0.030, mats, 0, 0.018)
    add_diamond_gem("hand_R", r_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.048, 0.050, 0.046, mats, 4)

    # Long Golden Minute-Hand Sword angled boldly forward-outward-down!
    mb_dir = Vector((-0.34, -0.78, -0.52)).normalized()
    mb_side = Vector((0, 0, 1)).cross(mb_dir).normalized()
    mb_up = mb_dir.cross(mb_side).normalized()
    add_limb_tube("min_hilt", [r_hand - mb_dir * 0.16, r_hand + mb_dir * 0.08], [(0.026, 0.026), (0.032, 0.032)], mats, n=6, mat_per_seg=[3])
    add_faceted_ring("min_guard", r_hand + mb_dir * 0.09, major_r=0.095, minor_r=0.018, segs=8, rot=(0.55, 0.35, 0.2), mats=mats, mi=4)
    add_plate_shard("min_blade", r_hand + mb_dir * 0.10 - mb_up * 0.065, r_hand + mb_dir * 0.10 + mb_up * 0.065, r_hand + mb_dir * 0.96, mb_side, 0.032, mats, 4, 0.018)
    add_plate_shard("min_blade_glow", r_hand + mb_dir * 0.14 - mb_up * 0.032, r_hand + mb_dir * 0.14 + mb_up * 0.032, r_hand + mb_dir * 0.84, mb_side, 0.038, mats, 6, 0.012)

    # Left Arm (+X): Wielding the Ornate CERULEAN HOUR-HAND BLADE!
    l_hand = Vector((0.44, -0.24, 0.88))
    add_limb_tube("arm_L", [(0.25, 0.00, 1.12), (0.34, -0.05, 1.00), (0.39, -0.13, 0.92), l_hand], [(0.084, 0.084), (0.076, 0.078), (0.078, 0.080), (0.050, 0.050)], mats, n=6, mat_per_seg=[0, 0, 3])
    add_plate_shard("sleeve_L", (0.32, -0.06, 0.98), (0.42, -0.18, 0.90), (0.46, -0.04, 0.56), (0.85, -0.35, 0.2), 0.030, mats, 0, 0.018)
    add_diamond_gem("hand_L", l_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.048, 0.050, 0.046, mats, 4)

    hb_dir = Vector((0.36, -0.76, 0.54)).normalized()
    hb_side = Vector((0, 0, 1)).cross(hb_dir).normalized()
    hb_up = hb_dir.cross(hb_side).normalized()
    add_limb_tube("hr_hilt", [l_hand - hb_dir * 0.14, l_hand + hb_dir * 0.08], [(0.026, 0.026), (0.034, 0.034)], mats, n=6, mat_per_seg=[3])
    add_diamond_gem("hr_guard", l_hand + hb_dir * 0.10, hb_side, hb_up, hb_dir, 0.045, 0.088, 0.052, mats, 4)
    add_plate_shard("hr_blade", l_hand + hb_dir * 0.11 - hb_up * 0.095, l_hand + hb_dir * 0.11 + hb_up * 0.095, l_hand + hb_dir * 0.72, hb_side, 0.034, mats, 6, 0.020)
    add_plate_shard("hr_spine", l_hand + hb_dir * 0.12 - hb_up * 0.036, l_hand + hb_dir * 0.12 + hb_up * 0.036, l_hand + hb_dir * 0.58, hb_side, 0.042, mats, 3, 0.012)

    # =========================================================================
    # 5. FLOWING PARADOX VEIL BACK CAPE!
    # =========================================================================
    bm_c = bmesh.new()
    rows_spec = [
        (1.14, 0.14, -0.22, 0.22, 0.016),
        (0.88, 0.22, -0.32, 0.34, 0.036),
        (0.58, 0.30, -0.42, 0.48, 0.048),
        (0.28, 0.37, -0.46, 0.56, 0.054),
        (0.14, 0.42, -0.42, 0.60, 0.048),
    ]
    hem_dz = [0.04, 0.18, -0.06, 0.14, -0.08, 0.15, -0.04]
    n_cols = 7
    fg, bg = [], []
    for ri, (rz, ry, xmin, xmax, wamp) in enumerate(rows_spec):
        fr, br = [], []
        for ci in range(n_cols):
            u = ci / float(n_cols - 1)
            x = xmin + (xmax - xmin) * u
            fold = math.sin(u * math.pi * 2.2 + ri * 0.42 + 0.3) * wamp
            bow = 0.06 * (1.0 - (2.0 * u - 1.0) ** 2)
            y = ry + fold + bow
            z = rz + (hem_dz[ci] if ri == len(rows_spec) - 1 else 0.0)
            fr.append(bm_c.verts.new(Vector((x, y - 0.012, z))))
            br.append(bm_c.verts.new(Vector((x, y + 0.012, z))))
        fg.append(fr)
        bg.append(br)
    for r in range(len(rows_spec) - 1):
        for c in range(n_cols - 1):
            bm_c.faces.new((fg[r][c], fg[r + 1][c], fg[r + 1][c + 1], fg[r][c + 1])).material_index = 5 if r == len(rows_spec) - 2 else 2
            bm_c.faces.new((bg[r][c], bg[r][c + 1], bg[r + 1][c + 1], bg[r + 1][c])).material_index = 0 if (r + c) % 2 == 0 else 1
    for r in range(len(rows_spec) - 1):
        bm_c.faces.new((fg[r][0], bg[r][0], bg[r + 1][0], fg[r + 1][0])).material_index = 3
        bm_c.faces.new((fg[r][-1], fg[r + 1][-1], bg[r + 1][-1], bg[r][-1])).material_index = 3
    for c in range(n_cols - 1):
        bm_c.faces.new((fg[-1][c], bg[-1][c], bg[-1][c + 1], fg[-1][c + 1])).material_index = 4
    link_flat("paradox_cape", bm_c, mats)

    # =========================================================================
    # 6. JOIN, NORMALIZE & EXPORT COMPACT .GLB
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    hero.name = "time_phantom_boss"

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in hero.bound_box:
        w = hero.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.60 / h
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
    print(f"[TIME PHANTOM GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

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
        bg.inputs["Color"].default_value = (0.010, 0.018, 0.028, 1.0)
        bg.inputs["Strength"].default_value = 0.80

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.48, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.4, 2.8), 190, (0.94, 0.97, 1.0), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.4, 1.8, 2.6), 150, (0.95, 0.72, 0.25), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 75, (0.70, 0.88, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 44
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_tphantom_front34.png", Vector((0.80, -3.25, 1.38)), Vector((0.0, 0.0, 0.78))),
        ("preview_tphantom_left34.png",  Vector((-1.95, -2.60, 1.36)), Vector((0.0, 0.0, 0.78))),
        ("preview_tphantom_back.png",    Vector((0.80,  3.20, 1.44)), Vector((0.0, 0.0, 0.78))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW TIME PHANTOM] Rendered {out_png}")


if __name__ == "__main__":
    build_time_phantom()
