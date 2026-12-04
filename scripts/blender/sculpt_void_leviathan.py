"""
Custom High-Craft Faceted Low-Poly Sculpt v4.1: Leviatã do Vazio (void_leviathan_boss.glb)
Refined directly against the user's reference concept art:
- Fierce narrow angular dragon head with heavy overhanging V-brow ridges,
  flush glowing neon purple-magenta slanted eyes, dark dorsal forehead crest,
  and subtle icy-cyan jaw/chin trim
- Tall, bold twin icy-cyan crown horns + dense layered dark-indigo-to-cyan
  swept dragon mane/frill framing the head (no porcupine gaps!)
- High-arching, sleek dark-indigo/violet jagged dragon wings with elongated
  sweeping cobalt-to-icy-cyan outer wingtips
- Proud upright torso with overlapping silver-lavender chevron belly plates
  and sculptural asymmetric flank crystals
- Thick coiled serpent base with organic faceting and bold sweeping cobalt/cyan
  crystal spikes (cleanly above the red pedestal, zero clipping).
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "void_leviathan_boss.glb"))
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\1b34e6d6-9197-4b4c-83fd-1c2c5d3ebefd\scratch"
PREVIEW_FRONT_PNG = os.path.join(PREVIEW_DIR, "preview_leviathan_v4_front.png")
PREVIEW_34_PNG = os.path.join(PREVIEW_DIR, "preview_leviathan_v4_34.png")


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.45, metallic=0.14, emission_hex=None, emission_strength=0.0):
    m = bpy.data.materials.new(name=name)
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


def catmull_rom(pts, samples_per_seg=3):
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


def set_flat(obj):
    for p in obj.data.polygons:
        p.use_smooth = False


def add_crystal_spike(
    name,
    base_pos,
    direction,
    length=0.28,
    base_w=0.11,
    base_d=0.075,
    mid_ratio=0.56,
    mid_scale=0.56,
    bend_vec=None,
    m_base=None,
    m_mid=None,
    m_tip=None,
    up_ref=None,
    tip_only_mat=False,
):
    """
    Crisp 4-sided faceted crystal prism tapering to a razor-sharp tip,
    with 3-zone material gradient: base -> mid -> saturated icy-cyan tip.
    """
    d = Vector(direction).normalized()
    ref = Vector(up_ref).normalized() if up_ref is not None else Vector((0.0, 0.0, 1.0))
    side = d.cross(ref)
    if side.length < 1e-4:
        side = d.cross(Vector((1.0, 0.0, 0.0)))
    side.normalize()
    up = side.cross(d).normalized()

    bp = Vector(base_pos)
    bend = Vector(bend_vec) if bend_vec is not None else Vector((0.0, 0.0, 0.0))

    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    b0 = bp - d * 0.03
    b_ring = [
        bm.verts.new(b0 + up * (base_w * 0.55)),
        bm.verts.new(b0 + side * (base_d * 0.55)),
        bm.verts.new(b0 - up * (base_w * 0.55)),
        bm.verts.new(b0 - side * (base_d * 0.55)),
    ]

    mc = bp + d * (length * mid_ratio) + bend * 0.42
    m_ring = [
        bm.verts.new(mc + up * (base_w * 0.55 * mid_scale)),
        bm.verts.new(mc + side * (base_d * 0.55 * mid_scale)),
        bm.verts.new(mc - up * (base_w * 0.55 * mid_scale)),
        bm.verts.new(mc - side * (base_d * 0.55 * mid_scale)),
    ]

    tip = bm.verts.new(bp + d * length + bend)

    for i in range(4):
        inext = (i + 1) % 4
        f0 = bm.faces.new((b_ring[i], b_ring[inext], m_ring[inext], m_ring[i]))
        if tip_only_mat:
            f0.material_index = 0
        else:
            f0.material_index = 0 if m_mid is None else (1 if i in (0, 3) else 0)
        f1 = bm.faces.new((m_ring[i], m_ring[inext], tip))
        f1.material_index = 2 if m_mid is not None else 1

    fcap = bm.faces.new((b_ring[3], b_ring[2], b_ring[1], b_ring[0]))
    fcap.material_index = 0

    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(m_base)
    if m_mid is not None:
        obj.data.materials.append(m_mid)
    obj.data.materials.append(m_tip)
    set_flat(obj)
    return obj


def add_faceted_wing(sx, m_navy_dk, m_navy, m_violet_dk, m_violet, m_blue_mid, m_cyan_mid, m_cyan_tip):
    """
    Build one sleek, high-arching jagged crystalline dragon wing (sx = -1 left, +1 right).
    Dark midnight-indigo & deep violet upper arm/membrane transitioning into
    cobalt blue scallops and elongated razor-sharp icy-cyan outer blades.
    """
    def P(x, y, z):
        return Vector((sx * x, y, z))

    shoulder  = P(0.14,  0.07, 0.84)
    elbow     = P(0.30,  0.11, 0.96)
    wrist     = P(0.49,  0.06, 1.15)   # high sleek angular wing-wrist apex

    # Elongated sweeping dragon wing fingers (matching reference curve!)
    f1_mid    = P(0.78,  0.02, 1.02)
    f1_tip    = P(1.04, -0.04, 0.82)   # razor-sharp outer leading tip

    f2_mid    = P(0.75,  0.04, 0.86)
    f2_tip    = P(0.95, -0.02, 0.50)   # long dramatic downward-sweeping outer blade

    f3_mid    = P(0.58,  0.07, 0.82)
    f3_tip    = P(0.67,  0.05, 0.62)   # mid jagged point

    f4_mid    = P(0.41,  0.09, 0.82)
    f4_tip    = P(0.44,  0.08, 0.67)   # inner jagged point

    # Deep dramatic scallop notches
    n12       = P(0.74,  0.03, 0.84)
    n23       = P(0.66,  0.06, 0.77)
    n34       = P(0.50,  0.09, 0.79)
    inner_att = P(0.21,  0.06, 0.72)

    # Extra intermediate tip vertices so ONLY the narrow outer tips turn bright cyan!
    f1_pre    = f1_mid.lerp(f1_tip, 0.42)
    f2_pre    = f2_mid.lerp(f2_tip, 0.44)
    f3_pre    = f3_mid.lerp(f3_tip, 0.45)

    mesh = bpy.data.meshes.new(f"wing_membrane_{sx}")
    bm = bmesh.new()

    pts = [
        shoulder,   # 0
        elbow,      # 1
        wrist,      # 2
        f1_mid,     # 3
        f1_pre,     # 4
        f1_tip,     # 5
        n12,        # 6
        f2_mid,     # 7
        f2_pre,     # 8
        f2_tip,     # 9
        n23,        # 10
        f3_mid,     # 11
        f3_pre,     # 12
        f3_tip,     # 13
        n34,        # 14
        f4_mid,     # 15
        f4_tip,     # 16
        inner_att,  # 17
    ]
    thicks = [
        0.036, 0.032, 0.030,
        0.020, 0.012, 0.004,
        0.014, 0.020, 0.012, 0.004,
        0.014, 0.018, 0.011, 0.004,
        0.014, 0.018, 0.004,
        0.024,
    ]

    front_v = [bm.verts.new(p + Vector((0.0, -th, 0.0))) for p, th in zip(pts, thicks)]
    back_v  = [bm.verts.new(p + Vector((0.0,  th, 0.0))) for p, th in zip(pts, thicks)]

    # Mats: 0=navy_dk, 1=navy, 2=violet_dk, 3=violet, 4=blue_mid, 5=cyan_mid, 6=cyan_tip
    tris = [
        # Inner bay (deep midnight-indigo & dark violet)
        (0, 1, 15, 0),
        (0, 15, 17, 1),
        (17, 15, 16, 2),
        # Elbow-wrist bay (rich dark indigo-violet)
        (1, 2, 11, 1),
        (1, 11, 14, 2),
        (1, 14, 15, 2),
        (14, 16, 15, 4),
        # Mid bay (violet -> cobalt -> cyan tip)
        (2, 7, 11, 2),
        (11, 12, 14, 3),
        (11, 10, 12, 4),
        (12, 13, 14, 5),
        (12, 10, 13, 5),
        # Outer-mid bay (dark violet upper -> cobalt mid -> bright cyan sweeping tip)
        (2, 3, 7, 2),
        (7, 10, 11, 3),
        (7, 8, 10, 4),
        (8, 9, 10, 6),
        # Outer leading bay (violet -> cobalt -> razor icy-cyan outer tips)
        (3, 4, 6, 4),
        (3, 6, 7, 3),
        (4, 5, 6, 6),
        (6, 8, 7, 5),
        (6, 9, 8, 6),
    ]

    for a, b, c, mi in tris:
        if sx > 0:
            ff = bm.faces.new((front_v[a], front_v[b], front_v[c]))
            fb = bm.faces.new((back_v[a], back_v[c], back_v[b]))
        else:
            ff = bm.faces.new((front_v[a], front_v[c], front_v[b]))
            fb = bm.faces.new((back_v[a], back_v[b], back_v[c]))
        ff.material_index = mi
        fb.material_index = mi

    perim = [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 13, 14, 16, 17]
    for i in range(len(perim)):
        u = perim[i]
        v = perim[(i + 1) % len(perim)]
        mi_edge = 6 if (u in (5, 9, 13) or v in (5, 9, 13)) else (4 if u in (4, 6, 8, 10) else 1)
        if sx > 0:
            f = bm.faces.new((front_v[u], back_v[u], back_v[v], front_v[v]))
        else:
            f = bm.faces.new((front_v[v], back_v[v], back_v[u], front_v[u]))
        f.material_index = mi_edge

    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    wing_obj = bpy.data.objects.new(f"wing_membrane_{sx}", mesh)
    bpy.context.scene.collection.objects.link(wing_obj)
    for mm in (m_navy_dk, m_navy, m_violet_dk, m_violet, m_blue_mid, m_cyan_mid, m_cyan_tip):
        wing_obj.data.materials.append(mm)
    set_flat(wing_obj)

    # Sleek faceted wing arm & finger ribs
    def add_bone(bname, pa, pb, r0, r1, mat0, mat1):
        d = pb - pa
        ln = d.length
        if ln < 1e-4:
            return
        add_crystal_spike(
            bname,
            pa,
            d.normalized(),
            length=ln,
            base_w=r0 * 2.0,
            base_d=r0 * 1.6,
            mid_ratio=0.55,
            mid_scale=max(0.22, r1 / max(0.001, r0)),
            m_base=mat0,
            m_mid=mat1,
            m_tip=mat1,
            up_ref=Vector((0, -1, 0)),
        )

    add_bone(f"wing_arm1_{sx}", shoulder, elbow, 0.048, 0.042, m_navy_dk, m_navy)
    add_bone(f"wing_arm2_{sx}", elbow, wrist, 0.044, 0.036, m_navy, m_violet_dk)
    add_bone(f"wing_lead1_{sx}", wrist, f1_mid, 0.034, 0.024, m_violet_dk, m_violet)
    add_bone(f"wing_lead2_{sx}", f1_mid, f1_tip, 0.025, 0.006, m_blue_mid, m_cyan_tip)
    add_bone(f"wing_f2a_{sx}", wrist, f2_mid, 0.028, 0.020, m_violet_dk, m_blue_mid)
    add_bone(f"wing_f2b_{sx}", f2_mid, f2_tip, 0.024, 0.006, m_cyan_mid, m_cyan_tip)
    add_bone(f"wing_f3_{sx}", f3_mid, f3_tip, 0.020, 0.006, m_blue_mid, m_cyan_mid)


def add_chevron_belly_plate(name, center, fwd_dir, up_dir, width=0.19, height=0.13, depth=0.048, mat=None):
    """
    Crisp interlocking V-shaped silver-lavender armor plate hugging the front of the chest & neck.
    """
    f = Vector(fwd_dir).normalized()
    u = Vector(up_dir).normalized()
    r = f.cross(u).normalized()
    u = r.cross(f).normalized()
    c = Vector(center)

    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    top_c   = bm.verts.new(c + u * (height * 0.42) + f * (depth * 0.85))
    top_r   = bm.verts.new(c + u * (height * 0.56) + r * (width * 0.50) + f * (depth * 0.14))
    top_l   = bm.verts.new(c + u * (height * 0.56) - r * (width * 0.50) + f * (depth * 0.14))
    mid_r   = bm.verts.new(c - u * (height * 0.05) + r * (width * 0.44) + f * (depth * 0.24))
    mid_l   = bm.verts.new(c - u * (height * 0.05) - r * (width * 0.44) + f * (depth * 0.24))
    bot_c   = bm.verts.new(c - u * (height * 0.68) + f * (depth * 1.00))

    b_top_c = bm.verts.new(c + u * (height * 0.42) - f * (depth * 0.55))
    b_mid_r = bm.verts.new(c + r * (width * 0.42) - f * (depth * 0.55))
    b_mid_l = bm.verts.new(c - r * (width * 0.42) - f * (depth * 0.55))
    b_bot_c = bm.verts.new(c - u * (height * 0.60) - f * (depth * 0.55))

    bm.faces.new((top_c, top_r, mid_r))
    bm.faces.new((top_c, mid_r, bot_c))
    bm.faces.new((top_c, mid_l, top_l))
    bm.faces.new((top_c, bot_c, mid_l))

    bm.faces.new((top_r, b_mid_r, mid_r))
    bm.faces.new((mid_r, b_mid_r, b_bot_c, bot_c))
    bm.faces.new((top_l, mid_l, b_mid_l))
    bm.faces.new((mid_l, bot_c, b_bot_c, b_mid_l))
    bm.faces.new((top_c, b_top_c, b_mid_r, top_r))
    bm.faces.new((top_c, top_l, b_mid_l, b_top_c))

    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    set_flat(obj)
    return obj


def build_leviathan_v4():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # CALIBRATED REFERENCE PALETTE (Deep Midnight Indigo + Saturated Sapphire/Cyan)
    # =========================================================================
    m_navy       = make_mat("lev_navy",       0x171B42, roughness=0.46, metallic=0.16)
    m_navy_dk    = make_mat("lev_navy_dk",    0x0D102A, roughness=0.52, metallic=0.18)
    m_navy_hi    = make_mat("lev_navy_hi",    0x242A60, roughness=0.42, metallic=0.16)
    m_violet_dk  = make_mat("lev_violet_dk",  0x26205E, roughness=0.40, metallic=0.15)
    m_violet     = make_mat("lev_violet",     0x3B2E8C, roughness=0.36, metallic=0.15, emission_hex=0x2F2278, emission_strength=0.12)
    m_blue_mid   = make_mat("lev_blue_mid",   0x1C58C4, roughness=0.28, metallic=0.14, emission_hex=0x1B54BE, emission_strength=0.22)
    m_cyan_mid   = make_mat("lev_cyan_mid",   0x2890F2, roughness=0.22, metallic=0.12, emission_hex=0x2488EB, emission_strength=0.38)
    m_cyan_tip   = make_mat("lev_cyan_tip",   0x58CAFF, roughness=0.18, metallic=0.08, emission_hex=0x46BEFF, emission_strength=0.58)
    m_belly_hi   = make_mat("lev_belly_hi",   0x9BA2C8, roughness=0.48, metallic=0.06)
    m_belly_lo   = make_mat("lev_belly_lo",   0x787FA6, roughness=0.52, metallic=0.06)
    m_eye_mag    = make_mat("lev_eye_mag",    0xD82BFF, roughness=0.06, metallic=0.05, emission_hex=0xE42AFF, emission_strength=3.60)

    # =========================================================================
    # 1. THICK SYMMETRICAL COILED SERPENT BASE + PROUD UPRIGHT TORSO & NECK
    # =========================================================================
    ctrl_pts = [
        # Tail tip tucked cleanly at outer front-right
        ( 0.62, -0.22, 0.08),
        ( 0.64,  0.10, 0.16),
        ( 0.48,  0.42, 0.22),
        ( 0.06,  0.49, 0.24),
        (-0.44,  0.34, 0.23),
        # Far-left broad coil sweeping around front
        (-0.63, -0.02, 0.20),
        (-0.44, -0.37, 0.16),
        (-0.04, -0.44, 0.15),
        ( 0.34, -0.26, 0.19),
        # Inner coil rising smoothly into center torso
        ( 0.24,  0.04, 0.30),
        ( 0.07,  0.06, 0.46),
        # Proud upright chest & graceful neck
        ( 0.00,  0.04, 0.68),
        ( 0.00,  0.06, 0.92),
        ( 0.00,  0.03, 1.12),
        ( 0.00, -0.06, 1.24),  # head attachment
    ]
    ctrl_r = [
        0.042, 0.095, 0.145, 0.174, 0.194,
        0.208, 0.214, 0.210, 0.196,
        0.184, 0.180,
        0.182, 0.154, 0.126, 0.110,
    ]

    raw_pts = catmull_rom(ctrl_pts, samples_per_seg=3)
    raw_r = []
    for i in range(len(ctrl_r) - 1):
        for s in range(3):
            t = s / 3.0
            raw_r.append(ctrl_r[i] * (1.0 - t) + ctrl_r[i + 1] * t)
    raw_r.append(ctrl_r[-1])
    n_rings = len(raw_pts)

    mesh = bpy.data.meshes.new("leviathan_body")
    bm = bmesh.new()
    rng = random.Random(42)

    profile = [
        ( 0.00,  1.16),
        ( 0.78,  0.74),
        ( 1.12,  0.02),
        ( 0.78, -0.70),
        ( 0.00, -0.92),
        (-0.78, -0.70),
        (-1.12,  0.02),
        (-0.78,  0.74),
    ]

    rings = []
    ring_frames = []
    coil_end_idx = 29

    for i in range(n_rings):
        p = raw_pts[i]
        r = raw_r[i]
        tang = (raw_pts[min(n_rings - 1, i + 1)] - raw_pts[max(0, i - 1)]).normalized()

        if i < coil_end_idx:
            up_hint = Vector((0.0, 0.0, 1.0))
        else:
            up_hint = Vector((0.0, 1.0, 0.18)).normalized()

        side = tang.cross(up_hint)
        if side.length < 1e-4:
            side = Vector((1.0, 0.0, 0.0))
        side.normalize()
        up = side.cross(tang).normalized()
        ring_frames.append((p, tang, side, up, r))

        rv = []
        for s_idx, (su, sv) in enumerate(profile):
            jit = 1.0 + (rng.uniform(-0.065, 0.065) if s_idx not in (0, 4) else 0.0)
            vp = p + side * (su * r * jit) + up * (sv * r * jit)
            if i < coil_end_idx and vp.z < 0.015:
                vp.z = 0.015
            rv.append(bm.verts.new(vp))
        rings.append(rv)

    for i in range(n_rings - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(8):
            sn = (s + 1) % 8
            h_val = (i * 3 + s * 5) % 7
            if h_val in (0, 3):
                mi = 0
            elif h_val in (1, 4):
                mi = 1
            elif h_val == 2:
                mi = 2
            else:
                mi = 3

            if (i + s) % 2 == 0:
                f1 = bm.faces.new((ra[s], ra[sn], rb[sn]))
                f2 = bm.faces.new((ra[s], rb[sn], rb[s]))
            else:
                f1 = bm.faces.new((ra[s], ra[sn], rb[s]))
                f2 = bm.faces.new((ra[sn], rb[sn], rb[s]))
            f1.material_index = mi
            f2.material_index = (mi + 1) % 4 if (i + s) % 3 == 0 else mi

    ct0 = bm.verts.new(raw_pts[0] + Vector((0.06, -0.05, -0.01)))
    ct1 = bm.verts.new(raw_pts[-1])
    for s in range(8):
        sn = (s + 1) % 8
        bm.faces.new((rings[0][sn], rings[0][s], ct0)).material_index = 1
        bm.faces.new((rings[-1][s], rings[-1][sn], ct1)).material_index = 0

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    body_obj = bpy.data.objects.new("leviathan_body", mesh)
    bpy.context.scene.collection.objects.link(body_obj)
    for mm in (m_navy, m_navy_dk, m_navy_hi, m_violet_dk):
        body_obj.data.materials.append(mm)
    set_flat(body_obj)

    # =========================================================================
    # 2. OVERLAPPING SILVER-LAVENDER CHEVRON BELLY ARMOR PLATES
    # =========================================================================
    belly_specs = [
        (Vector((0.00, -0.100, 1.11)), 0.132, 0.112, 0.044, m_belly_hi),
        (Vector((0.00, -0.112, 1.00)), 0.168, 0.122, 0.048, m_belly_lo),
        (Vector((0.00, -0.122, 0.88)), 0.200, 0.132, 0.052, m_belly_hi),
        (Vector((0.00, -0.130, 0.75)), 0.214, 0.140, 0.056, m_belly_lo),
        (Vector((0.00, -0.128, 0.62)), 0.192, 0.136, 0.052, m_belly_hi),
        (Vector((0.00, -0.118, 0.50)), 0.148, 0.122, 0.046, m_belly_lo),
    ]
    for b_idx, (bpos, bw, bh, bd, bmat) in enumerate(belly_specs):
        add_chevron_belly_plate(
            f"belly_plate_{b_idx}",
            bpos,
            fwd_dir=Vector((0.0, -1.0, -0.05)),
            up_dir=Vector((0.0, 0.0, 1.0)),
            width=bw,
            height=bh,
            depth=bd,
            mat=bmat,
        )

    # =========================================================================
    # 3. DRAMATIC SLEEK CRYSTALLINE DRAGON WINGS (LEFT & RIGHT)
    # =========================================================================
    for sx in (-1, 1):
        add_faceted_wing(sx, m_navy_dk, m_navy, m_violet_dk, m_violet, m_blue_mid, m_cyan_mid, m_cyan_tip)

    # =========================================================================
    # 4. FIERCE ANGULAR DRAGON HEAD + FLUSH PURPLE EYES + TALL CROWN HORNS
    #    + DENSE LAYERED SWEPT DRAGON MANE
    # =========================================================================
    hp = Vector((0.0, -0.12, 1.28))
    fwd = Vector((0.0, -0.92, -0.39)).normalized()   # fierce menacing downward tilt
    up_h = Vector((0.0, -0.39, 0.92)).normalized()
    right_h = fwd.cross(up_h).normalized()

    def build_hull(name, v_local, f_idx, mats, face_mats=None):
        msh = bpy.data.meshes.new(name)
        b = bmesh.new()
        bv = [b.verts.new(hp + right_h * vx + fwd * vy + up_h * vz) for (vx, vy, vz) in v_local]
        for fi, f in enumerate(f_idx):
            nf = b.faces.new([bv[k] for k in f])
            if face_mats is not None:
                nf.material_index = face_mats[fi]
        bmesh.ops.triangulate(b, faces=list(b.faces))
        b.normal_update()
        b.to_mesh(msh)
        b.free()
        o = bpy.data.objects.new(name, msh)
        bpy.context.scene.collection.objects.link(o)
        for mm in mats:
            o.data.materials.append(mm)
        set_flat(o)
        return o

    # Fierce narrow viper-dragon skull with heavy scowling V-brow overhangs & tapered snout
    skull_v = [
        ( 0.00, -0.14,  0.18),  # 0 back crown
        ( 0.14, -0.10,  0.12),  # 1 back upper-r
        ( 0.16, -0.06, -0.02),  # 2 back cheek-r
        (-0.16, -0.06, -0.02),  # 3 back cheek-l
        (-0.14, -0.10,  0.12),  # 4 back upper-l
        ( 0.00,  0.08,  0.17),  # 5 forehead apex
        ( 0.13,  0.10,  0.09),  # 6 heavy outer brow-r (high!)
        ( 0.11,  0.13, -0.04),  # 7 mid cheek/jaw-r
        (-0.11,  0.13, -0.04),  # 8 mid cheek/jaw-l
        (-0.13,  0.10,  0.09),  # 9 heavy outer brow-l (high!)
        ( 0.00,  0.22,  0.04),  # 10 inner brow / nasal bridge (dipped for fierce V-scowl!)
        ( 0.055, 0.27, -0.04),  # 11 snout side-r
        (-0.055, 0.27, -0.04),  # 12 snout side-l
        ( 0.00,  0.34, -0.06),  # 13 sharp snout tip
        ( 0.00,  0.16, -0.12),  # 14 lower chin center
        ( 0.00, -0.04, -0.13),  # 15 under-jaw back
    ]
    skull_f = [
        (0, 1, 6, 5), (1, 2, 7, 6), (0, 5, 9, 4), (4, 9, 8, 3),
        (5, 6, 10), (5, 10, 9), (6, 7, 11, 10), (9, 10, 12, 8),
        (10, 11, 13), (10, 13, 12),
        (11, 14, 13), (12, 13, 14),
        (7, 14, 11), (8, 12, 14),
        (2, 15, 7), (7, 15, 14), (3, 8, 15), (8, 14, 15),
        (0, 4, 3, 2, 1), (2, 3, 15),
    ]
    skull_fm = [
        0, 1, 0, 1,
        2, 2, 0, 0,
        2, 2,
        1, 1,
        1, 1,
        1, 1, 1, 1,
        1, 1,
    ]
    build_hull("head_skull", skull_v, skull_f, [m_navy, m_navy_dk, m_navy_hi], skull_fm)

    # Dark faceted central forehead dorsal crest rising between the twin cyan horns
    add_crystal_spike(
        "forehead_crest_front",
        hp + fwd * 0.03 + up_h * 0.14,
        (up_h * 0.94 - fwd * 0.34).normalized(),
        length=0.22,
        base_w=0.11,
        base_d=0.070,
        m_base=m_navy_dk,
        m_mid=m_navy,
        m_tip=m_navy_hi,
    )
    add_crystal_spike(
        "forehead_crest_rear",
        hp - fwd * 0.06 + up_h * 0.15,
        (up_h * 0.88 - fwd * 0.46).normalized(),
        length=0.26,
        base_w=0.115,
        base_d=0.075,
        m_base=m_navy_dk,
        m_mid=m_navy,
        m_tip=m_violet_dk,
    )

    # Subtle crisp icy-cyan chin/jawline crystal trim
    add_crystal_spike(
        "chin_crystal_center",
        hp + fwd * 0.25 - up_h * 0.085,
        (-up_h * 0.78 + fwd * 0.62).normalized(),
        length=0.075,
        base_w=0.044,
        base_d=0.036,
        m_base=m_blue_mid,
        m_mid=m_cyan_mid,
        m_tip=m_cyan_tip,
    )

    for sx in (-1, 1):
        # Sleek, FLUSH slanted glowing neon purple-magenta eyes tucked right under the brow!
        eye_v = [
            (sx * 0.038, 0.205,  0.008),  # inner lower corner (near nose)
            (sx * 0.098, 0.160,  0.048),  # outer upper corner (fierce slant!)
            (sx * 0.072, 0.198,  0.036),  # upper ridge
            (sx * 0.072, 0.192,  0.004),  # lower ridge
            (sx * 0.068, 0.145,  0.025),  # recessed back anchor inside skull
        ]
        eye_f = [(0, 2, 1), (0, 1, 3), (0, 4, 2), (2, 4, 1), (1, 4, 3), (3, 4, 0)]
        if sx < 0:
            eye_f = [(c, b, a) for (a, b, c) in eye_f]
        build_hull(f"eye_glow_{sx}", eye_v, eye_f, [m_eye_mag])

        # Heavy overhanging angular brow crest plate above each eye (adds fierce scowl!)
        add_crystal_spike(
            f"brow_ridge_{sx}",
            hp + right_h * (sx * 0.04) + fwd * 0.18 + up_h * 0.045,
            (right_h * (sx * 0.80) + up_h * 0.48 - fwd * 0.36).normalized(),
            length=0.14,
            base_w=0.056,
            base_d=0.040,
            m_base=m_navy_dk,
            m_mid=m_navy,
            m_tip=m_navy_hi,
        )

        # TALL, BOLD TWIN ICY-CYAN CROWN HORNS (signature silhouette!)
        add_crystal_spike(
            f"crown_horn_main_{sx}",
            hp + right_h * (sx * 0.088) - fwd * 0.02 + up_h * 0.14,
            (up_h * 0.92 + right_h * (sx * 0.30) - fwd * 0.24).normalized(),
            length=0.42,
            base_w=0.115,
            base_d=0.085,
            mid_ratio=0.45,
            mid_scale=0.62,
            m_base=m_violet,
            m_mid=m_cyan_mid,
            m_tip=m_cyan_tip,
        )
        # Smaller secondary inner crystal tine behind the main horn
        add_crystal_spike(
            f"crown_horn_rear_{sx}",
            hp + right_h * (sx * 0.050) - fwd * 0.10 + up_h * 0.16,
            (up_h * 0.90 + right_h * (sx * 0.18) - fwd * 0.40).normalized(),
            length=0.24,
            base_w=0.068,
            base_d=0.050,
            m_base=m_navy,
            m_mid=m_blue_mid,
            m_tip=m_cyan_mid,
        )

        # DENSE LAYERED SWEPT DRAGON MANE / FRILL (dark indigo base -> blue -> cyan outer tips!)
        # Broad dark-indigo inner ruff plates filling the silhouette seamlessly behind the face
        mane_inner = [
            ("i0", (sx * 0.09, -0.07,  0.14), (sx * 0.58, -0.26,  0.77), 0.32, 0.155),
            ("i1", (sx * 0.11, -0.08,  0.09), (sx * 0.78, -0.26,  0.56), 0.33, 0.160),
            ("i2", (sx * 0.12, -0.08,  0.02), (sx * 0.90, -0.24,  0.34), 0.30, 0.155),
            ("i3", (sx * 0.12, -0.07, -0.04), (sx * 0.92, -0.22, -0.08), 0.25, 0.140),
            ("i4", (sx * 0.10, -0.06, -0.10), (sx * 0.76, -0.20, -0.58), 0.21, 0.120),
        ]
        for tag, (ox, oy, oz), (dx, dy, dz), mlen, mw in mane_inner:
            pos = hp + right_h * ox + fwd * oy + up_h * oz
            mdir = (right_h * dx + fwd * dy + up_h * dz).normalized()
            add_crystal_spike(
                f"mane_inner_{tag}_{sx}",
                pos,
                mdir,
                length=mlen,
                base_w=mw,
                base_d=mw * 0.65,
                mid_ratio=0.58,
                mid_scale=0.62,
                m_base=m_navy_dk,
                m_mid=m_navy,
                m_tip=m_violet_dk,
            )

        # Outer swept crystalline frill tips (flaring wide at upper temple, compact along jaw!)
        mane_outer = [
            ("top",     (sx * 0.13, -0.06,  0.14), (sx * 0.72, -0.20,  0.66), 0.36, 0.125, m_navy,     m_blue_mid, m_cyan_tip),
            ("utemple", (sx * 0.15, -0.06,  0.08), (sx * 0.88, -0.18,  0.44), 0.32, 0.118, m_navy,     m_blue_mid, m_cyan_tip),
            ("temple",  (sx * 0.15, -0.05,  0.02), (sx * 0.95, -0.16,  0.18), 0.26, 0.108, m_navy_hi,  m_blue_mid, m_cyan_tip),
            ("cheek",   (sx * 0.14, -0.04, -0.03), (sx * 0.94, -0.15, -0.14), 0.22, 0.095, m_navy_hi,  m_cyan_mid, m_cyan_tip),
            ("jaw",     (sx * 0.11, -0.03, -0.08), (sx * 0.76, -0.14, -0.62), 0.20, 0.084, m_navy_hi,  m_cyan_mid, m_cyan_tip),
        ]
        for tag, (ox, oy, oz), (dx, dy, dz), mlen, mw, mb, mm, mt in mane_outer:
            pos = hp + right_h * ox + fwd * oy + up_h * oz
            mdir = (right_h * dx + fwd * dy + up_h * dz).normalized()
            add_crystal_spike(
                f"mane_outer_{tag}_{sx}",
                pos,
                mdir,
                length=mlen,
                base_w=mw,
                base_d=mw * 0.58,
                mid_ratio=0.62,
                mid_scale=0.56,
                m_base=mb,
                m_mid=mm,
                m_tip=mt,
                tip_only_mat=True,
            )

    # =========================================================================
    # 5. SCULPTURAL CHEST/FLANK CRYSTALS & COILED TAIL CRYSTAL SPIKES
    # =========================================================================
    # Sleek, sculptural slightly-asymmetric flank crystals framing the chest (not blocking wings!)
    flank_crystals = [
        # (sx, pos, dir, length, width)
        (-1, Vector((-0.16, -0.03, 0.76)), Vector((-0.44, -0.18, 0.88)), 0.25, 0.092),
        ( 1, Vector(( 0.16, -0.03, 0.70)), Vector(( 0.52, -0.18, 0.84)), 0.28, 0.098),
        (-1, Vector((-0.18, -0.06, 0.50)), Vector((-0.42, -0.20, 0.88)), 0.28, 0.105),
        ( 1, Vector(( 0.18, -0.06, 0.48)), Vector(( 0.76, -0.22, 0.62)), 0.30, 0.110),
    ]
    for f_i, (sx, fpos, fdir, flen, fw) in enumerate(flank_crystals):
        add_crystal_spike(
            f"flank_crystal_{f_i}",
            fpos,
            fdir.normalized(),
            length=flen,
            base_w=fw,
            base_d=fw * 0.70,
            mid_ratio=0.54,
            m_base=m_navy_hi,
            m_mid=m_blue_mid,
            m_tip=m_cyan_tip,
        )

    # Bold Crystalline Spikes along the Coiled Serpent Base (cleanly above pedestal!)
    coil_spike_indices = [3, 6, 10, 14, 17, 21, 25]
    for idx in coil_spike_indices:
        p, tang, side, up, r = ring_frames[idx]
        rad = Vector((p.x, p.y, 0.0))
        rad = rad.normalized() if rad.length > 0.05 else Vector((1.0, 0.0, 0.0))
        sp_dir = (rad * 0.60 + Vector((0.0, 0.0, 0.80))).normalized()
        add_crystal_spike(
            f"coil_crystal_{idx}",
            p + sp_dir * (r * 0.64),
            sp_dir,
            length=0.30 if idx in (3, 14, 17) else 0.25,
            base_w=0.112,
            base_d=0.076,
            bend_vec=-tang * 0.06,
            m_base=m_navy,
            m_mid=m_blue_mid,
            m_tip=m_cyan_tip,
        )

    # Signature front-bottom diagonal cyan crystal shard sweeping across the front coil (NO bottom clipping!)
    add_crystal_spike(
        "front_coil_blade_main",
        Vector((-0.10, -0.45, 0.26)),
        Vector((0.46, -0.28, -0.60)).normalized(),
        length=0.34,
        base_w=0.105,
        base_d=0.068,
        m_base=m_navy_hi,
        m_mid=m_cyan_mid,
        m_tip=m_cyan_tip,
    )
    # Sharp outer bottom-right tail tip crystal blade
    add_crystal_spike(
        "tail_tip_crystal",
        Vector((0.55, -0.22, 0.12)),
        Vector((0.92, -0.34, -0.10)).normalized(),
        length=0.30,
        base_w=0.095,
        base_d=0.065,
        m_base=m_blue_mid,
        m_mid=m_cyan_mid,
        m_tip=m_cyan_tip,
    )
    # Bold dramatic cyan crystal clusters along the left & right outer coils (matching reference silhouette!)
    extra_coil_spikes = [
        ("coil_r_big",  Vector(( 0.42, -0.24, 0.22)), Vector(( 0.44, -0.18, 0.88)), 0.36, 0.120),
        ("coil_r_mid",  Vector(( 0.56,  0.02, 0.22)), Vector(( 0.52,  0.04, 0.85)), 0.30, 0.108),
        ("coil_l_big",  Vector((-0.56, -0.04, 0.24)), Vector((-0.44, -0.14, 0.88)), 0.35, 0.118),
        ("coil_l_mid",  Vector((-0.60,  0.14, 0.24)), Vector((-0.56,  0.10, 0.82)), 0.28, 0.102),
    ]
    for ename, epos, edir, elen, ew in extra_coil_spikes:
        add_crystal_spike(
            ename,
            epos,
            edir.normalized(),
            length=elen,
            base_w=ew,
            base_d=ew * 0.68,
            m_base=m_navy_hi,
            m_mid=m_blue_mid,
            m_tip=m_cyan_tip,
        )

    # =========================================================================
    # 6. NORMALIZE & EXPORT COMPACT .GLB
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
    print(f"[SCULPT V4.1 GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes)")

    # =========================================================================
    # 7. RENDER FRONT & 3/4 PREVIEWS FOR VISUAL INSPECTION
    # =========================================================================
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 768
    scene.render.resolution_y = 768

    world = bpy.data.worlds.new("W")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.020, 0.038, 1.0)
        bg.inputs["Strength"].default_value = 0.80

    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.52, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xd63e42, roughness=0.38))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.2, 2.5), 220, (0.85, 0.92, 1.0), (0.85, 0.0, -0.45))
    add_light("rim_l", "AREA", (-2.6, 1.8, 2.4), 170, (0.35, 0.72, 1.0), (1.0, 0.0, -2.4))
    add_light("rim_r", "AREA", (2.6, 1.8, 2.4), 170, (0.45, 0.65, 1.0), (1.0, 0.0, 2.4))
    add_light("fill", "POINT", (1.6, -2.4, 1.1), 85, (0.58, 0.56, 0.98))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 45
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    cam.location = Vector((0.0, -3.15, 0.95))
    direction = Vector((0.0, 0.0, 0.74)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = PREVIEW_FRONT_PNG
    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW V4.1 FRONT] Rendered {PREVIEW_FRONT_PNG}")

    cam.location = Vector((2.35, -2.35, 1.40))
    direction = Vector((0.0, 0.0, 0.72)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = PREVIEW_34_PNG
    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW V4.1 3/4] Rendered {PREVIEW_34_PNG}")


if __name__ == "__main__":
    build_leviathan_v4()
