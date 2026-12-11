"""
Bespoke Chibi Hero Sculptor — Batch A: 6 Melee & Tank Classes (100% from scratch in Blender 5.3)
1. paladin          (Paladino)
2. berserker        (Berserker)
3. lancer           (Lanceiro)
4. cavaleiro        (Cavaleiro — Mounted Chibi Knight on Armored Chibi Warhorse)
5. void_executioner (Samurai do Vazio)
6. ceifador         (Ceifador)
"""
import math
import os
import sys
import bmesh
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from chibi_sculpt_utils import (
    clear_scene,
    make_mat,
    link_bm,
    add_sphere,
    add_box,
    add_loft,
    ring_ellipse,
    add_tube,
    add_crystal,
    add_ring,
    add_ribbon,
    add_chibi_hood,
    finalize_and_preview,
)


def _add_blade(name, hand, direction, length, width, mat_grip, mat_guard, mat_blade):
    d = Vector(direction).normalized()
    ref = Vector((0, 1, 0)) if abs(d.y) < 0.85 else Vector((1, 0, 0))
    side = d.cross(ref).normalized()
    fwd = side.cross(d).normalized()
    h = Vector(hand)
    add_tube(name + "_grip", [h - d * 0.10, h + d * 0.08], [0.022, 0.024], mat=mat_grip, n=8)
    add_sphere(name + "_pom", r=0.036, loc=h - d * 0.12, mat=mat_guard)
    add_tube(name + "_guard", [h + d * 0.09 - side * (width * 2.2), h + d * 0.09 + side * (width * 2.2)], [0.026, 0.026], mat=mat_guard, n=8)
    bm = bmesh.new()
    rings = []
    for t, w, th in [(0.0, width, width * 0.34), (0.18, width * 1.05, width * 0.36), (0.78, width * 0.82, width * 0.28), (1.0, 0.004, 0.003)]:
        p = h + d * (0.10 + t * length)
        rings.append([bm.verts.new(p + side * w), bm.verts.new(p + fwd * th), bm.verts.new(p - side * w), bm.verts.new(p - fwd * th)])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    bm.faces.new((rings[0][3], rings[0][2], rings[0][1], rings[0][0]))
    bm.faces.new((rings[-1][0], rings[-1][1], rings[-1][2], rings[-1][3]))
    link_bm(name + "_blade", bm, mat_blade, smooth=False)


def _add_katana(name, hand, direction, length, mat_tsuka, mat_tsuba, mat_blade, mat_edge):
    """
    Sculpts an unmistakable Japanese katana:
    - Long wrapped tsuka (hilt) with flat kashira endcap (no western pommel)
    - Circular disc tsuba (guard) + habaki blade collar (no western crossguard)
    - Sleek, single-edged curved blade (sori) with angled kissaki tip & glowing cutting edge (ha)
    """
    d = Vector(direction).normalized()
    # Curve plane: 'curve' points along the cutting edge (forward/downward-outward so the blade curves gracefully upward/back)
    up_ref = Vector((0, 0, 1))
    side = d.cross(up_ref)
    if side.length < 1e-4:
        side = Vector((1, 0, 0))
    else:
        side.normalize()
    curve_dir = side.cross(d).normalized()  # perpendicular in the blade plane (points toward the spine/back-curve)
    h = Vector(hand)

    # 1. Long two-handed wrapped Tsuka (hilt) + flat Kashira endcap
    add_tube(name + "_tsuka", [h - d * 0.16, h + d * 0.06], [0.020, 0.021], mat=mat_tsuka, n=8)
    add_tube(name + "_kashira", [h - d * 0.175, h - d * 0.155], [0.022, 0.022], mat=mat_tsuba, n=8)

    # 2. Circular disc Tsuba (guard) & Habaki (collar)
    add_tube(name + "_tsuba", [h + d * 0.062, h + d * 0.078], [0.056, 0.056], mat=mat_tsuba, n=16)
    add_tube(name + "_habaki", [h + d * 0.078, h + d * 0.115], [0.020, 0.018], mat=mat_tsuba, n=8)

    # 3. Sleek Curved Single-Edged Blade (Sori curve + Kissaki tip)
    steps = 12
    sori = 0.095  # pronounced readable katana curve
    bm = bmesh.new()
    rings = []
    for i in range(steps + 1):
        t = i / steps
        # Smooth quadratic sori curve along the blade
        bend = sori * (t * t)
        center = h + d * (0.11 + t * length) + curve_dir * bend
        # Blade width (from spine to cutting edge) & thickness
        if t < 0.86:
            w_back = 0.014 * (1.0 - 0.18 * t)
            w_edge = 0.022 * (1.0 - 0.18 * t)
            th = 0.0085 * (1.0 - 0.25 * t)
        else:
            # Classic angled kissaki (chisel point) tapering cleanly toward the spine
            kt = (t - 0.86) / 0.14
            w_back = 0.012 * (1.0 - kt * 0.78)
            w_edge = 0.018 * (1.0 - kt * 0.96)
            th = 0.0065 * (1.0 - kt * 0.82)

        # Asymmetric 4-vertex katana cross-section:
        # [0] sharp cutting edge (-curve_dir), [1] right bevel, [2] spine (+curve_dir), [3] left bevel
        v_edge  = bm.verts.new(center - curve_dir * w_edge)
        v_right = bm.verts.new(center + side * th + curve_dir * (w_back * 0.25))
        v_spine = bm.verts.new(center + curve_dir * w_back)
        v_left  = bm.verts.new(center - side * th + curve_dir * (w_back * 0.25))
        rings.append([v_edge, v_right, v_spine, v_left])

    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    bm.faces.new((rings[0][3], rings[0][2], rings[0][1], rings[0][0]))
    bm.faces.new((rings[-1][0], rings[-1][1], rings[-1][2], rings[-1][3]))
    link_bm(name + "_blade", bm, mat_blade, smooth=False)

    # 4. Glowing Hamon / Razor Cutting Edge Strip along the outer curve
    edge_pts = []
    edge_rads = []
    for i in range(steps + 1):
        t = i / steps
        bend = sori * (t * t)
        w_e = 0.022 * (1.0 - 0.18 * t) if t < 0.86 else 0.018 * (1.0 - ((t - 0.86) / 0.14) * 0.96)
        p = h + d * (0.11 + t * length) + curve_dir * (bend - w_e - 0.002)
        edge_pts.append(p)
        edge_rads.append(0.0055 * (1.0 - 0.55 * t))
    add_tube(name + "_edge_glow", edge_pts, edge_rads, mat=mat_edge, n=6)


