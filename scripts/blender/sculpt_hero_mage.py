"""
Custom High-Craft Chibi Miniature Sculpt: Mago de Fogo (mage.glb) — Built 100% from scratch in Blender 5.3.
- Fiery crimson-orange & charcoal chibi pyromancer with expressive amber-glint eyes & warm brown hair tufts
- Large iconic crooked crimson Wizard Hat with wide curved brim, gold-ember band & glowing buckle
- Layered scarlet & charcoal wizard robes with flame-orange hem trim, leather belt & small ember vial
- Right hand firmly gripping a gnarled dark-wood & brass Pyromancer Staff planted on the ground (Z=0),
  topped with a brass ring cradling a blazing faceted Fire Orb
- Left hand raised forward conjuring a crackling floating Fireball with rising flame tongues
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
    add_ring,
    finalize_and_preview,
)


def build_mage():
    clear_scene()

    m_skin     = make_mat("skin",       0xF4CAA6, roughness=0.60, metallic=0.0)
    m_eye      = make_mat("eye_dark",   0x1A1210, roughness=0.14, metallic=0.04)
    m_amber    = make_mat("eye_amber",  0xFB923C, roughness=0.10, emission_hex=0xF97316, emission_strength=1.8)
    m_catch    = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair     = make_mat("hair_brn",   0x4A2E1B, roughness=0.72, metallic=0.0)
    m_crimson  = make_mat("robe_red",   0xC8281E, roughness=0.56, metallic=0.06)
    m_charcoal = make_mat("charcoal",   0x23262F, roughness=0.62, metallic=0.12)
    m_gold     = make_mat("gold_brass", 0xF59E0B, roughness=0.26, metallic=0.86)
    m_wood     = make_mat("staff_wood", 0x4E2E18, roughness=0.78, metallic=0.04)
    m_fire     = make_mat("fire_glow",  0xFF6B2B, roughness=0.10, emission_hex=0xFF5722, emission_strength=3.2)
    m_flame_y  = make_mat("flame_yel",  0xFDE047, roughness=0.10, emission_hex=0xFACC15, emission_strength=3.0)

    # 1. SHOES & FLARED PYROMANCER ROBES
    for sx in (-1, 1):
        add_sphere(f"shoe_{sx}", r=0.058, loc=(sx * 0.100, -0.050, 0.042), scale=(0.95, 1.25, 0.72), mat=m_charcoal)

    add_loft("robe_body", [
        ring_ellipse((0, 0.0, 0.045), 0.255, 0.230, n=18),
        ring_ellipse((0, 0.0, 0.200), 0.218, 0.196, n=18),
        ring_ellipse((0, 0.0, 0.360), 0.198, 0.180, n=18),
        ring_ellipse((0, 0.0, 0.505), 0.162, 0.150, n=18),
    ], mat=m_crimson)
    # Flame-gold hem trim & front charcoal ceremonial panel cleanly flaring below belt
    add_ring("robe_hem", (0, 0.0, 0.055), 0.254, 0.018, segs=18, rot=(0, 0, 0), mat=m_gold)
    add_box("front_panel", (0.120, 0.024, 0.230), (0, -0.218, 0.195), rot=(-0.17, 0, 0), bevel=0.007, mat=m_charcoal)
    add_crystal("panel_ember", (0, -0.235, 0.195), scale=(0.026, 0.014, 0.046), rot=(-0.17, 0, 0), mat=m_fire)

    # Belt, gold buckle & charcoal shoulder mantle (clean clearance above robe_body)
    add_loft("belt", [
        ring_ellipse((0, 0.0, 0.285), 0.218, 0.202, n=18),
        ring_ellipse((0, 0.0, 0.335), 0.218, 0.202, n=18),
    ], mat=m_charcoal)
    add_box("buckle", (0.090, 0.036, 0.064), (0, -0.208, 0.310), bevel=0.010, mat=m_gold)
    add_loft("mantle", [
        ring_ellipse((0, 0.0, 0.375), 0.218, 0.200, n=18),
        ring_ellipse((0, 0.0, 0.450), 0.198, 0.182, n=18),
        ring_ellipse((0, 0.0, 0.515), 0.174, 0.162, n=18),
    ], mat=m_charcoal)
    add_crystal("mantle_clasp", (0, -0.194, 0.450), scale=(0.028, 0.016, 0.040), mat=m_gold)

    # 2. CHIBI ARMS, PYROMANCER STAFF & CONJURED FIREBALL
    r_hand = Vector((-0.280, -0.145, 0.375))
    add_tube("arm_R", [(-0.200, 0.0, 0.425), (-0.252, -0.068, 0.400), (-0.272, -0.125, 0.380)], [0.056, 0.058, 0.066], mat=m_crimson, n=12)
    add_sphere("hand_R", r=0.054, loc=r_hand, mat=m_skin)

    # Gnarled Pyromancer Staff grounded at Z=0 passing through r_hand
    add_tube("staff_shaft", [(-0.295, -0.150, 0.005), (-0.280, -0.145, 0.375), (-0.295, -0.150, 0.94)], [0.025, 0.024, 0.028], mat=m_wood, n=10)
    top = Vector((-0.295, -0.150, 0.94))
    add_ring("staff_cradle", top + Vector((0, 0, 0.11)), 0.105, 0.018, segs=14, mat=m_gold)
    add_sphere("staff_fireorb", r=0.072, loc=top + Vector((0, 0, 0.11)), segs=12, rings=8, mat=m_fire, smooth=False)
    add_crystal("staff_flame_top", top + Vector((0, 0, 0.21)), scale=(0.038, 0.038, 0.065), mat=m_flame_y)

    # Left Arm (+X): Raised palm conjuring a blazing Fireball!
    l_hand = Vector((0.275, -0.170, 0.415))
    add_tube("arm_L", [(0.200, 0.0, 0.425), (0.248, -0.080, 0.418), (0.268, -0.150, 0.415)], [0.056, 0.058, 0.066], mat=m_crimson, n=12)
    add_sphere("hand_L", r=0.052, loc=l_hand, mat=m_skin)
    fb_c = l_hand + Vector((0.01, -0.02, 0.11))
    add_sphere("fireball_core", r=0.078, loc=fb_c, segs=12, rings=8, mat=m_fire, smooth=False)
    for k in range(3):
        a = k * 2.1
        add_crystal(f"fb_tongue_{k}", fb_c + Vector((math.cos(a) * 0.045, math.sin(a) * 0.045, 0.075)), scale=(0.028, 0.028, 0.062), rot=(0.2, 0.2, a), mat=m_flame_y)

    # 3. EXPRESSIVE CHIBI FIRE-MAGE FACE, MESSY HAIR & ICONIC CROOKED WIZARD HAT
    head_c = Vector((0, 0.0, 0.690))
    add_sphere("head", r=0.218, loc=head_c, scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"ear_{sx}", r=0.045, loc=(sx * 0.216, 0.01, 0.680), scale=(0.65, 0.90, 1.0), mat=m_skin)
    add_sphere("nose", r=0.028, loc=(0, -0.214, 0.664), scale=(1.08, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.196, 0.698), scale=(0.90, 0.55, 1.14), mat=m_eye)
        add_sphere(f"amber_{sx}", r=0.017, loc=(sx * 0.078, -0.209, 0.686), scale=(0.9, 0.4, 0.8), mat=m_amber)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.710), mat=m_catch)
        add_box(f"brow_{sx}", (0.068, 0.024, 0.018), (sx * 0.078, -0.200, 0.744), rot=(0, sx * -0.18, 0), bevel=0.005, mat=m_hair)

    # Warm brown hair tufts peeking cleanly under the wizard hat brim (never poking through hat band)
    add_sphere("hair_base", r=0.222, loc=(0, 0.016, 0.708), scale=(1.02, 0.96, 0.72), segs=18, rings=12, mat=m_hair)
    for sx in (-1, 1):
        add_tube(f"hair_tuft_{sx}", [(sx * 0.198, -0.05, 0.72), (sx * 0.208, -0.08, 0.62)], [0.050, 0.026], mat=m_hair, n=8)

    # Iconic Oversized Crooked Pointed Crimson Wizard Hat!
    add_loft("wiz_hat_brim", [
        ring_ellipse((0, 0.0, 0.815), 0.39, 0.37, n=18, wave_amp=0.04, wave_freq=5),
        ring_ellipse((0, 0.0, 0.848), 0.38, 0.36, n=18, wave_amp=0.04, wave_freq=5),
        ring_ellipse((0, 0.0, 0.865), 0.21, 0.20, n=18),
    ], mat=m_crimson)
    # Gold hat band & ember buckle
    add_loft("hat_band", [
        ring_ellipse((0, 0.0, 0.858), 0.215, 0.205, n=18),
        ring_ellipse((0, 0.0, 0.915), 0.200, 0.192, n=18),
    ], mat=m_gold)
    add_box("hat_buckle", (0.088, 0.045, 0.068), (0, -0.206, 0.886), bevel=0.010, mat=m_charcoal)
    add_crystal("hat_gem", (0, -0.228, 0.886), scale=(0.026, 0.016, 0.032), mat=m_fire)
    # Crooked conical wizard hat spire bending playfully to the right & back
    add_loft("wiz_hat_cone", [
        ring_ellipse((0.00, 0.00, 0.910), 0.198, 0.190, n=16),
        ring_ellipse((0.05, 0.03, 1.040), 0.132, 0.128, n=16, rot=(0.12, 0.22, 0)),
        ring_ellipse((0.14, 0.08, 1.150), 0.068, 0.068, n=16, rot=(0.24, 0.45, 0)),
        ring_ellipse((0.23, 0.14, 1.210), 0.012, 0.012, n=16, rot=(0.35, 0.65, 0)),
    ], mat=m_crimson)

    finalize_and_preview("mage", target_h=1.08, rim_color=(1.0, 0.45, 0.20))


if __name__ == "__main__":
    build_mage()

