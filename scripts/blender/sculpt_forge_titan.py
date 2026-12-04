"""
Custom High-Craft Faceted Low-Poly Sculpt: Vulcanus, Titã das Forjas (forge_titan_boss.glb)
Crafted in the same faceted low-poly boss aesthetic as Leviatã, Astaroth, Devorador & Arauto:
- Colossal volcanic basalt & forged-bronze Living Blast-Furnace Juggernaut
- Massive broad-stance pillar legs with bronze knee-shields, magma shin vents & spiked sabatons
- Barrel-chested faceted basalt cuirass with deep recessed glowing Magma Furnace Chamber caged by 4 iron grate bars
- Twin roaring angled industrial Exhaust Smokestacks behind the shoulders with jagged molten ember plumes
- Low-tucked brutal Anvil-Crested Horned Forge Helm with blazing molten horizontal V-visor slit
- Enormous layered 3D basalt-and-bronze shoulder bunkers with volcanic magma seams
- Left Hand (+X): Oversized articulated hydraulic iron & molten-knuckle Crusher Fist
- Right Hand (-X): Titanic Incandescent Forge Anvil-Hammer ("Marreta Titânica da Forja") with glowing strike face & rune channels
- Single joined multi-material flat-shaded GLB (~85-150 KB, ~2k tris).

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
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "forge_titan_boss.glb"))
PREVIEW_DIR = os.environ.get(
    "BOSS_PREVIEW_DIR",
    r"C:\Users\RKHJ\.gemini\antigravity\brain\806c3324-4111-4a4d-adf2-0f93bc09c8dd\scratch",
)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.50, metallic=0.25, emission_hex=None, emission_strength=0.0):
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


def add_beveled_block(name, center, sx, sy, sz, rot=(0, 0, 0), bevel=0.025, mats=None, mi=0):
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


def add_flame_plume(name, base_pos, up_dir, height=0.34, radius=0.11, mats=None, base_mi=5, tip_mi=6):
    """Multi-tongued jagged faceted volcanic fire & ember burst erupting from smokestacks."""
    u = Vector(up_dir).normalized()
    ref = Vector((1, 0, 0)) if abs(u.x) < 0.85 else Vector((0, 1, 0))
    s1 = u.cross(ref).normalized()
    s2 = u.cross(s1).normalized()
    bp = Vector(base_pos)

    # Central roaring hot flame core + 3 staggered licking outer magma tongues!
    tongues = [
        (0.0,  0.0,  height * 1.05, radius * 0.72, 0.06, tip_mi, base_mi),
        (0.45, 0.35, height * 0.78, radius * 0.56, 0.10, base_mi, base_mi),
        (-0.48, 0.25, height * 0.70, radius * 0.52, -0.09, base_mi, tip_mi),
        (0.05, -0.42, height * 0.62, radius * 0.50, 0.05, tip_mi, base_mi),
    ]
    for ti, (o1, o2, th, tr, bend, m_low, m_hi) in enumerate(tongues):
        tb = bp + (s1 * o1 + s2 * o2) * (radius * 0.55)
        bm = bmesh.new()
        r0 = [bm.verts.new(tb + (s1 * math.cos(a) + s2 * math.sin(a)) * tr) for a in [k * math.pi * 0.5 for k in range(4)]]
        mid_c = tb + u * (th * 0.48) + s1 * (bend * 0.5) + s2 * (0.04 * (ti - 1))
        r1 = [bm.verts.new(mid_c + (s1 * math.cos(a + 0.4) + s2 * math.sin(a + 0.4)) * (tr * 0.58)) for a in [k * math.pi * 0.5 for k in range(4)]]
        tip = bm.verts.new(tb + u * th + s1 * bend + s2 * (0.06 if ti % 2 == 0 else -0.04))
        for k in range(4):
            kn = (k + 1) % 4
            bm.faces.new((r0[k], r0[kn], r1[kn], r1[k])).material_index = m_low
            bm.faces.new((r1[k], r1[kn], tip)).material_index = m_hi
        link_flat(f"{name}_t{ti}", bm, mats)


def build_vulcanus():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # SATURATED VOLCANIC FORGE PALETTE (Matches #FF3D00 Vulcanus Identity!)
    # =========================================================================
    m_basalt   = make_mat("vlc_basalt",   0x262022, roughness=0.52, metallic=0.34)   # 0: heavy volcanic basalt-iron armor
    m_basalt_d = make_mat("vlc_basalt_d", 0x151113, roughness=0.62, metallic=0.28)   # 1: deep charred iron recesses
    m_iron_hi  = make_mat("vlc_iron_hi",  0x4a4042, roughness=0.34, metallic=0.68)   # 2: forged beveled gunmetal steel
    m_bronze   = make_mat("vlc_bronze",   0x9c4618, roughness=0.32, metallic=0.76)   # 3: forged furnace bronze trim
    m_bronze_hi = make_mat("vlc_bronze_h", 0xc76626, roughness=0.26, metallic=0.80)  # 4: bright heated copper-bronze ridge
    m_lava     = make_mat("vlc_lava",     0xd92b00, roughness=0.22, metallic=0.08,
                          emission_hex=0xff3d00, emission_strength=0.72)             # 5: glowing volcanic magma red-orange
    m_hot      = make_mat("vlc_hot",      0xff9500, roughness=0.14, metallic=0.05,
                          emission_hex=0xffb800, emission_strength=1.22)             # 6: incandescent white-hot molten core
    mats = [m_basalt, m_basalt_d, m_iron_hi, m_bronze, m_bronze_hi, m_lava, m_hot]

    # =========================================================================
    # 1. MASSIVE LIVING BLAST-FURNACE TORSO & OPEN MOLTEN GRATE CHAMBER!
    # =========================================================================
    # Huge hunched broad-shouldered juggernaut torso (Z = 0.62..1.38)
    torso_rings = [
        ellipse_ring((0,  0.02, 0.62), 0.255, 0.205, n=8, diamond=True),             # broad armored pelvis
        ellipse_ring((0,  0.01, 0.76), 0.275, 0.220, n=8, front_peak=1.10),          # heavy furnace waist
        ellipse_ring((0,  0.00, 0.96), 0.375, 0.275, n=8, front_peak=1.12),          # wide barrel blast-furnace belly!
        ellipse_ring((0, -0.01, 1.18), 0.435, 0.295, n=8, front_peak=1.10),          # colossal juggernaut upper chest!
        ellipse_ring((0,  0.02, 1.33), 0.355, 0.245, n=8),                           # massive hunched trapezius deck
        ellipse_ring((0,  0.04, 1.39), 0.210, 0.175, n=8),                           # heavy iron collar base
    ]
    add_loft("furnace_torso", torso_rings, mats, mat_per_ring=[1, 0, 0, 2, 0])

    # Deep Recessed Blazing Magma Furnace Core filling the entire grate chamber!
    add_beveled_block("furnace_glow_wall", (0.0, -0.255, 0.99), 0.34, 0.08, 0.34, bevel=0.015, mats=mats, mi=5)
    add_diamond_gem("furnace_core_hi", (0.0, -0.292, 0.99), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.145, 0.055, 0.155, mats, 6)

    # Back Volcanic Spine-Reactor & Molten Vent Plate between the smokestacks!
    add_beveled_block("back_reactor_frame", (0.0, 0.255, 1.02), 0.28, 0.12, 0.42, bevel=0.022, mats=mats, mi=2)
    add_diamond_gem("back_reactor_core", (0.0, 0.315, 1.03), (1, 0, 0), (0, 1, 0), (0, 0, 1), 0.088, 0.045, 0.145, mats, 5)
    add_diamond_gem("back_reactor_hot", (0.0, 0.335, 1.03), (1, 0, 0), (0, 1, 0), (0, 0, 1), 0.048, 0.032, 0.085, mats, 6)

    # Heavy Sculpted Bronze & Iron Furnace Doorframe framing the blazing magma heart!
    add_beveled_block("furnace_top_bar", (0.0, -0.300, 1.195), 0.44, 0.11, 0.075, bevel=0.018, mats=mats, mi=3)
    add_beveled_block("furnace_bot_bar", (0.0, -0.290, 0.785), 0.40, 0.11, 0.070, bevel=0.018, mats=mats, mi=3)
    for sx in (-1, 1):
        add_beveled_block(f"furnace_side_{sx}", (sx * 0.215, -0.285, 0.99), 0.085, 0.12, 0.44, rot=(0, sx * -0.08, 0), bevel=0.018, mats=mats, mi=2)
    # 4 Heavy Forged Vertical Iron Furnace Grate Bars caging the roaring magma!
    for gx in (-0.125, -0.042, 0.042, 0.125):
        add_beveled_block(f"grate_{gx:.2f}", (gx, -0.335, 0.99), 0.032, 0.055, 0.37, bevel=0.008, mats=mats, mi=1)

    # Chunky Armored Belt, Glowing Forge Buckle & Heavy Volcanic Hip Tassets!
    belt_rings = [
        ellipse_ring((0, 0.01, 0.65), 0.285, 0.232, n=8, front_peak=1.10),
        ellipse_ring((0, 0.01, 0.75), 0.288, 0.236, n=8, front_peak=1.10),
    ]
    add_loft("belt", belt_rings, mats, mat_per_ring=[3])
    add_beveled_block("belt_buckle", (0.0, -0.260, 0.70), 0.16, 0.08, 0.12, bevel=0.016, mats=mats, mi=4)
    add_diamond_gem("belt_gem", (0.0, -0.305, 0.70), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.048, 0.030, 0.048, mats, 6)

    # Heavy Central Iron Loin-Plate & Layered Basalt Hip Tassets
    add_plate_shard("loin_plate", (-0.11, -0.245, 0.67), (0.11, -0.245, 0.67), (0.0, -0.255, 0.34), (0, -1, 0.1), 0.048, mats, 0, 0.025)
    add_plate_shard("loin_trim", (-0.06, -0.268, 0.65), (0.06, -0.268, 0.65), (0.0, -0.275, 0.42), (0, -1, 0.1), 0.024, mats, 5, 0.014)
    for sx in (-1, 1):
        add_plate_shard(
            f"tasset_{sx}",
            (sx * 0.14, -0.21, 0.68), (sx * 0.31, 0.02, 0.68),
            (sx * 0.36, -0.11, 0.39), (sx * 0.78, -0.60, 0.15), 0.056, mats, 0, 0.032,
        )
        add_plate_shard(
            f"tasset_brz_{sx}",
            (sx * 0.18, -0.20, 0.66), (sx * 0.29, -0.04, 0.66),
            (sx * 0.32, -0.14, 0.46), (sx * 0.78, -0.60, 0.15), 0.032, mats, 3, 0.020,
        )

    # =========================================================================
    # 2. TWIN ROARING INDUSTRIAL EXHAUST SMOKESTACKS ON BACK (+Y)!
    # =========================================================================
    for sx in (-1, 1):
        ch_base = Vector((sx * 0.24, 0.20, 1.15))
        ch_mid  = Vector((sx * 0.31, 0.27, 1.42))
        ch_top  = Vector((sx * 0.36, 0.33, 1.66))
        add_limb_tube(
            f"chimney_{sx}",
            [ch_base, ch_mid, ch_top],
            [(0.105, 0.105), (0.095, 0.095), (0.115, 0.115)],
            mats, n=8, mat_per_seg=[0, 2],
        )
        # Bronze reinforcement collar rings around each smokestack!
        add_limb_tube(
            f"chim_ring_{sx}",
            [ch_top - Vector((sx * 0.02, 0.02, 0.08)), ch_top + Vector((sx * 0.01, 0.01, 0.01))],
            [(0.128, 0.128), (0.130, 0.130)],
            mats, n=8, mat_per_seg=[3],
        )
        # Roaring sculpted faceted magma/ember flame plumes erupting out of the smokestacks!
        plume_dir = (ch_top - ch_base).normalized()
        add_flame_plume(f"ember_plume_{sx}", ch_top - plume_dir * 0.02, plume_dir, height=0.34, radius=0.095, mats=mats, base_mi=5, tip_mi=6)

    # =========================================================================
    # 3. BRUTAL ANVIL-CRESTED HORNED FURNACE HELM & MOLTEN V-VISOR!
    # =========================================================================
    # Low-set heavy forged juggernaut head nestled between the hunched shoulders (Z = 1.24..1.58)
    helm_rings = [
        ellipse_ring((0, -0.06, 1.24), 0.165, 0.165, n=8, front_peak=1.14),
        ellipse_ring((0, -0.07, 1.38), 0.185, 0.185, n=8, front_peak=1.18),
        ellipse_ring((0, -0.06, 1.50), 0.172, 0.175, n=8, front_peak=1.14),
        ellipse_ring((0, -0.05, 1.57), 0.135, 0.145, n=8),
    ]
    add_loft("furnace_helm", helm_rings, mats, mat_per_ring=[1, 3, 0])

    # Iconic Heavy Forged Anvil-Crest Crown Plate across the top of the helm!
    add_beveled_block("anvil_crown", (0.0, -0.06, 1.585), 0.42, 0.24, 0.085, bevel=0.020, mats=mats, mi=2)
    add_plate_shard("helm_fin", (0, -0.22, 1.57), (0, 0.08, 1.57), (0, -0.06, 1.72), (1, 0, 0), 0.045, mats, 4, 0.020)

    # Armored Furnace Jaw Grille & Blazing Molten Horizontal V-Visor Slit!
    add_beveled_block("jaw_guard", (0.0, -0.22, 1.31), 0.22, 0.09, 0.11, bevel=0.016, mats=mats, mi=2)
    for sx in (-1, 1):
        # Fierce slanted blazing molten visor slits!
        add_plate_shard(
            f"visor_{sx}",
            (sx * 0.015, -0.268, 1.405), (sx * 0.145, -0.225, 1.448),
            (sx * 0.125, -0.232, 1.392), (sx * 0.25, -0.96, 0.0), 0.024, mats, 6, 0.012,
        )
        # Heavy curved forged Bull-Forge Horns sweeping out & forward from the anvil helm!
        add_curved_horn(
            f"forge_horn_{sx}",
            [
                (sx * 0.155, -0.06, 1.50),
                (sx * 0.275, -0.07, 1.54),
                (sx * 0.340, -0.14, 1.63),
                (sx * 0.315, -0.22, 1.72),
            ],
            [0.055, 0.044, 0.028],
            [0.040, 0.030, 0.018],
            (0, 0, 1),
            mats, base_mi=3, glow_mi=5,
        )

    # =========================================================================
    # 4. ENORMOUS 3D LAYERED VOLCANIC PAULDRON BUNKERS!
    # =========================================================================
    for sx in (-1, 1):
        p_rings = [
            ellipse_ring((sx * 0.42, 0.00, 1.08), 0.180, 0.200, n=6, rot_y=sx * -0.18),
            ellipse_ring((sx * 0.47, 0.00, 1.24), 0.225, 0.225, n=6, rot_y=sx * -0.25),
            ellipse_ring((sx * 0.50, 0.00, 1.37), 0.175, 0.185, n=6, rot_y=sx * -0.32),
        ]
        add_loft(f"pauldron_bunker_{sx}", p_rings, mats, mat_per_ring=[0, 3])

        # Heavy beveled basalt outer ridge plate + molten magma seam!
        add_plate_shard(
            f"pauldron_flange_{sx}",
            (sx * 0.40, -0.18, 1.28), (sx * 0.40, 0.18, 1.28),
            (sx * 0.74,  0.00, 1.32), (sx * 0.28, -0.08, 0.96), 0.095, mats, 0, 0.062,
        )
        # Tall volcanic iron shoulder wall flanking the helm
        add_plate_shard(
            f"pauldron_wall_{sx}",
            (sx * 0.34, -0.15, 1.32), (sx * 0.42, 0.15, 1.32),
            (sx * 0.48,  0.00, 1.54), (sx * 0.45, -0.20, 0.85), 0.080, mats, 2, 0.045,
        )
        # Glowing molten forge vent gem embedded in front of each pauldron!
        add_diamond_gem(
            f"pauldron_vent_{sx}",
            (sx * 0.46, -0.215, 1.23), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.055, 0.036, 0.075, mats, 5,
        )

    # =========================================================================
    # 5. COLOSSAL PILLAR-FORGE LEGS, BRONZE KNEE-SHIELDS & SPIKED SABATONS!
    # =========================================================================
    leg_specs = [
        ("R", -1, [
            (-0.18,  0.00, 0.66), (-0.24, -0.03, 0.48), (-0.27, -0.05, 0.36),
            (-0.30, -0.02, 0.20), (-0.32,  0.00, 0.08), (-0.33, -0.02, 0.02),
        ]),
        ("L",  1, [
            ( 0.18,  0.00, 0.66), ( 0.24, -0.02, 0.48), ( 0.27, -0.04, 0.36),
            ( 0.30,  0.00, 0.20), ( 0.32,  0.02, 0.08), ( 0.33,  0.00, 0.02),
        ]),
    ]
    for tag, sx, jts in leg_specs:
        add_limb_tube(
            f"leg_{tag}",
            jts,
            [
                (0.165, 0.165), (0.155, 0.158), (0.135, 0.140),
                (0.155, 0.162), (0.142, 0.150), (0.138, 0.152),
            ],
            mats, n=6, mat_per_seg=[0, 1, 2, 0, 1],
        )
        kn = Vector(jts[2])
        add_plate_shard(
            f"knee_{tag}",
            kn + Vector((sx * -0.11, -0.125, 0.095)), kn + Vector((sx * 0.11, -0.115, 0.095)),
            kn + Vector((sx * 0.01, -0.205, -0.12)), (sx * 0.22, -0.95, 0.18), 0.072, mats, 3, 0.048,
        )
        # Glowing magma knee-core slit
        add_diamond_gem(f"knee_magma_{tag}", kn + Vector((0, -0.185, 0.01)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.036, 0.026, 0.048, mats, 5)

        # Massive Flat-Grounded Industrial Sabaton Stompers at Z = 0.0!
        ft = Vector(jts[5])
        fwd_b = Vector((sx * 0.22, -0.975, 0.0)).normalized()
        side_b = Vector((0, 0, 1)).cross(fwd_b).normalized()
        boot_rings = [
            [ft + side_b * (-0.125) - fwd_b * 0.120 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.125) - fwd_b * 0.120 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.112) - fwd_b * 0.085 + Vector((0, 0,  0.115)),
             ft + side_b * (-0.112) - fwd_b * 0.085 + Vector((0, 0,  0.115))],
            [ft + side_b * (-0.140) + fwd_b * 0.115 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.140) + fwd_b * 0.115 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.105) + fwd_b * 0.100 + Vector((0, 0,  0.102)),
             ft + side_b * (-0.105) + fwd_b * 0.100 + Vector((0, 0,  0.102))],
            [ft + side_b * (-0.075) + fwd_b * 0.245 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.075) + fwd_b * 0.245 + Vector((0, 0, -0.02)),
             ft + side_b * ( 0.055) + fwd_b * 0.225 + Vector((0, 0,  0.045)),
             ft + side_b * (-0.055) + fwd_b * 0.225 + Vector((0, 0,  0.045))],
        ]
        add_loft(f"boot_{tag}", boot_rings, mats, mat_per_ring=[0, 3])

    # =========================================================================
    # 6. MASSIVE HYDRAULIC ARMS, CRUSHER FIST & TITANIC FORGE ANVIL-HAMMER!
    # =========================================================================
    # Right Arm (-X): Holding the Titanic Incandescent Forge Hammer!
    r_hand = Vector((-0.62, -0.24, 0.74))
    add_limb_tube(
        "arm_R",
        [(-0.44, 0.00, 1.18), (-0.52, -0.04, 1.02), (-0.56, -0.08, 0.90), (-0.60, -0.17, 0.80), r_hand],
        [(0.135, 0.135), (0.125, 0.125), (0.112, 0.112), (0.138, 0.138), (0.115, 0.115)],
        mats, n=6, mat_per_seg=[1, 0, 2, 3],
    )
    add_beveled_block("fist_R", r_hand, 0.18, 0.18, 0.17, bevel=0.028, mats=mats, mi=2)

    # Left Arm (+X): Oversized Hydraulic Magma Crusher Fist!
    l_hand = Vector((0.62, -0.20, 0.68))
    add_limb_tube(
        "arm_L",
        [(0.44, 0.00, 1.18), (0.52, -0.03, 1.02), (0.56, -0.07, 0.90), (0.60, -0.14, 0.78), l_hand],
        [(0.135, 0.135), (0.125, 0.125), (0.112, 0.112), (0.148, 0.148), (0.132, 0.132)],
        mats, n=6, mat_per_seg=[1, 0, 2, 3],
    )
    # Huge Hydraulic Crusher Gauntlet + Glowing Molten Knuckles + Articulated Fingers!
    add_beveled_block("gauntlet_L", l_hand + Vector((0.02, -0.02, -0.04)), 0.24, 0.24, 0.22, rot=(0.15, 0.0, -0.18), bevel=0.032, mats=mats, mi=0)
    add_diamond_gem("gauntlet_core_L", l_hand + Vector((0.12, -0.06, -0.03)), (0, -1, 0), (1, 0, 0), (0, 0, 1), 0.065, 0.036, 0.068, mats, 5)
    for fi, foff in enumerate((-0.055, 0.0, 0.055)):
        add_beveled_block(
            f"lknuckle_{fi}",
            l_hand + Vector((0.02, -0.13 + foff * 0.3, -0.15)),
            0.052, 0.058, 0.11, rot=(0.35, 0, 0), bevel=0.010, mats=mats, mi=3 if fi == 1 else 2,
        )

    # TITANIC INCANDESCENT FORGE ANVIL-HAMMER ("Marreta Titânica da Forja") in Right Hand (-X)!
    # Angled boldly outward & slightly sideways so the forged iron & magma-rune profile shines!
    h_dir = Vector((-0.24, -0.18, 0.954)).normalized()     # shaft rises outward-forward-up
    h_fwd = Vector((-0.58, -0.78, -0.22)).normalized()     # strike face angled 3/4 so both flanks & face read!
    h_side = h_dir.cross(h_fwd).normalized()
    h_fwd = h_side.cross(h_dir).normalized()

    hp_bot = r_hand - h_dir * 0.54
    hp_top = r_hand + h_dir * 0.72
    add_limb_tube(
        "hammer_shaft",
        [hp_bot, r_hand, hp_top],
        [(0.052, 0.052), (0.048, 0.048), (0.064, 0.064)],
        mats, n=8, mat_per_seg=[2, 1],
    )
    add_diamond_gem("hammer_pommel", hp_bot, h_side, h_fwd, h_dir, 0.075, 0.075, 0.095, mats, 3)

    # Colossal Sculpted Forged-Iron & Glowing-Magma-Rune Dual-Anvil Forge Hammer Head!
    hc = hp_top + h_dir * 0.05
    bm_h = bmesh.new()
    h_stations = [
        (-0.34, 0.08, 0.09, 2),   # rear beveled steel counter-spike
        (-0.22, 0.16, 0.17, 0),   # rear heavy basalt body
        (-0.04, 0.19, 0.20, 0),   # central anvil block
        ( 0.08, 0.19, 0.20, 5),   # glowing magma-vein band wrapping around the hammer!
        ( 0.22, 0.20, 0.20, 3),   # heavy forged bronze collar
        ( 0.32, 0.21, 0.21, 2),   # forged steel beveled strike-head rim (NOT flat yellow!)
    ]
    h_rings = []
    for f_off, w_s, w_d, _ in h_stations:
        c = hc + h_fwd * f_off
        ring = []
        oct_pts = [
            ( 0.70,  1.00), ( 1.00,  0.65), ( 1.00, -0.65), ( 0.70, -1.00),
            (-0.70, -1.00), (-1.00, -0.65), (-1.00,  0.65), (-0.70,  1.00),
        ]
        for os_x, od_y in oct_pts:
            ring.append(bm_h.verts.new(c + h_side * (os_x * w_s) + h_dir * (od_y * w_d)))
        h_rings.append(ring)

    for i in range(len(h_rings) - 1):
        ra, rb = h_rings[i], h_rings[i + 1]
        mi = h_stations[i + 1][3]
        for s in range(8):
            sn = (s + 1) % 8
            bm_h.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi

    v_rear = bm_h.verts.new(hc - h_fwd * 0.46)
    v_front = bm_h.verts.new(hc + h_fwd * 0.34)
    for s in range(8):
        sn = (s + 1) % 8
        bm_h.faces.new((h_rings[0][sn], h_rings[0][s], v_rear)).material_index = 4
        bm_h.faces.new((h_rings[-1][s], h_rings[-1][sn], v_front)).material_index = 0
    link_flat("hammer_head", bm_h, mats)

    # Recessed Incandescent Molten Rune Cross glowing on the forged dark-iron striking face!
    h_face_c = hc + h_fwd * 0.342
    add_diamond_gem("hammer_face_v", h_face_c, h_side, h_fwd, h_dir, 0.048, 0.025, 0.145, mats, 6)
    add_diamond_gem("hammer_face_h", h_face_c, h_dir, h_fwd, h_side, 0.048, 0.025, 0.145, mats, 5)
    # Top glowing magma crystal ridge crowning the hammer head
    add_diamond_gem("hammer_top_crest", hc + h_dir * 0.21, h_side, h_fwd, h_dir, 0.082, 0.145, 0.068, mats, 5)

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
    hero.name = "forge_titan_boss"

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in hero.bound_box:
        w = hero.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.66 / h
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
    print(f"[VULCANUS GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    # =========================================================================
    # 8. RENDER MULTI-ANGLE EEVEE PREVIEWS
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
        bg.inputs["Color"].default_value = (0.020, 0.015, 0.018, 1.0)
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

    add_light("key", "AREA", (-1.8, -3.4, 2.8), 190, (1.0, 0.94, 0.88), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.4, 1.8, 2.6), 155, (1.0, 0.45, 0.15), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 75, (0.95, 0.78, 0.65))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 44
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_vulcanus_v2_front34.png", Vector((0.85, -3.35, 1.40)), Vector((0.0, 0.0, 0.82))),
        ("preview_vulcanus_v2_left34.png",  Vector((-2.10, -2.65, 1.38)), Vector((0.0, 0.0, 0.82))),
        ("preview_vulcanus_v2_back.png",    Vector((0.85,  3.25, 1.48)), Vector((0.0, 0.0, 0.82))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW VULCANUS] Rendered {out_png}")


if __name__ == "__main__":
    build_vulcanus()