def _add_kite_shield(name, center, n_dir, w, h, mat_face, mat_emblem, mat_gem):
    c = Vector(center)
    n = Vector(n_dir).normalized()
    up = Vector((0, 0, 1))
    rt = up.cross(n).normalized()
    up = n.cross(rt).normalized()
    outline = [(0, h * 0.50), (w * 0.50, h * 0.34), (w * 0.42, -h * 0.10), (0, -h * 0.52), (-w * 0.42, -h * 0.10), (-w * 0.50, h * 0.34)]
    bm = bmesh.new()
    fv = [bm.verts.new(c + rt * x + up * y + n * 0.022) for x, y in outline]
    bv = [bm.verts.new(c + rt * x + up * y - n * 0.020) for x, y in outline]
    fc = bm.verts.new(c + n * 0.055)
    bc = bm.verts.new(c - n * 0.028)
    for i in range(6):
        inext = (i + 1) % 6
        bm.faces.new((fc, fv[i], fv[inext]))
        bm.faces.new((bc, bv[inext], bv[i]))
        bm.faces.new((fv[i], bv[i], bv[inext], fv[inext]))
    link_bm(name, bm, mat_face, smooth=False)
    add_crystal(name + "_emb", c + n * 0.058, scale=(w * 0.14, 0.024, h * 0.18), mat=mat_emblem)
    if mat_gem:
        add_crystal(name + "_gem", c + n * 0.072, scale=(w * 0.07, 0.018, h * 0.09), mat=mat_gem)


