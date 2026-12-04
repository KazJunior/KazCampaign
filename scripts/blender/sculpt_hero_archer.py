"""
Custom High-Craft Chibi Miniature Sculpt: Arqueiro (archer.glb) — Built 100% from scratch in Blender 5.3.
- Agile emerald-green & warm leather chibi forest marksman
- Sharp, focused chibi ranger face with emerald-glint eyes, auburn hair bangs & open-front pointed emerald hood
- Layered forest ranger tunic with asymmetrical leather shoulder guard, cross-chest strap, cuffed leather boots & back quiver of feathered arrows
- Left hand extended holding a sculpted Wooden Recurve Bow with taut bowstring & glowing emerald-tipped arrow nocked
- Right hand positioned cleanly at the nock/draw position
"""
import math
import os
import sys
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from chibi_sculpt_utils import (
    clear_scene,
    make_mat,
    add_sphere,
    add_box,
    add_loft,
    ring_ellipse,
    add_tube,
    add_crystal,
    add_chibi_hood,
    finalize_and_preview,
)


def build_archer():
    clear_scene()

    m_skin     = make_mat("skin",       0xF2C6A0, roughness=0.60, metallic=0.0)
    m_eye      = make_mat("eye_dark",   0x141814, roughness=0.14, metallic=0.04)
    m_iris     = make_mat("eye_emr",    0x4ADE80, roughness=0.10, emission_hex=0x22C55E, emission_strength=1.6)
    m_catch    = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair     = make_mat("hair_aub",   0x9A4824, roughness=0.68, metallic=0.0)
    m_green    = make_mat("ranger_grn", 0x1E8E52, roughness=0.62, metallic=0.04)
    m_green_dk = make_mat("ranger_dk",  0x135E36, roughness=0.66, metallic=0.04)
    m_leather  = make_mat("leather",    0x784421, roughness=0.70, metallic=0.04)
    m_boot     = make_mat("boot_dk",    0x4A2B16, roughness=0.72, metallic=0.04)
    m_wood     = make_mat("bow_wood",   0x8B5A2B, roughness=0.62, metallic=0.04)
    m_gold     = make_mat("brass_trim", 0xEAB308, roughness=0.28, metallic=0.85)
    m_fletch   = make_mat("fletch_wht", 0xF8FAFC, roughness=0.50, metallic=0.04)
    m_arrow    = make_mat("arrow_glow", 0x4ADE80, roughness=0.12, emission_hex=0x22C55E, emission_strength=2.8)

    # 1. RANGER BOOTS & LEGS
    for sx in (-1, 1):
        lx = sx * 0.102
        add_sphere(f"boot_{sx}", r=0.066, loc=(lx, -0.025, 0.050), scale=(0.94, 1.26, 0.75), mat=m_boot)
        add_loft(f"cuff_{sx}", [
            ring_ellipse((lx, 0.0, 0.06), 0.060, 0.064, n=12),
            ring_ellipse((lx, 0.0, 0.16), 0.066, 0.070, n=12),
        ], mat=m_leather)
        add_loft(f"leg_{sx}", [
            ring_ellipse((lx, 0.0, 0.15), 0.056, 0.058, n=12),
            ring_ellipse((lx, 0.0, 0.25), 0.062, 0.064, n=12),
        ], mat=m_green_dk)

    # 2. FOREST RANGER TUNIC, CROSS-STRAP, LEATHER PAULDRON & BACK QUIVER
    add_loft("tunic", [
        ring_ellipse((0, 0.0, 0.16), 0.215, 0.192, n=16),
        ring_ellipse((0, 0.0, 0.30), 0.200, 0.180, n=16),
        ring_ellipse((0, 0.0, 0.44), 0.208, 0.185, n=16),
        ring_ellipse((0, 0.0, 0.51), 0.162, 0.148, n=16),
    ], mat=m_green)
    # Leather belt & brass buckle
    add_loft("belt", [
        ring_ellipse((0, 0.0, 0.265), 0.208, 0.188, n=16),
        ring_ellipse((0, 0.0, 0.315), 0.208, 0.188, n=16),
    ], mat=m_leather)
    add_box("buckle", (0.088, 0.042, 0.065), (0, -0.190, 0.290), bevel=0.010, mat=m_gold)
    # Diagonal cross-chest leather quiver strap
    add_tube("chest_strap", [(0.16, -0.11, 0.48), (0.0, -0.195, 0.38), (-0.17, -0.11, 0.28)], [0.026, 0.028, 0.026], mat=m_leather, n=8)
    # Asymmetrical Leather Shoulder Guard on bow arm (+X)
    add_sphere("bow_pauldron", r=0.100, loc=(0.215, 0.0, 0.475), scale=(1.10, 1.02, 0.78), mat=m_leather)
    # Short Ranger Cloak (+Y)
    add_loft("cloak", [
        ring_ellipse((0, 0.14, 0.49), 0.17, 0.038, n=10),
        ring_ellipse((0, 0.20, 0.34), 0.22, 0.038, n=10),
        ring_ellipse((0, 0.23, 0.20), 0.25, 0.035, n=10),
    ], mat=m_green_dk)

    # Diagonal Leather Quiver with 3 Feathered Arrows on Back (+Y)!
    add_tube("quiver", [(-0.14, 0.21, 0.28), (0.14, 0.24, 0.58)], [0.056, 0.072], mat=m_leather, n=10)
    for i, off in enumerate((-0.030, 0.0, 0.030)):
        base_a = Vector((0.14 + off, 0.24, 0.58))
        tip_a = base_a + Vector((0.05, 0.01, 0.12))
        add_tube(f"q_arr_{i}", [base_a, tip_a], [0.010, 0.010], mat=m_wood, n=6)
        add_crystal(f"q_fletch_{i}", tip_a, scale=(0.020, 0.014, 0.042), mat=m_fletch if i != 1 else m_arrow)

    # 3. ARMS, SCULPTED RECURVE BOW & GLOWING NOCKED ARROW
    # Left Arm (+X): Extended forward gripping the Recurve Bow solidly!
    l_hand = Vector((0.220, -0.255, 0.405))
    add_tube("arm_L", [(0.180, 0.0, 0.455), (0.230, -0.120, 0.425), (0.225, -0.225, 0.408)], [0.062, 0.056, 0.052], mat=m_green, n=12)
    add_sphere("glove_L", r=0.054, loc=l_hand, mat=m_leather)

    # Right Arm (-X): Raised drawing back the bowstring/arrow
    r_hand = Vector((-0.180, -0.165, 0.415))
    add_tube("arm_R", [(-0.180, 0.0, 0.455), (-0.235, -0.075, 0.430), (-0.195, -0.145, 0.418)], [0.062, 0.056, 0.052], mat=m_green, n=12)
    add_sphere("glove_R", r=0.054, loc=r_hand, mat=m_leather)

    # Sculpted Wooden Recurve Bow centered at l_hand, aiming forward (-Y)
    bow_pts = [
        l_hand + Vector((0.0, 0.10, -0.34)),
        l_hand + Vector((0.0, 0.01, -0.18)),
        l_hand + Vector((0.0, -0.03, 0.00)),
        l_hand + Vector((0.0, 0.01,  0.18)),
        l_hand + Vector((0.0, 0.10,  0.34)),
    ]
    add_tube("recurve_bow", bow_pts, [0.014, 0.024, 0.028, 0.024, 0.014], mat=m_wood, n=8)
    # Taut Bowstring pulled back slightly
    pull = l_hand + Vector((-0.02, 0.18, 0.0))
    add_tube("bowstring", [bow_pts[0], pull, bow_pts[-1]], [0.006, 0.006, 0.006], mat=m_fletch, n=6)
    # Nocked Arrow with Glowing Emerald Arrowhead!
    arr_tip = l_hand + Vector((0.0, -0.26, 0.0))
    add_tube("arrow_shaft", [pull, arr_tip], [0.012, 0.012], mat=m_wood, n=6)
    add_crystal("arrow_head", arr_tip + Vector((0.0, -0.04, 0.0)), scale=(0.030, 0.020, 0.068), rot=(math.pi * 0.5, 0, 0), mat=m_arrow)
    add_crystal("arrow_fletch", pull + Vector((0.0, 0.02, 0.0)), scale=(0.024, 0.016, 0.040), rot=(math.pi * 0.5, 0, 0), mat=m_fletch)

    # 4. FOCUSED CHIBI RANGER FACE, AUBURN BANGS & OPEN-FRONT EMERALD HOOD
    head_c = Vector((0, 0.0, 0.695))
    add_sphere("head", r=0.218, loc=head_c, scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.028, loc=(0, -0.214, 0.668), scale=(1.08, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.030, loc=(sx * 0.078, -0.196, 0.702), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.016, loc=(sx * 0.078, -0.208, 0.690), scale=(0.9, 0.4, 0.8), mat=m_iris)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.714), mat=m_catch)
        add_box(f"brow_{sx}", (0.068, 0.024, 0.018), (sx * 0.078, -0.202, 0.748), rot=(0, sx * -0.18, 0), bevel=0.005, mat=m_hair)

    # Sleek swept auburn hair cap & pointed bangs peeking cleanly under the hood rim
    add_sphere("hair_cap", r=0.224, loc=(0, 0.015, 0.735), scale=(1.02, 0.98, 0.86), segs=18, rings=12, mat=m_hair)
    for b_pt, t_pt in [
        ((-0.11, -0.17, 0.82), (-0.15, -0.21, 0.74)),
        ((-0.02, -0.19, 0.83), (-0.05, -0.22, 0.76)),
        (( 0.08, -0.18, 0.82), ( 0.12, -0.21, 0.74)),
    ]:
        add_tube(f"bang_{b_pt[0]}", [b_pt, t_pt], [0.042, 0.012], mat=m_hair, n=8)
    # Open-front Pointed Emerald Ranger Hood
    add_chibi_hood("ranger_hood", head_z=0.695, mat_hood=m_green, mat_trim=m_green_dk)

    finalize_and_preview("archer", target_h=1.05, rim_color=(0.35, 1.0, 0.58))


if __name__ == "__main__":
    build_archer()

