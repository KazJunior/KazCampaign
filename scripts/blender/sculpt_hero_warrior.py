"""
Custom High-Craft Chibi Miniature Sculpt: Guerreiro (warrior.glb) — Built 100% from scratch in Blender 5.3.
- Heroic frontline vanguard knight in polished steel plate & royal-blue heraldry
- Iconic open-face chibi steel knight helm with raised slotted visor, chin guard & royal-blue crest plume
- Determined chibi face with bright dark eyes, catchlights & warm brows peeking out cleanly
- Heavy rounded steel pauldrons, leather belt with gold buckle, armored greaves, royal-blue back cape
- Right hand firmly gripping a chunky heroic Steel Broadsword with golden crossguard
- Left hand bracing a massive Royal-Blue & Gold-Rimmed Kite Shield with golden diamond emblem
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
    add_ribbon,
    finalize_and_preview,
)


def build_warrior():
    clear_scene()

    m_skin    = make_mat("skin",       0xF2C6A0, roughness=0.60, metallic=0.0)
    m_eye     = make_mat("eye_dark",   0x141418, roughness=0.14, metallic=0.04)
    m_catch   = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_brow    = make_mat("brow_brn",   0x7C5332, roughness=0.72, metallic=0.0)
    m_steel   = make_mat("steel",      0x94A3B8, roughness=0.28, metallic=0.84)
    m_steel_d = make_mat("steel_dk",   0x475569, roughness=0.35, metallic=0.80)
    m_blue    = make_mat("royal_blue", 0x2563EB, roughness=0.46, metallic=0.16)
    m_gold    = make_mat("gold_trim",  0xF59E0B, roughness=0.26, metallic=0.88)
    m_leather = make_mat("leather",    0x784421, roughness=0.70, metallic=0.04)
    m_glow    = make_mat("blue_gem",   0x60A5FA, roughness=0.14, emission_hex=0x3B82F6, emission_strength=2.2)

    # 1. ARMORED BOOTS & GREAVES
    for sx in (-1, 1):
        lx = sx * 0.110
        add_sphere(f"boot_{sx}", r=0.072, loc=(lx, -0.025, 0.054), scale=(0.98, 1.30, 0.76), mat=m_steel)
        add_loft(f"greave_{sx}", [
            ring_ellipse((lx, 0.0, 0.06), 0.064, 0.068, n=12),
            ring_ellipse((lx, 0.0, 0.17), 0.070, 0.074, n=12),
        ], mat=m_steel)
        add_sphere(f"knee_{sx}", r=0.042, loc=(lx, -0.068, 0.165), mat=m_gold)
        add_loft(f"thigh_{sx}", [
            ring_ellipse((lx, 0.0, 0.16), 0.062, 0.064, n=12),
            ring_ellipse((lx, 0.0, 0.25), 0.068, 0.070, n=12),
        ], mat=m_steel_d)

    # 2. HEAVY STEEL CUIRASS, ROYAL-BLUE HERALDRY & PAULDRONS
    add_loft("cuirass", [
        ring_ellipse((0, 0.0, 0.20), 0.205, 0.185, n=16),
        ring_ellipse((0, 0.0, 0.34), 0.222, 0.200, n=16),
        ring_ellipse((0, 0.0, 0.47), 0.232, 0.205, n=16),
        ring_ellipse((0, 0.0, 0.53), 0.175, 0.160, n=16),
    ], mat=m_steel)
    # Chest ridge & royal-blue crest medallion
    add_box("chest_ridge", (0.042, 0.045, 0.20), (0, -0.205, 0.40), bevel=0.010, mat=m_gold)
    add_crystal("chest_crest", (-0.09, -0.200, 0.43), scale=(0.036, 0.020, 0.044), mat=m_blue)
    # Thick leather belt & gold buckle
    add_loft("belt", [
        ring_ellipse((0, 0.0, 0.262), 0.226, 0.206, n=16),
        ring_ellipse((0, 0.0, 0.318), 0.226, 0.206, n=16),
    ], mat=m_leather)
    add_box("buckle", (0.098, 0.045, 0.072), (0, -0.208, 0.290), bevel=0.012, mat=m_gold)
    # Armored hip tassets
    for sx in (-1, 1):
        add_box(f"tasset_{sx}", (0.095, 0.155, 0.13), (sx * 0.215, 0.0, 0.22), rot=(0, sx * -0.22, 0), bevel=0.015, mat=m_steel)
    # Heavy Rounded Steel Pauldrons with Gold Trim
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.115, loc=(sx * 0.238, 0.0, 0.485), scale=(1.15, 1.05, 0.80), mat=m_steel)
        add_box(f"pauld_trim_{sx}", (0.14, 0.16, 0.026), (sx * 0.252, 0.0, 0.435), rot=(0, sx * -0.25, 0), bevel=0.006, mat=m_gold)
    # Flowing Royal-Blue Cape (+Y)
    add_loft("cape", [
        ring_ellipse((0, 0.15, 0.49), 0.19, 0.040, n=10),
        ring_ellipse((0, 0.22, 0.34), 0.25, 0.040, n=10),
        ring_ellipse((0, 0.27, 0.14), 0.30, 0.038, n=10),
    ], mat=m_blue)

    # 3. CHIBI ARMS, HEROIC BROADSWORD & MASSIVE KITE SHIELD
    # Right Arm (-X): Firmly gripping Steel Broadsword
    r_hand = Vector((-0.295, -0.155, 0.370))
    add_tube("arm_R", [(-0.200, 0.0, 0.46), (-0.265, -0.075, 0.41), (-0.288, -0.135, 0.375)], [0.068, 0.062, 0.058], mat=m_steel, n=12)
    add_sphere("gaunt_R", r=0.060, loc=r_hand, mat=m_steel_d)

    s_dir = Vector((-0.18, -0.45, 0.87)).normalized()
    s_side = s_dir.cross(Vector((0, 1, 0))).normalized()
    s_fwd = s_side.cross(s_dir).normalized()
    add_tube("sw_grip", [r_hand - s_dir * 0.10, r_hand + s_dir * 0.08], [0.024, 0.024], mat=m_leather, n=8)
    add_sphere("sw_pommel", r=0.038, loc=r_hand - s_dir * 0.12, mat=m_gold)
    add_tube("sw_guard", [r_hand + s_dir * 0.09 - s_side * 0.14, r_hand + s_dir * 0.09 + s_side * 0.14], [0.028, 0.028], mat=m_gold, n=8)
    # Chunky Heroic Steel Broadsword Blade
    bm = bmesh.new()
    segs = [0.00, 0.15, 0.78, 1.00]
    ws = [0.062, 0.068, 0.054, 0.004]
    ths = [0.022, 0.024, 0.018, 0.003]
    b_rings = []
    for t, w, th in zip(segs, ws, ths):
        p = r_hand + s_dir * (0.10 + t * 0.56)
        b_rings.append([
            bm.verts.new(p + s_side * w),
            bm.verts.new(p + s_fwd * th),
            bm.verts.new(p - s_side * w),
            bm.verts.new(p - s_fwd * th),
        ])
    for i in range(len(b_rings) - 1):
        ra, rb = b_rings[i], b_rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    bm.faces.new((b_rings[0][3], b_rings[0][2], b_rings[0][1], b_rings[0][0]))
    bm.faces.new((b_rings[-1][0], b_rings[-1][1], b_rings[-1][2], b_rings[-1][3]))
    link_bm("sw_blade", bm, m_steel, smooth=False)

    # Left Arm (+X): Bracing Massive Royal-Blue & Gold Kite Shield
    l_hand = Vector((0.285, -0.155, 0.375))
    add_tube("arm_L", [(0.200, 0.0, 0.46), (0.260, -0.075, 0.41), (0.278, -0.135, 0.38)], [0.068, 0.062, 0.058], mat=m_steel, n=12)
    add_sphere("gaunt_L", r=0.058, loc=l_hand, mat=m_steel_d)

    # Sculpted Kite Shield attached directly onto left gauntlet!
    sh_c = l_hand + Vector((0.065, -0.055, 0.02))
    n_dir = Vector((0.42, -0.90, 0.04)).normalized()
    up_v = Vector((0, 0, 1))
    rt_v = up_v.cross(n_dir).normalized()
    up_v = n_dir.cross(rt_v).normalized()
    outline = [(0, 0.24), (0.19, 0.16), (0.16, -0.05), (0, -0.25), (-0.16, -0.05), (-0.19, 0.16)]
    bm = bmesh.new()
    fv = [bm.verts.new(sh_c + rt_v * x + up_v * y + n_dir * 0.022) for x, y in outline]
    bv = [bm.verts.new(sh_c + rt_v * x + up_v * y - n_dir * 0.020) for x, y in outline]
    fc = bm.verts.new(sh_c + n_dir * 0.055)
    bc = bm.verts.new(sh_c - n_dir * 0.028)
    for i in range(6):
        inext = (i + 1) % 6
        bm.faces.new((fc, fv[i], fv[inext]))
        bm.faces.new((bc, bv[inext], bv[i]))
        bm.faces.new((fv[i], bv[i], bv[inext], fv[inext]))
    link_bm("shield_face", bm, m_blue, smooth=False)
    # Gold Shield Rim & Center Crest
    add_crystal("shield_emblem", sh_c + n_dir * 0.055, scale=(0.052, 0.028, 0.085), rot=(0, 0, -0.42), mat=m_gold)
    add_crystal("shield_gem", sh_c + n_dir * 0.072, scale=(0.026, 0.018, 0.042), rot=(0, 0, -0.42), mat=m_glow)

    # 4. OPEN-FACE CHIBI KNIGHT GREATHELM, PLUME & DETERMINED FACE
    head_c = Vector((0, 0.0, 0.700))
    add_sphere("head", r=0.220, loc=head_c, scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.030, loc=(0, -0.216, 0.672), scale=(1.10, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.030, loc=(sx * 0.078, -0.198, 0.702), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.214, 0.714), mat=m_catch)
        add_box(f"brow_{sx}", (0.068, 0.024, 0.020), (sx * 0.078, -0.204, 0.746), rot=(0, sx * -0.15, 0), bevel=0.006, mat=m_brow)

    # Iconic Chibi Steel Knight Helmet: back/top dome (cleanly behind face!) + raised slotted visor + chin guard
    add_sphere("helm_dome", r=0.246, loc=(0, 0.062, 0.768), scale=(1.04, 0.98, 0.94), segs=20, rings=14, mat=m_steel)
    # Raised Angular Visor Brow with 3 dark breathing slits
    add_box("helm_visor_brow", (0.38, 0.16, 0.13), (0, -0.155, 0.835), rot=(0.25, 0, 0), bevel=0.032, mat=m_steel)
    for vx in (-0.085, 0.0, 0.085):
        add_box(f"vslit_{vx}", (0.022, 0.04, 0.078), (vx, -0.232, 0.835), rot=(0.25, 0, 0), bevel=0.004, mat=m_steel_d)
    # Lower steel chin-guard framing the cute cheeks cleanly
    add_loft("helm_chin", [
        ring_ellipse((0, -0.01, 0.525), 0.228, 0.222, n=16),
        ring_ellipse((0, -0.02, 0.605), 0.238, 0.230, n=16),
    ], mat=m_steel)
    # Royal-Blue Crest Plume arching over the top of the helmet!
    add_ribbon(
        "helm_plume",
        [(0, -0.06, 0.96), (0, 0.06, 1.09), (0, 0.22, 1.04), (0, 0.32, 0.88)],
        [0.065, 0.095, 0.085, 0.035],
        0.048,
        mat=m_blue,
        side_vec=(1, 0, 0),
    )
    add_box("plume_holder", (0.075, 0.16, 0.05), (0, 0.0, 0.955), bevel=0.012, mat=m_gold)

    finalize_and_preview("warrior", target_h=1.05, rim_color=(0.35, 0.72, 1.0))


if __name__ == "__main__":
    build_warrior()