def sculpt_paladin():
    clear_scene()
    m_skin  = make_mat("skin",      0xF4CAA6, roughness=0.60, metallic=0.0)
    m_eye   = make_mat("eye_dark",  0x1C1917, roughness=0.14)
    m_catch = make_mat("eye_catch", 0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_brow  = make_mat("brow_gld",  0xB47B2B, roughness=0.65)
    m_ivory = make_mat("ivory_plt", 0xF8FAFC, roughness=0.38, metallic=0.25)
    m_gold  = make_mat("gold_plt",  0xEAB308, roughness=0.24, metallic=0.90)
    m_amber = make_mat("amber_trm", 0xD97706, roughness=0.28, metallic=0.86)
    m_sun   = make_mat("sun_glow",  0xFEF08A, roughness=0.10, emission_hex=0xFACC15, emission_strength=3.0)
    m_blue  = make_mat("royal_blu", 0x1D4ED8, roughness=0.55)

    for sx in (-1, 1):
        lx = sx * 0.11
        add_sphere(f"boot_{sx}", r=0.072, loc=(lx, -0.025, 0.054), scale=(0.98, 1.30, 0.76), mat=m_gold)
        add_loft(f"greave_{sx}", [ring_ellipse((lx, 0, 0.06), 0.064, 0.068, 12), ring_ellipse((lx, 0, 0.18), 0.070, 0.074, 12)], mat=m_ivory)
        add_sphere(f"knee_{sx}", r=0.040, loc=(lx, -0.068, 0.165), mat=m_gold)
        add_loft(f"thigh_{sx}", [ring_ellipse((lx, 0, 0.16), 0.062, 0.064, 12), ring_ellipse((lx, 0, 0.25), 0.068, 0.070, 12)], mat=m_gold)

    add_loft("cuirass", [
        ring_ellipse((0, 0, 0.20), 0.205, 0.185, 16),
        ring_ellipse((0, 0, 0.34), 0.222, 0.200, 16),
        ring_ellipse((0, 0, 0.47), 0.232, 0.205, 16),
        ring_ellipse((0, 0, 0.53), 0.175, 0.160, 16),
    ], mat=m_ivory)
    add_box("tabard", (0.138, 0.026, 0.185), (0, -0.208, 0.175), rot=(-0.08, 0, 0), bevel=0.007, mat=m_ivory)
    add_box("cross_v", (0.026, 0.020, 0.11), (0, -0.225, 0.39), bevel=0.004, mat=m_gold)
    add_box("cross_h", (0.080, 0.020, 0.026), (0, -0.225, 0.41), bevel=0.004, mat=m_gold)
    add_loft("belt", [ring_ellipse((0, 0, 0.262), 0.226, 0.206, 16), ring_ellipse((0, 0, 0.318), 0.226, 0.206, 16)], mat=m_gold)
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.118, loc=(sx * 0.240, 0, 0.485), scale=(1.15, 1.05, 0.80), mat=m_gold)
    add_loft("cape", [ring_ellipse((0, 0.15, 0.49), 0.19, 0.04, 10), ring_ellipse((0, 0.22, 0.34), 0.26, 0.04, 10), ring_ellipse((0, 0.28, 0.13), 0.31, 0.038, 10)], mat=m_blue)

    # Arms + Radiant Sun Sword + Sacred White-Gold Kite Shield
    r_hand = Vector((-0.295, -0.155, 0.375))
    add_tube("arm_R", [(-0.20, 0, 0.46), (-0.265, -0.075, 0.41), (-0.288, -0.135, 0.38)], [0.068, 0.062, 0.058], mat=m_ivory, n=12)
    add_sphere("gaunt_R", r=0.058, loc=r_hand, mat=m_gold)
    _add_blade("sun_sword", r_hand, (-0.12, -0.35, 0.92), 0.60, 0.058, m_amber, m_gold, m_sun)

    l_hand = Vector((0.285, -0.155, 0.375))
    add_tube("arm_L", [(0.20, 0, 0.46), (0.26, -0.075, 0.41), (0.278, -0.135, 0.38)], [0.068, 0.062, 0.058], mat=m_ivory, n=12)
    add_sphere("gaunt_L", r=0.058, loc=l_hand, mat=m_gold)
    _add_kite_shield("holy_shield", l_hand + Vector((0.065, -0.055, 0.02)), (0.42, -0.90, 0.04), 0.38, 0.50, m_ivory, m_gold, m_sun)

    # Noble Chibi Face + Golden Winged Open-Face Helm + Radiant Sun Halo
    add_sphere("head", r=0.220, loc=(0, 0, 0.700), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.028, loc=(0, -0.215, 0.672), scale=(1.08, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.030, loc=(sx * 0.078, -0.198, 0.702), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.214, 0.714), mat=m_catch)
        add_box(f"brow_{sx}", (0.066, 0.024, 0.018), (sx * 0.078, -0.204, 0.746), rot=(0, sx * -0.12, 0), bevel=0.005, mat=m_brow)

    add_sphere("helm_dome", r=0.246, loc=(0, 0.062, 0.768), scale=(1.04, 0.98, 0.94), segs=20, rings=14, mat=m_gold)
    add_box("helm_crown", (0.36, 0.14, 0.11), (0, -0.155, 0.835), rot=(0.22, 0, 0), bevel=0.028, mat=m_gold)
    add_crystal("helm_sun", (0, -0.230, 0.845), scale=(0.035, 0.020, 0.052), mat=m_sun)
    for sx in (-1, 1):
        add_ribbon(f"hwing_{sx}", [(sx * 0.22, 0.02, 0.82), (sx * 0.34, 0.10, 0.94), (sx * 0.38, 0.18, 1.06)], [0.08, 0.09, 0.025], 0.024, mat=m_ivory, side_vec=(0, 1, 0))
    add_ring("sun_halo", (0, 0.20, 0.86), 0.31, 0.018, segs=18, mat=m_sun)
    for k in range(8):
        a = 2 * math.pi * k / 8
        add_crystal(f"sray_{k}", (math.cos(a) * 0.37, 0.20, 0.86 + math.sin(a) * 0.37), scale=(0.022, 0.018, 0.055), rot=(0, -a + math.pi * 0.5, 0), mat=m_gold)

    finalize_and_preview("paladin", target_h=1.08, rim_color=(1.0, 0.88, 0.35))


