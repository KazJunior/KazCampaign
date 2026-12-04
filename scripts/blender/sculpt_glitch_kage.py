"""
Custom High-Craft Faceted Low-Poly Sculpt: Kage Corrompido (Eco 404) (glitch_kage_boss.glb)
Crafted in the same faceted low-poly boss aesthetic as Astaroth, Arauto, Vulcanus, Arquimago & Fantasma:
- Dynamic crouched Cyber-Shinobi Assassin in sleek obsidian-carbon & titanium armor
- Cyber-Oni Kabuto Ninja Helm with blazing Magenta Visor, metallic jaw-mask & swept Neon-Cyan V-Crest
- Crossed Cyan/Magenta X-Rift core on the chest ("Fenda Cruzada") & jagged shinobi hip-tassets
- Fractured offset Hexagonal Glitch Halo (404 desync segments) hovering behind the head (+Y)
- Streaming Pixel-Glitch Data Scarf billowing dramatically behind in alternating magenta & cyan shards
- Dual Curved Neon Glitch-Katanas (Blazing Magenta right blade, Blazing Cyan left blade)
- Floating chromatic "Eco 404" glitch data-shards hovering beside his trailing silhouette
- Single joined multi-material flat-shaded GLB (~110-160 KB, ~1.9k tris).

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
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "glitch_kage_boss.glb"))
PREVIEW_DIR = os.environ.get(
    "BOSS_PREVIEW_DIR",
    r"C:\Users\RKHJ\.gemini\antigravity\brain\806c3324-4111-4a4d-adf2-0f93bc09c8dd\scratch",
)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.42, metallic=0.45, emission_hex=None, emission_strength=0.0):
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


def add_curved_katana(name, hand_pos, blade_dir, edge_dir, length=0.98, curve=0.14, mats=None, spine_mi=2, edge_mi=4):
    """Sleek curved faceted cyber-katana with dark titanium spine & blazing neon cutting edge!"""
    bd = Vector(blade_dir).normalized()
    ed = Vector(edge_dir).normalized()
    side = bd.cross(ed).normalized()
    ed = side.cross(bd).normalized()
    hp = Vector(hand_pos)

    # Wrapped cyber-tsuka hilt & angled tsuba guard
    add_limb_tube(f"{name}_hilt", [hp - bd * 0.22, hp + bd * 0.08], [(0.024, 0.028), (0.028, 0.032)], mats, n=6, mat_per_seg=[1])
    add_diamond_gem(f"{name}_tsuba", hp + bd * 0.09, side, ed, bd, 0.036, 0.072, 0.022, mats, spine_mi)

    # Multi-segment curved blade
    bm = bmesh.new()
    segs = 5
    rings = []
    for i in range(segs):
        t = i / float(segs)
        c = hp + bd * (0.10 + t * length * 0.86) - ed * ((t ** 2) * curve)
        w_sp = 0.026 * (1.0 - 0.25 * t)
        w_ed = 0.056 * (1.0 - 0.15 * t)
        th   = 0.018 * (1.0 - 0.30 * t)
        rings.append([
            bm.verts.new(c - ed * w_sp),        # 0: back spine
            bm.verts.new(c + side * th),        # 1: front facet ridge
            bm.verts.new(c + ed * w_ed),        # 2: blazing neon cutting edge!
            bm.verts.new(c - side * th),        # 3: back facet ridge
        ])
    v_tip = bm.verts.new(hp + bd * (0.10 + length) - ed * (curve * 1.15))
    for i in range(segs - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = edge_mi if s in (1, 2) else spine_mi
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((rings[-1][s], rings[-1][sn], v_tip)).material_index = edge_mi
    link_flat(f"{name}_blade", bm, mats)


def build_glitch_kage():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # CYBER-GLITCH SHINOBI PALETTE (Obsidian Carbon + Neon Magenta #EC4899 + Cyber Cyan #06B6D4!)
    # =========================================================================
    m_obs     = make_mat("gk_obs",     0x13192b, roughness=0.38, metallic=0.62)   # 0: sleek dark cyber-obsidian armor
    m_obs_d   = make_mat("gk_obs_d",   0x070a14, roughness=0.55, metallic=0.45)   # 1: pitch cyber undersuit & mask recess
    m_steel   = make_mat("gk_steel",   0x32405e, roughness=0.28, metallic=0.78)   # 2: machined titanium bevels & katana spine
    m_mag     = make_mat("gk_mag",     0xb80864, roughness=0.18, metallic=0.12,
                         emission_hex=0xdc147c, emission_strength=0.68)           # 3: rich saturated glitch magenta (#EC4899)
    m_mag_hi  = make_mat("gk_mag_hi",  0xe61082, roughness=0.12, metallic=0.08,
                         emission_hex=0xf21688, emission_strength=0.96)           # 4: blazing electric magenta visor & blade!
    m_cyan    = make_mat("gk_cyan",    0x007da8, roughness=0.18, metallic=0.12,
                         emission_hex=0x00a8d6, emission_strength=0.65)           # 5: rich cyber cyan (#06B6D4)
    m_cyan_hi = make_mat("gk_cyan_hi", 0x00bde8, roughness=0.12, metallic=0.08,
                         emission_hex=0x00d4ff, emission_strength=0.96)           # 6: blazing neon cyan blade & crest!
    mats = [m_obs, m_obs_d, m_steel, m_mag, m_mag_hi, m_cyan, m_cyan_hi]

    # =========================================================================
    # 1. ATHLETIC LEANING CYBER-SHINOBI TORSO & X-RIFT CHEST CORE!
    # =========================================================================
    torso_rings = [
        ellipse_ring((0,  0.02, 0.64), 0.145, 0.115, n=8, diamond=True),             # agile waist
        ellipse_ring((0, -0.01, 0.78), 0.135, 0.112, n=8, front_peak=1.16, diamond=True),
        ellipse_ring((0, -0.04, 0.96), 0.195, 0.142, n=8, front_peak=1.20, diamond=True),
        ellipse_ring((0, -0.07, 1.14), 0.245, 0.162, n=8, front_peak=1.20, diamond=True), # forward-leaning assassin chest!
        ellipse_ring((0, -0.06, 1.26), 0.195, 0.138, n=8),
        ellipse_ring((0, -0.05, 1.32), 0.102, 0.098, n=8),
    ]
    add_loft("shinobi_torso", torso_rings, mats, mat_per_ring=[1, 0, 2, 0, 1])

    # Iconic Glowing X-Rift Cyber Core ("Fenda Cruzada") inlaid on the chest!
    add_beveled_block("chest_x_1", (0.0, -0.222, 1.05), 0.24, 0.045, 0.042, rot=(0.14,  0.65, 0.0), bevel=0.006, mats=mats, mi=4)
    add_beveled_block("chest_x_2", (0.0, -0.225, 1.05), 0.24, 0.045, 0.042, rot=(0.14, -0.65, 0.0), bevel=0.006, mats=mats, mi=6)

    # Cyber Shinobi Waist Sash, Neon Buckle & Sharp Layered Assassin Tassets!
    add_loft("belt", [ellipse_ring((0, 0.00, 0.72), 0.160, 0.130, n=8), ellipse_ring((0, -0.01, 0.79), 0.158, 0.128, n=8)], mats, mat_per_ring=[2])
    add_diamond_gem("belt_core", (0, -0.155, 0.755), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.042, 0.028, 0.048, mats, 4)
    add_plate_shard("loin_tabard", (-0.068, -0.138, 0.74), (0.068, -0.138, 0.74), (0.0, -0.195, 0.36), (0, -1, 0.15), 0.024, mats, 0, 0.016)
    add_plate_shard("loin_glow",   (-0.028, -0.152, 0.71), (0.028, -0.152, 0.71), (0.0, -0.205, 0.44), (0, -1, 0.15), 0.014, mats, 6, 0.008)
    for sx in (-1, 1):
        add_plate_shard(f"hip_plate_{sx}", (sx * 0.09, -0.11, 0.75), (sx * 0.19, 0.04, 0.74), (sx * 0.28, -0.08, 0.44), (sx * 0.75, -0.60, 0.15), 0.028, mats, 0, 0.018)
        add_plate_shard(f"hip_trim_{sx}",  (sx * 0.11, -0.11, 0.73), (sx * 0.17, -0.01, 0.72), (sx * 0.25, -0.09, 0.50), (sx * 0.75, -0.60, 0.15), 0.016, mats, 3 if sx < 0 else 5, 0.010)

    # =========================================================================
    # 2. CYBER-ONI KABUTO NINJA HELM, BLAZING MAGENTA VISOR & NEON CYAN V-CREST!
    # =========================================================================
    helm_rings = [
        ellipse_ring((0, -0.06, 1.29), 0.096, 0.112, n=8, front_peak=1.18, diamond=True),
        ellipse_ring((0, -0.07, 1.39), 0.116, 0.132, n=8, front_peak=1.22, diamond=True),
        ellipse_ring((0, -0.06, 1.49), 0.112, 0.125, n=8, front_peak=1.16, diamond=True),
        ellipse_ring((0, -0.04, 1.56), 0.074, 0.088, n=8),
        ellipse_ring((0, -0.02, 1.61), 0.024, 0.032, n=8),
    ]
    add_loft("cyber_helm", helm_rings, mats, mat_per_ring=[1, 0, 2, 0])

    # Metallic Oni Cyber-Jaw Mask & Fierce Blazing Magenta Cyber-Visor!
    add_beveled_block("oni_mask", (0.0, -0.188, 1.355), 0.14, 0.065, 0.075, rot=(0.12, 0, 0), bevel=0.010, mats=mats, mi=2)
    for sx in (-1, 1):
        # Razor slanted blazing magenta cyber-visor slits!
        add_plate_shard(
            f"cyber_visor_{sx}",
            (sx * 0.012, -0.215, 1.415), (sx * 0.095, -0.168, 1.448),
            (sx * 0.076, -0.178, 1.396), (sx * 0.25, -0.96, 0.0), 0.016, mats, 4, 0.008,
        )
        # Iconic Swept Neon-Cyan Kabuto V-Crest Blades bursting from the forehead!
        add_plate_shard(
            f"kabuto_crest_{sx}",
            (sx * 0.015, -0.205, 1.485), (sx * 0.055, -0.175, 1.455),
            (sx * 0.255, -0.145, 1.725), (0, -1, 0.15), 0.022, mats, 6, 0.012,
        )
        # Sleek swept cyber-ear/cheek fins on sides of kabuto
        add_plate_shard(
            f"kabuto_fin_{sx}",
            (sx * 0.11, -0.07, 1.38), (sx * 0.11, 0.03, 1.46),
            (sx * 0.22,  0.10, 1.54), (sx * 0.85, -0.2, 0.45), 0.024, mats, 2, 0.010,
        )

    # =========================================================================
    # 3. CHROMATIC GLITCH HALO ARCS & CONTINUOUS BILLOWING CYBER-SHINOBI SCARF (+Y)!
    # =========================================================================
    # 3 Curved Chromatic-Aberration Glitch Halo Arcs framing the Kabuto cleanly!
    halo_c = Vector((0.0, 0.16, 1.40))
    for ai in range(3):
        a_start = ai * (2.0 * math.pi / 3.0) + 0.20
        a_end   = a_start + (2.0 * math.pi / 3.0) * 0.72
        r_arc = 0.36 + (0.03 if ai == 1 else 0.0)
        arc_pts = []
        for st in range(6):
            a = a_start + (a_end - a_start) * (st / 5.0)
            arc_pts.append(halo_c + Vector((math.cos(a) * r_arc, 0.0, math.sin(a) * r_arc)))
        add_limb_tube(f"glitch_arc_{ai}", arc_pts, [(0.020, 0.020)] * 6, mats, n=4, mat_per_seg=[4 if ai % 2 == 0 else 6] * 5)
        # Chromatic offset shadow echo arc right behind it!
        echo_pts = [p + Vector((0.035 if ai % 2 == 0 else -0.035, 0.025, 0.015)) for p in arc_pts]
        add_limb_tube(f"glitch_arc_echo_{ai}", echo_pts, [(0.013, 0.013)] * 6, mats, n=4, mat_per_seg=[6 if ai % 2 == 0 else 4] * 5)

    # Continuous Sculpted Wind-Whipped Cyber-Shinobi Scarf (Dark Obsidian + Neon Magenta/Cyan Edges!)
    bm_sc = bmesh.new()
    sc_stations = [
        # (center_xyz, half_width, half_thick, twist_rad)
        (( 0.00, 0.06, 1.24), 0.12, 0.020,  0.00),
        (( 0.10, 0.19, 1.22), 0.11, 0.018,  0.18),
        (( 0.26, 0.32, 1.15), 0.12, 0.016,  0.34),
        (( 0.44, 0.42, 1.04), 0.11, 0.014,  0.48),
        (( 0.62, 0.48, 0.90), 0.09, 0.012,  0.58),
        (( 0.78, 0.52, 0.76), 0.04, 0.010,  0.65),
    ]
    sc_rings = []
    for pos, hw, ht, tw in sc_stations:
        c = Vector(pos)
        u_w = Vector((0.0, math.sin(tw), math.cos(tw))).normalized()
        u_t = Vector((math.cos(tw), -math.sin(tw) * 0.5, 0.0)).normalized()
        sc_rings.append([
            bm_sc.verts.new(c + u_w * hw),
            bm_sc.verts.new(c + u_t * ht),
            bm_sc.verts.new(c - u_w * hw),
            bm_sc.verts.new(c - u_t * ht),
        ])
    v_sc_tip = bm_sc.verts.new(Vector((0.90, 0.55, 0.66)))
    for i in range(len(sc_rings) - 1):
        ra, rb = sc_rings[i], sc_rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            # Dark obsidian scarf core with glowing magenta top edge & glowing cyan bottom edge!
            mi = 4 if s == 0 else (6 if s == 2 else (3 if i >= 4 else 0))
            bm_sc.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi
    for s in range(4):
        sn = (s + 1) % 4
        bm_sc.faces.new((sc_rings[-1][s], sc_rings[-1][sn], v_sc_tip)).material_index = 4 if s < 2 else 6
    link_flat("cyber_scarf", bm_sc, mats)

    # Just 3 crisp tiny glitch-pixel sparks peeling cleanly off the very tip of the scarf!
    for pi, (px, py, pz, ps, pmi) in enumerate([
        (0.95, 0.57, 0.61, 0.046, 4),
        (0.86, 0.54, 0.80, 0.036, 6),
        (1.02, 0.60, 0.55, 0.030, 6),
    ]):
        add_beveled_block(f"echo_px_{pi}", (px, py, pz), ps, ps, ps * 1.2, rot=(0.3 * pi, 0.4 * pi, 0.2), bevel=0.004, mats=mats, mi=pmi)

    # =========================================================================
    # 4. WIDE CROUCHED SHINOBI LEGS, SLEEK PAULDRONS & DUAL NEON KATANAS!
    # =========================================================================
    for sx in (-1, 1):
        # Sleek angled ninja shoulder plates with neon edge stripe
        add_plate_shard(f"sh_plate_{sx}", (sx * 0.18, -0.14, 1.18), (sx * 0.20, 0.06, 1.18), (sx * 0.44, -0.02, 1.24), (sx * 0.35, -0.15, 0.92), 0.048, mats, 0, 0.028)
        add_plate_shard(f"sh_glow_{sx}",  (sx * 0.22, -0.12, 1.20), (sx * 0.23, 0.02, 1.20), (sx * 0.42, -0.03, 1.26), (sx * 0.35, -0.15, 0.92), 0.022, mats, 4 if sx < 0 else 6, 0.012)

    # Wide Dynamic Crouched Ninja Stance (grounded firmly at Z = 0.0!)
    leg_specs = [
        ("R", -1, [
            (-0.12,  0.02, 0.66), (-0.22, -0.10, 0.46), (-0.28, -0.16, 0.34),
            (-0.30, -0.06, 0.18), (-0.31, -0.02, 0.05),
        ]),
        ("L",  1, [
            ( 0.12,  0.04, 0.66), ( 0.22,  0.00, 0.46), ( 0.27, -0.05, 0.34),
            ( 0.30,  0.06, 0.18), ( 0.32,  0.10, 0.05),
        ]),
    ]
    for tag, sx, jts in leg_specs:
        add_limb_tube(f"leg_{tag}", jts, [(0.105, 0.108), (0.095, 0.098), (0.078, 0.084), (0.086, 0.088), (0.068, 0.074)], mats, n=6, mat_per_seg=[1, 0, 2, 0])
        kn = Vector(jts[2])
        add_plate_shard(f"knee_{tag}", kn + Vector((sx * -0.06, -0.075, 0.06)), kn + Vector((sx * 0.06, -0.070, 0.06)), kn + Vector((0, -0.135, -0.08)), (sx * 0.2, -0.96, 0.15), 0.042, mats, 4 if sx < 0 else 6, 0.022)
        ft = Vector(jts[-1])
        fwd_b = Vector((sx * 0.32, -0.94, 0.0)).normalized()
        side_b = Vector((0, 0, 1)).cross(fwd_b).normalized()
        boot_rings = [
            [ft + side_b * (-0.065) - fwd_b * 0.080 + Vector((0, 0, -0.05)),
             ft + side_b * ( 0.065) - fwd_b * 0.080 + Vector((0, 0, -0.05)),
             ft + side_b * ( 0.058) - fwd_b * 0.055 + Vector((0, 0,  0.065)),
             ft + side_b * (-0.058) - fwd_b * 0.055 + Vector((0, 0,  0.065))],
            [ft + side_b * (-0.072) + fwd_b * 0.085 + Vector((0, 0, -0.05)),
             ft + side_b * ( 0.072) + fwd_b * 0.085 + Vector((0, 0, -0.05)),
             ft + side_b * ( 0.050) + fwd_b * 0.075 + Vector((0, 0,  0.055)),
             ft + side_b * (-0.050) + fwd_b * 0.075 + Vector((0, 0,  0.055))],
            [ft + side_b * (-0.025) + fwd_b * 0.210 + Vector((0, 0, -0.05)),
             ft + side_b * ( 0.025) + fwd_b * 0.210 + Vector((0, 0, -0.05)),
             ft + side_b * ( 0.018) + fwd_b * 0.185 + Vector((0, 0,  0.015)),
             ft + side_b * (-0.018) + fwd_b * 0.185 + Vector((0, 0,  0.015))],
        ]
        add_loft(f"boot_{tag}", boot_rings, mats, mat_per_ring=[0, 2])

    # Agile Cyber Arms + Dual Curved Neon Glitch-Katanas (Magenta Right + Cyan Left!)
    r_hand = Vector((-0.44, -0.24, 0.78))
    add_limb_tube("arm_R", [(-0.24, -0.06, 1.14), (-0.34, -0.09, 1.00), (-0.40, -0.16, 0.88), r_hand], [(0.080, 0.080), (0.072, 0.072), (0.076, 0.076), (0.054, 0.054)], mats, n=6, mat_per_seg=[1, 0, 2])
    add_diamond_gem("fist_R", r_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.052, 0.054, 0.050, mats, 0)
    # Right Katana: Swept low-outward BLAZING MAGENTA blade!
    add_curved_katana("katana_mag", r_hand, blade_dir=(-0.74, -0.48, -0.46), edge_dir=(0.45, -0.35, -0.82), length=1.02, curve=0.14, mats=mats, spine_mi=2, edge_mi=4)

    l_hand = Vector((0.44, -0.28, 0.88))
    add_limb_tube("arm_L", [(0.24, -0.06, 1.14), (0.34, -0.10, 1.02), (0.40, -0.19, 0.94), l_hand], [(0.080, 0.080), (0.072, 0.072), (0.076, 0.076), (0.054, 0.054)], mats, n=6, mat_per_seg=[1, 0, 2])
    add_diamond_gem("fist_L", l_hand, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.052, 0.054, 0.050, mats, 0)
    # Left Katana: Swept high-outward BLAZING CYAN blade!
    add_curved_katana("katana_cyan", l_hand, blade_dir=(0.68, -0.44, 0.58), edge_dir=(-0.45, -0.55, 0.70), length=0.98, curve=0.14, mats=mats, spine_mi=2, edge_mi=6)

    # =========================================================================
    # 5. JOIN, NORMALIZE & EXPORT COMPACT .GLB
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    hero.name = "glitch_kage_boss"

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
    print(f"[GLITCH KAGE GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    # =========================================================================
    # 6. RENDER MULTI-ANGLE EEVEE PREVIEWS
    # =========================================================================
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 780
    scene.render.resolution_y = 600

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.012, 0.010, 0.022, 1.0)
        bg.inputs["Strength"].default_value = 0.78

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.50, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.4, 2.8), 185, (0.95, 0.92, 1.0), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.4, 1.8, 2.6), 155, (1.0, 0.25, 0.65), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 75, (0.35, 0.88, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_gkage_v2_front34.png", Vector((0.85, -3.35, 1.38)), Vector((0.0, 0.0, 0.76))),
        ("preview_gkage_v2_left34.png",  Vector((-2.00, -2.75, 1.36)), Vector((0.0, 0.0, 0.76))),
        ("preview_gkage_v2_back.png",    Vector((0.85,  3.30, 1.42)), Vector((0.0, 0.0, 0.76))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW GLITCH KAGE] Rendered {out_png}")


if __name__ == "__main__":
    build_glitch_kage()