def sculpt_berserker():
    clear_scene()
    m_skin  = make_mat("skin",      0xE2A57E, roughness=0.64, metallic=0.0)
    m_eye   = make_mat("eye_dark",  0x180E0E, roughness=0.14)
    m_rage  = make_mat("rage_red",  0xEF4444, roughness=0.12, emission_hex=0xFF2222, emission_strength=2.8)
    m_catch = make_mat("eye_catch", 0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair  = make_mat("hair_red",  0x7C2D12, roughness=0.76)
    m_iron  = make_mat("dark_iron", 0x334155, roughness=0.34, metallic=0.84)
    m_crim  = make_mat("crimson",   0x991B1B, roughness=0.56)
    m_fur   = make_mat("wolf_fur",  0x4A2E1B, roughness=0.84)
    m_horn  = make_mat("bone_horn", 0xEDE9DF, roughness=0.50)

    for sx in (-1, 1):
        lx = sx * 0.118
        add_sphere(f"boot_{sx}", r=0.076, loc=(lx, -0.025, 0.056), scale=(1.0, 1.30, 0.78), mat=m_fur)
        add_loft(f"shin_{sx}", [ring_ellipse((lx, 0, 0.06), 0.068, 0.072, 12), ring_ellipse((lx, 0, 0.19), 0.074, 0.078, 12)], mat=m_crim)
        add_sphere(f"knee_{sx}", r=0.044, loc=(lx, -0.072, 0.17), mat=m_iron)

    # Broad muscular bare-chest barbarian torso + crossed iron war straps + fur mantle
    add_loft("torso", [
        ring_ellipse((0, 0, 0.18), 0.220, 0.195, 16),
        ring_ellipse((0, 0, 0.34), 0.245, 0.215, 16),
        ring_ellipse((0, 0, 0.48), 0.260, 0.220, 16),
        ring_ellipse((0, 0, 0.54), 0.185, 0.168, 16),
    ], mat=m_skin)
    add_loft("kilt", [ring_ellipse((0, 0, 0.15), 0.245, 0.215, 16), ring_ellipse((0, 0, 0.28), 0.228, 0.205, 16)], mat=m_crim)
    add_loft("belt", [ring_ellipse((0, 0, 0.265), 0.242, 0.216, 16), ring_ellipse((0, 0, 0.325), 0.242, 0.216, 16)], mat=m_iron)
    add_crystal("belt_skull", (0, -0.225, 0.295), scale=(0.045, 0.025, 0.048), mat=m_horn)
    add_tube("xstrap1", [(-0.19, -0.12, 0.48), (0, -0.225, 0.39), (0.19, -0.12, 0.30)], [0.028, 0.030, 0.028], mat=m_iron, n=8)
    add_tube("xstrap2", [( 0.19, -0.12, 0.48), (0, -0.225, 0.39), (-0.19, -0.12, 0.30)], [0.028, 0.030, 0.028], mat=m_iron, n=8)
    # Thick Wolf-Fur Shoulder Mantle & Spiked Pauldrons
    add_sphere("fur_mantle", r=0.22, loc=(0, 0.05, 0.50), scale=(1.35, 0.92, 0.42), mat=m_fur)
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.115, loc=(sx * 0.265, 0, 0.49), scale=(1.1, 1.0, 0.8), mat=m_iron)
        add_crystal(f"pspk_{sx}", (sx * 0.33, 0, 0.56), scale=(0.030, 0.030, 0.085), rot=(0, sx * 0.55, 0), mat=m_horn)

    # Arms gripping Massive Twin-Bearded Battleaxe across front!
    r_hand = Vector((-0.26, -0.23, 0.39))
    l_hand = Vector(( 0.18, -0.24, 0.35))
    add_tube("arm_R", [(-0.22, 0, 0.46), (-0.30, -0.11, 0.42), (-0.27, -0.21, 0.39)], [0.076, 0.068, 0.062], mat=m_skin, n=12)
    add_sphere("fist_R", r=0.060, loc=r_hand, mat=m_iron)
    add_tube("arm_L", [( 0.22, 0, 0.46), ( 0.28, -0.12, 0.40), ( 0.20, -0.22, 0.36)], [0.076, 0.068, 0.062], mat=m_skin, n=12)
    add_sphere("fist_L", r=0.060, loc=l_hand, mat=m_iron)

    axe_d = (r_hand - l_hand).normalized()
    axe_top = r_hand + axe_d * 0.34
    axe_bot = l_hand - axe_d * 0.24
    add_tube("axe_shaft", [axe_bot, l_hand, r_hand, axe_top], [0.026, 0.026, 0.028, 0.032], mat=m_fur, n=8)
    head_c = axe_top - axe_d * 0.08
    add_box("axe_hub", (0.14, 0.07, 0.12), head_c, mat=m_iron, bevel=0.015)
    for sgn in (-1, 1):
        add_crystal(f"axe_bl_{sgn}", head_c + Vector((0, 0, sgn * 0.14)), scale=(0.14, 0.028, 0.12), mat=m_iron)
        add_crystal(f"axe_ed_{sgn}", head_c + Vector((0, 0, sgn * 0.22)), scale=(0.15, 0.016, 0.05), mat=m_rage)

    # Fierce Bearded Chibi Face + Horned Iron Warhelm!
    add_sphere("head", r=0.225, loc=(0, 0, 0.705), scale=(1.04, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.034, loc=(0, -0.220, 0.678), scale=(1.15, 0.90, 0.85), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.030, loc=(sx * 0.082, -0.202, 0.712), scale=(0.88, 0.55, 1.12), mat=m_eye)
        add_sphere(f"rage_{sx}", r=0.016, loc=(sx * 0.082, -0.214, 0.702), scale=(0.9, 0.4, 0.8), mat=m_rage)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.074, -0.218, 0.722), mat=m_catch)
        add_box(f"brow_{sx}", (0.078, 0.032, 0.026), (sx * 0.082, -0.210, 0.758), rot=(0, sx * -0.28, 0), bevel=0.007, mat=m_hair)
    # Wild Red-Brown Braided Beard & Mustache
    add_loft("beard", [ring_ellipse((0, -0.175, 0.61), 0.145, 0.070, 12), ring_ellipse((0, -0.195, 0.53), 0.125, 0.065, 12), ring_ellipse((0, -0.180, 0.44), 0.055, 0.040, 12)], mat=m_hair)
    for sx in (-1, 1):
        add_sphere(f"stache_{sx}", r=0.052, loc=(sx * 0.060, -0.215, 0.635), scale=(1.35, 0.75, 0.75), rot=(0, sx * -0.25, 0), mat=m_hair)

    # Horned Iron Barbarian Warhelm sitting cleanly on upper crown!
    add_sphere("bhelm", r=0.244, loc=(0, 0.035, 0.785), scale=(1.04, 1.00, 0.84), segs=20, rings=14, mat=m_iron)
    add_ring("bhelm_rim", (0, 0.01, 0.805), 0.242, 0.024, segs=18, rot=(0, 0, 0), mat=m_iron)
    for sx in (-1, 1):
        add_tube(f"bhorn_{sx}", [(sx * 0.21, 0.0, 0.84), (sx * 0.34, -0.02, 0.94), (sx * 0.36, -0.06, 1.09), (sx * 0.28, -0.08, 1.18)], [0.048, 0.038, 0.022, 0.006], mat=m_horn, n=8)

    finalize_and_preview("berserker", target_h=1.08, rim_color=(1.0, 0.28, 0.25))


def sculpt_lancer():
    clear_scene()
    m_skin   = make_mat("skin",       0xF2C6A0, roughness=0.60, metallic=0.0)
    m_eye    = make_mat("eye_dark",   0x141820, roughness=0.14)
    m_catch  = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_brow   = make_mat("brow_dk",    0x334155, roughness=0.70)
    m_silver = make_mat("silver_plt", 0xCBD5E1, roughness=0.26, metallic=0.86)
    m_azure  = make_mat("sky_azure",  0x0EA5E9, roughness=0.45, metallic=0.24)
    m_navy   = make_mat("navy_suit",  0x0F172A, roughness=0.55)
    m_gold   = make_mat("gold_trim",  0xF59E0B, roughness=0.26, metallic=0.88)
    m_glow   = make_mat("lance_glow", 0x38BDF8, roughness=0.12, emission_hex=0x0EA5E9, emission_strength=2.8)

    for sx, ly in ((-1, -0.025), (1, 0.025)):
        lx = sx * 0.105
        add_sphere(f"boot_{sx}", r=0.066, loc=(lx, ly - 0.025, 0.052), scale=(0.94, 1.28, 0.75), mat=m_silver)
        add_loft(f"greave_{sx}", [ring_ellipse((lx, ly, 0.06), 0.058, 0.062, 12), ring_ellipse((lx, ly, 0.17), 0.064, 0.068, 12)], mat=m_silver)
        add_loft(f"thigh_{sx}", [ring_ellipse((lx, ly * 0.5, 0.16), 0.058, 0.060, 12), ring_ellipse((lx, 0, 0.25), 0.064, 0.066, 12)], mat=m_navy)

    add_loft("cuirass", [
        ring_ellipse((0, 0, 0.20), 0.192, 0.175, 16),
        ring_ellipse((0, 0, 0.34), 0.208, 0.188, 16),
        ring_ellipse((0, 0, 0.47), 0.218, 0.192, 16),
        ring_ellipse((0, 0, 0.52), 0.162, 0.148, 16),
    ], mat=m_silver)
    add_box("chest_v", (0.16, 0.04, 0.16), (0, -0.195, 0.39), bevel=0.012, mat=m_azure)
    add_loft("belt", [ring_ellipse((0, 0, 0.262), 0.212, 0.192, 16), ring_ellipse((0, 0, 0.312), 0.212, 0.192, 16)], mat=m_navy)
    add_box("buckle", (0.088, 0.042, 0.064), (0, -0.196, 0.287), bevel=0.010, mat=m_gold)
    # Sleek Dragoon Winged Pauldrons
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.105, loc=(sx * 0.225, 0, 0.48), scale=(1.15, 1.0, 0.76), mat=m_silver)
        add_crystal(f"pwing_{sx}", (sx * 0.29, 0.02, 0.54), scale=(0.028, 0.042, 0.11), rot=(0.2, sx * 0.65, 0), mat=m_azure)

    # Two-handed Forward-Thrusting Dragoon Halberd Spear!
    r_hand = Vector((-0.26, -0.08, 0.37))
    l_hand = Vector(( 0.16, -0.24, 0.41))
    add_tube("arm_R", [(-0.19, 0, 0.46), (-0.26, -0.03, 0.41), (-0.26, -0.07, 0.37)], [0.064, 0.058, 0.054], mat=m_silver, n=12)
    add_sphere("gaunt_R", r=0.055, loc=r_hand, mat=m_navy)
    add_tube("arm_L", [( 0.19, 0, 0.46), ( 0.24, -0.12, 0.43), ( 0.18, -0.22, 0.41)], [0.064, 0.058, 0.054], mat=m_silver, n=12)
    add_sphere("gaunt_L", r=0.055, loc=l_hand, mat=m_navy)

    sp_d = (l_hand - r_hand).normalized()
    p_bot = r_hand - sp_d * 0.34
    p_tip = l_hand + sp_d * 0.56
    add_tube("spear_shaft", [p_bot, r_hand, l_hand, p_tip], [0.020, 0.022, 0.022, 0.024], mat=m_navy, n=8)
    add_crystal("spear_head", p_tip + sp_d * 0.16, scale=(0.055, 0.024, 0.20), rot=(math.atan2(sp_d.y, sp_d.z), 0, -math.atan2(sp_d.x, -sp_d.y)), mat=m_glow)
    add_ribbon("spear_flag", [p_tip - sp_d * 0.05, p_tip - sp_d * 0.16 + Vector((0, 0, -0.10)), p_tip - sp_d * 0.26 + Vector((0, 0, -0.16))], [0.07, 0.08, 0.02], 0.014, mat=m_azure, side_vec=(0, 0, 1))

    # Sleek Open-Face Silver Dragoon Helm with Swept Azure Plume!
    add_sphere("head", r=0.218, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.028, loc=(0, -0.214, 0.668), scale=(1.08, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.030, loc=(sx * 0.078, -0.196, 0.700), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.712), mat=m_catch)
        add_box(f"brow_{sx}", (0.066, 0.024, 0.018), (sx * 0.078, -0.202, 0.744), rot=(0, sx * -0.16, 0), bevel=0.005, mat=m_brow)

    add_sphere("dhelm", r=0.244, loc=(0, 0.060, 0.762), scale=(1.04, 0.98, 0.94), segs=20, rings=14, mat=m_silver)
    add_box("dhelm_brow", (0.36, 0.14, 0.10), (0, -0.155, 0.825), rot=(0.24, 0, 0), bevel=0.025, mat=m_silver)
    add_ribbon("dhelm_plume", [(0, -0.04, 0.95), (0, 0.10, 1.08), (0, 0.28, 1.02), (0, 0.40, 0.84)], [0.06, 0.09, 0.08, 0.025], 0.042, mat=m_azure, side_vec=(1, 0, 0))

    finalize_and_preview("lancer", target_h=1.06, rim_color=(0.25, 0.80, 1.0))


def sculpt_cavaleiro():
    clear_scene()
    m_skin  = make_mat("skin",       0xF2C6A0, roughness=0.60, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x141418, roughness=0.14)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_steel = make_mat("steel",      0xCBD5E1, roughness=0.26, metallic=0.86)
    m_blue  = make_mat("royal_blue", 0x2563EB, roughness=0.45, metallic=0.22)
    m_gold  = make_mat("gold",       0xF59E0B, roughness=0.26, metallic=0.88)
    m_horse = make_mat("chestnut",   0x6E3D22, roughness=0.68)
    m_mane  = make_mat("mane_dk",    0x1E1B18, roughness=0.72)

    # 1. SUPER CUTE CHUNKY CHIBI ARMORED WARHORSE (Z = 0.00 .. 0.62)
    add_box("horse_body", (0.40, 0.72, 0.30), (0, 0.02, 0.38), bevel=0.08, mat=m_horse)
    add_box("horse_barding", (0.44, 0.52, 0.22), (0, 0.04, 0.36), bevel=0.03, mat=m_blue)
    add_tube("horse_neck", [(0, -0.26, 0.44), (0, -0.36, 0.62)], [0.13, 0.105], mat=m_horse, n=12)
    add_box("horse_head", (0.20, 0.28, 0.19), (0, -0.44, 0.68), rot=(0.22, 0, 0), bevel=0.05, mat=m_horse)
    add_box("horse_chamfron", (0.14, 0.24, 0.12), (0, -0.46, 0.72), rot=(0.22, 0, 0), bevel=0.025, mat=m_steel)
    for sx in (-1, 1):
        add_sphere(f"heye_{sx}", r=0.022, loc=(sx * 0.095, -0.47, 0.71), mat=m_eye)
        add_crystal(f"hear_{sx}", (sx * 0.075, -0.36, 0.80), scale=(0.030, 0.028, 0.065), mat=m_horse)
    add_ribbon("horse_mane", [(0, -0.34, 0.76), (0, -0.26, 0.62), (0, -0.18, 0.50)], [0.06, 0.07, 0.05], 0.045, mat=m_mane)
    add_ribbon("horse_tail", [(0, 0.38, 0.42), (0, 0.50, 0.30), (0, 0.54, 0.12)], [0.08, 0.11, 0.04], 0.05, mat=m_mane)
    for tag, lx, ly in (("FL", 0.14, -0.22), ("FR", -0.14, -0.22), ("BL", 0.14, 0.24), ("BR", -0.14, 0.24)):
        add_tube(f"hleg_{tag}", [(lx, ly, 0.30), (lx, ly, 0.05)], [0.060, 0.054], mat=m_horse, n=10)
        add_sphere(f"hhoof_{tag}", r=0.058, loc=(lx, ly, 0.035), scale=(1.0, 1.1, 0.65), mat=m_mane)
    add_box("saddle", (0.34, 0.24, 0.08), (0, 0.02, 0.54), bevel=0.02, mat=m_gold)

    # 2. CHIBI ARMORED KNIGHT RIDER SEATED IN SADDLE (Z = 0.54 .. 1.32)
    z0 = 0.52
    add_loft("rider_cuirass", [
        ring_ellipse((0, 0.02, z0 + 0.04), 0.185, 0.165, 16),
        ring_ellipse((0, 0.02, z0 + 0.22), 0.205, 0.185, 16),
        ring_ellipse((0, 0.02, z0 + 0.34), 0.160, 0.145, 16),
    ], mat=m_steel)
    for sx in (-1, 1):
        add_tube(f"rleg_{sx}", [(sx * 0.18, 0.02, z0 + 0.06), (sx * 0.22, -0.02, z0 - 0.12)], [0.062, 0.055], mat=m_steel, n=10)
        add_sphere(f"rpauld_{sx}", r=0.105, loc=(sx * 0.215, 0.02, z0 + 0.30), scale=(1.1, 1.0, 0.78), mat=m_steel)
    add_loft("rcape", [ring_ellipse((0, 0.16, z0 + 0.31), 0.17, 0.035, 10), ring_ellipse((0, 0.30, z0 + 0.10), 0.26, 0.035, 10)], mat=m_blue)

    # Rider Right Arm + Long Tilted Jousting Lance
    r_hand = Vector((-0.26, -0.10, z0 + 0.20))
    add_tube("rarm_R", [(-0.18, 0.02, z0 + 0.28), (-0.25, -0.08, z0 + 0.21)], [0.062, 0.054], mat=m_steel, n=10)
    add_sphere("rgaunt_R", r=0.054, loc=r_hand, mat=m_gold)
    l_dir = Vector((-0.05, -0.92, 0.38)).normalized()
    add_tube("joust_lance", [r_hand - l_dir * 0.22, r_hand + l_dir * 0.10, r_hand + l_dir * 0.92], [0.026, 0.060, 0.008], mat=m_blue, n=10)

    # Rider Left Arm + Kite Shield
    l_hand = Vector((0.25, -0.12, z0 + 0.20))
    add_tube("rarm_L", [(0.18, 0.02, z0 + 0.28), (0.24, -0.10, z0 + 0.21)], [0.062, 0.054], mat=m_steel, n=10)
    _add_kite_shield("cav_shield", l_hand + Vector((0.06, -0.04, 0.0)), (0.55, -0.82, 0.05), 0.30, 0.40, m_blue, m_gold, None)

    # Rider Chibi Head & Open-Face Plumed Knight Helm
    add_sphere("rhead", r=0.200, loc=(0, 0.02, z0 + 0.50), scale=(1.02, 0.98, 0.92), segs=20, rings=14, mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"reye_{sx}", r=0.028, loc=(sx * 0.072, -0.162, z0 + 0.505), scale=(0.9, 0.55, 1.12), mat=m_eye)
        add_sphere(f"rcat_{sx}", r=0.009, loc=(sx * 0.065, -0.176, z0 + 0.516), mat=m_catch)
    add_sphere("rhelm", r=0.224, loc=(0, 0.075, z0 + 0.56), scale=(1.04, 0.98, 0.94), segs=18, rings=12, mat=m_steel)
    add_box("rvisor", (0.32, 0.13, 0.10), (0, -0.125, z0 + 0.62), rot=(0.24, 0, 0), bevel=0.025, mat=m_steel)
    add_ribbon("rplume", [(0, -0.02, z0 + 0.72), (0, 0.12, z0 + 0.84), (0, 0.28, z0 + 0.72)], [0.06, 0.085, 0.025], 0.04, mat=m_blue)

    finalize_and_preview("cavaleiro", target_h=1.18, rim_color=(0.35, 0.65, 1.0))


def sculpt_void_executioner():
    clear_scene()
    m_skin  = make_mat("skin",       0xE6D5F0, roughness=0.60, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x120A1C, roughness=0.12)
    m_vglow = make_mat("void_glow",  0xC084FC, roughness=0.10, emission_hex=0xA855F7, emission_strength=3.0)
    m_ruby  = make_mat("crimson_tr", 0xFB7185, roughness=0.10, emission_hex=0xE11D48, emission_strength=3.0)
    m_obs   = make_mat("obs_armor",  0x1A1429, roughness=0.36, metallic=0.72)
    m_amth  = make_mat("amethyst",   0x6B21A8, roughness=0.45, metallic=0.28)
    m_silv  = make_mat("silver",     0xE2E8F0, roughness=0.24, metallic=0.88)

    for sx in (-1, 1):
        lx = sx * 0.108
        add_sphere(f"boot_{sx}", r=0.068, loc=(lx, -0.025, 0.052), scale=(0.94, 1.28, 0.76), mat=m_obs)
        add_loft(f"shin_{sx}", [ring_ellipse((lx, 0, 0.06), 0.060, 0.064, 12), ring_ellipse((lx, 0, 0.18), 0.066, 0.070, 12)], mat=m_amth)

    # Layered O-Yoroi Samurai Armor + Kusazuri Skirt Plates + Boxy Sode Pauldrons
    add_loft("cuirass", [
        ring_ellipse((0, 0, 0.20), 0.200, 0.180, 16),
        ring_ellipse((0, 0, 0.35), 0.215, 0.195, 16),
        ring_ellipse((0, 0, 0.48), 0.222, 0.198, 16),
        ring_ellipse((0, 0, 0.53), 0.168, 0.152, 16),
    ], mat=m_obs)
    add_loft("obi", [ring_ellipse((0, 0, 0.265), 0.218, 0.198, 16), ring_ellipse((0, 0, 0.320), 0.218, 0.198, 16)], mat=m_amth)
    add_crystal("chest_tear", (0, -0.205, 0.40), scale=(0.036, 0.020, 0.055), mat=m_ruby)
    for sx in (-1, 1):
        add_box(f"kusazuri_{sx}", (0.11, 0.16, 0.14), (sx * 0.21, 0, 0.21), rot=(0, sx * -0.22, 0), bevel=0.012, mat=m_obs)
        add_box(f"sode_{sx}", (0.12, 0.18, 0.16), (sx * 0.245, 0, 0.47), rot=(0, sx * -0.25, 0), bevel=0.014, mat=m_obs)
        add_box(f"sode_tr_{sx}", (0.128, 0.188, 0.024), (sx * 0.252, 0, 0.41), rot=(0, sx * -0.25, 0), bevel=0.005, mat=m_vglow)

    # Void-Rift Halo behind back (+Y)
    add_ring("void_halo", (0, 0.20, 0.72), 0.34, 0.018, segs=16, mat=m_vglow)

    # Arms + Curved Japanese Katana & Saya Scabbard
    r_hand = Vector((-0.295, -0.160, 0.375))
    add_tube("arm_R", [(-0.19, 0, 0.46), (-0.26, -0.075, 0.41), (-0.285, -0.14, 0.38)], [0.064, 0.058, 0.054], mat=m_obs, n=12)
    add_sphere("gaunt_R", r=0.056, loc=r_hand, mat=m_amth)
    _add_katana("void_katana", r_hand, (-0.34, -0.60, 0.72), 0.78, m_amth, m_silv, m_silv, m_ruby)

    l_hand = Vector((0.265, -0.135, 0.355))
    add_tube("arm_L", [(0.19, 0, 0.46), (0.25, -0.06, 0.40), (0.26, -0.12, 0.36)], [0.064, 0.058, 0.054], mat=m_obs, n=12)
    add_sphere("gaunt_L", r=0.054, loc=l_hand, mat=m_amth)
    add_tube("saya", [(0.22, -0.20, 0.34), (0.28, 0.24, 0.22)], [0.024, 0.020], mat=m_amth, n=8)

    # Masked Samurai Chibi Face + Iconic Crescent-Horned Kabuto Helm!
    add_sphere("head", r=0.218, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_loft("menpo_mask", [ring_ellipse((0, -0.01, 0.535), 0.210, 0.205, 16), ring_ellipse((0, -0.02, 0.665), 0.226, 0.218, 16)], mat=m_obs)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.198, 0.712), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"v_iris_{sx}", r=0.018, loc=(sx * 0.078, -0.210, 0.706), scale=(0.95, 0.45, 0.90), mat=m_ruby)
    add_sphere("kabuto_dome", r=0.246, loc=(0, 0.050, 0.765), scale=(1.05, 1.00, 0.92), segs=20, rings=14, mat=m_obs)
    add_box("kabuto_brim", (0.40, 0.16, 0.07), (0, -0.145, 0.820), rot=(0.25, 0, 0), bevel=0.020, mat=m_obs)
    # Iconic Silver Crescent Maedate Crest on forehead!
    for sx in (-1, 1):
        add_ribbon(f"cres_{sx}", [(0, -0.235, 0.86), (sx * 0.16, -0.225, 0.95), (sx * 0.24, -0.195, 1.10)], [0.042, 0.038, 0.012], 0.020, mat=m_silv, side_vec=(0, 1, 0))

    finalize_and_preview("void_executioner", target_h=1.08, rim_color=(0.78, 0.35, 1.0))


def sculpt_ceifador():
    clear_scene()
    m_shadow = make_mat("void_face",  0x0A0D16, roughness=0.92)
    m_slate  = make_mat("slate_robe", 0x1E293B, roughness=0.68, metallic=0.12)
    m_steel  = make_mat("dark_steel", 0x475569, roughness=0.32, metallic=0.82)
    m_bone   = make_mat("bone_clasp", 0xE2E8F0, roughness=0.45)
    m_soul   = make_mat("soul_teal",  0x2DD4BF, roughness=0.10, emission_hex=0x14B8A6, emission_strength=3.2)

    for sx in (-1, 1):
        add_sphere(f"boot_{sx}", r=0.060, loc=(sx * 0.10, -0.04, 0.045), scale=(0.94, 1.25, 0.72), mat=m_shadow)

    # Tattered Dark Slate Reaper Robes
    add_loft("robe", [
        ring_ellipse((0, 0, 0.05), 0.250, 0.225, 18, wave_amp=0.06, wave_freq=6),
        ring_ellipse((0, 0, 0.22), 0.215, 0.195, 18),
        ring_ellipse((0, 0, 0.38), 0.200, 0.180, 18),
        ring_ellipse((0, 0, 0.51), 0.165, 0.150, 18),
    ], mat=m_slate)
    add_loft("belt", [ring_ellipse((0, 0, 0.28), 0.210, 0.190, 16), ring_ellipse((0, 0, 0.33), 0.210, 0.190, 16)], mat=m_steel)
    add_sphere("skull_buckle", r=0.046, loc=(0, -0.198, 0.305), mat=m_bone)
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.105, loc=(sx * 0.225, 0, 0.48), scale=(1.1, 1.0, 0.78), mat=m_steel)
        add_crystal(f"pspk_{sx}", (sx * 0.28, 0, 0.55), scale=(0.024, 0.024, 0.075), rot=(0, sx * 0.5, 0), mat=m_soul)

    # Arms gripping Giant Curved Spectral War-Scythe (grounded at Z=0 & solidly held!)
    r_hand = Vector((-0.285, -0.155, 0.380))
    l_hand = Vector(( 0.255, -0.170, 0.410))
    add_tube("arm_R", [(-0.185, 0, 0.46), (-0.255, -0.075, 0.41), (-0.278, -0.135, 0.385)], [0.064, 0.060, 0.056], mat=m_slate, n=12)
    add_sphere("hand_R", r=0.054, loc=r_hand, mat=m_steel)
    add_tube("arm_L", [( 0.185, 0, 0.46), ( 0.240, -0.085, 0.43), ( 0.250, -0.150, 0.412)], [0.064, 0.060, 0.056], mat=m_slate, n=12)
    add_sphere("hand_L", r=0.054, loc=l_hand, mat=m_steel)

    # Grounded Spectral War-Scythe passing through r_hand
    add_tube("scythe_shaft", [(-0.295, -0.160, 0.005), (-0.285, -0.155, 0.380), (-0.295, -0.160, 0.98)], [0.024, 0.024, 0.028], mat=m_steel, n=10)
    top = Vector((-0.295, -0.160, 0.97))
    add_ribbon("scythe_blade", [
        top,
        top + Vector((0.20, -0.06, 0.08)),
        top + Vector((0.44, -0.10, -0.02)),
        top + Vector((0.58, -0.12, -0.22)),
    ], [0.14, 0.15, 0.10, 0.015], 0.022, mat=m_soul, side_vec=(0, 1, 0), smooth=False)
    # Floating Soul Wisp hovering above left hand
    add_crystal("soul_wisp", l_hand + Vector((0.02, -0.02, 0.13)), scale=(0.052, 0.052, 0.085), mat=m_soul)

    # Shadowed Void Face with Blazing Spectral-Teal Eyes under Deep Hood
    add_sphere("head", r=0.215, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=20, rings=14, mat=m_shadow)
    for sx in (-1, 1):
        add_crystal(f"soul_eye_{sx}", (sx * 0.078, -0.202, 0.705), scale=(0.036, 0.018, 0.024), mat=m_soul)
    add_chibi_hood("reaper_hood", head_z=0.695, mat_hood=m_slate, mat_trim=m_steel)

    finalize_and_preview("ceifador", target_h=1.08, rim_color=(0.18, 0.95, 0.85))


if __name__ == "__main__":
    only = set(sys.argv[sys.argv.index("--") + 1:]) if "--" in sys.argv else None
    batch = [
        ("paladin", sculpt_paladin),
        ("berserker", sculpt_berserker),
        ("lancer", sculpt_lancer),
        ("cavaleiro", sculpt_cavaleiro),
        ("void_executioner", sculpt_void_executioner),
        ("ceifador", sculpt_ceifador),
    ]
    for key, fn in batch:
        if only and key not in only:
            continue
        fn()

