"""
Bespoke Chibi Hero Sculptor — Batch D: 5 Specialist & Hybrid Classes (100% from scratch in Blender 5.3)
18. alquimista      (Alquimista)
19. dancarina_tempo (Dançarina do Tempo)
20. xama            (Xamã)
21. artifice        (Artífice)
22. canhoneiro      (Canhoneiro)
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
    add_ribbon,
    finalize_and_preview,
)


def sculpt_alquimista():
    clear_scene()
    m_skin  = make_mat("skin",       0xF2C6A0, roughness=0.60, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x1C1410, roughness=0.14)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair  = make_mat("hair_amb",   0x92400E, roughness=0.68)
    m_coat  = make_mat("alch_coat",  0xB45309, roughness=0.62, metallic=0.08)
    m_leath = make_mat("dk_leather", 0x451A03, roughness=0.72)
    m_brass = make_mat("brass",      0xF59E0B, roughness=0.25, metallic=0.88)
    m_acid  = make_mat("acid_grn",   0xA3E635, roughness=0.10, emission_hex=0x84CC16, emission_strength=3.0)
    m_red   = make_mat("reag_red",   0xFB7185, roughness=0.10, emission_hex=0xF43F5E, emission_strength=2.8)

    for sx in (-1, 1):
        lx = sx * 0.105
        add_sphere(f"boot_{sx}", r=0.066, loc=(lx, -0.025, 0.050), scale=(0.94, 1.28, 0.74), mat=m_leath)
        add_loft(f"leg_{sx}", [ring_ellipse((lx, 0, 0.06), 0.058, 0.062, 12), ring_ellipse((lx, 0, 0.24), 0.064, 0.066, 12)], mat=m_leath)

    add_loft("coat", [
        ring_ellipse((0, 0, 0.15), 0.235, 0.210, 16),
        ring_ellipse((0, 0, 0.30), 0.205, 0.185, 16),
        ring_ellipse((0, 0, 0.45), 0.212, 0.190, 16),
        ring_ellipse((0, 0, 0.51), 0.165, 0.150, 16),
    ], mat=m_coat)
    add_loft("belt", [ring_ellipse((0, 0, 0.265), 0.210, 0.192, 16), ring_ellipse((0, 0, 0.315), 0.210, 0.192, 16)], mat=m_leath)
    add_box("buckle", (0.090, 0.042, 0.065), (0, -0.195, 0.290), bevel=0.010, mat=m_brass)
    # Pressurized Dual-Tank Potion Backpack (+Y)!
    add_box("pack_base", (0.28, 0.10, 0.26), (0, 0.21, 0.39), bevel=0.018, mat=m_leath)
    for sx, m in ((-1, m_acid), (1, m_red)):
        add_tube(f"tank_{sx}", [(sx * 0.085, 0.27, 0.26), (sx * 0.085, 0.27, 0.52)], [0.065, 0.065], mat=m, n=12)
        add_sphere(f"tcap_{sx}", r=0.068, loc=(sx * 0.085, 0.27, 0.53), scale=(1, 1, 0.45), mat=m_brass)

    # Right Arm holding glowing Acid-Green Flask; Left Arm holding Crimson Bomb Vial!
    r_hand = Vector((-0.285, -0.165, 0.415))
    l_hand = Vector(( 0.285, -0.165, 0.385))
    add_tube("arm_R", [(-0.185, 0, 0.46), (-0.255, -0.080, 0.43), (-0.278, -0.145, 0.418)], [0.064, 0.058, 0.054], mat=m_coat, n=12)
    add_sphere("glove_R", r=0.054, loc=r_hand, mat=m_leath)
    add_sphere("flask_R", r=0.082, loc=r_hand + Vector((-0.02, -0.02, 0.08)), mat=m_acid)
    add_tube("flask_neck", [r_hand + Vector((-0.02, -0.02, 0.14)), r_hand + Vector((-0.02, -0.02, 0.22))], [0.028, 0.036], mat=m_brass, n=8)

    add_tube("arm_L", [( 0.185, 0, 0.46), ( 0.255, -0.080, 0.41), ( 0.278, -0.145, 0.388)], [0.064, 0.058, 0.054], mat=m_coat, n=12)
    add_sphere("glove_L", r=0.054, loc=l_hand, mat=m_leath)
    add_sphere("vial_L", r=0.072, loc=l_hand + Vector((0.02, -0.02, 0.06)), mat=m_red)

    # Bald Chemist Chibi Head + Expressive Mustache + Brass Goggles Strap on Forehead!
    add_sphere("head", r=0.220, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.96), segs=24, rings=18, mat=m_skin)
    add_sphere("nose", r=0.032, loc=(0, -0.215, 0.668), scale=(1.10, 0.88, 0.82), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"ear_{sx}", r=0.044, loc=(sx * 0.218, -0.01, 0.682), scale=(0.58, 0.78, 1.00), mat=m_skin)
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.198, 0.700), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"catch_{sx}", r=0.011, loc=(sx * 0.070, -0.214, 0.712), mat=m_catch)
        add_box(f"brow_{sx}", (0.068, 0.022, 0.018), (sx * 0.078, -0.202, 0.746), rot=(0, sx * 0.10, 0), bevel=0.005, mat=m_hair)
        # Expressive curved handlebar mustache under the nose!
        add_tube(
            f"stache_{sx}",
            [
                (sx * 0.010, -0.222, 0.640),
                (sx * 0.065, -0.224, 0.630),
                (sx * 0.125, -0.208, 0.634),
                (sx * 0.162, -0.188, 0.652),
            ],
            [0.026, 0.030, 0.022, 0.010],
            mat=m_hair,
            n=10,
        )
    # Snug horizontal leather goggle strap hugging the bald forehead (keeping the dome cleanly bald!)
    add_loft(
        "gog_strap",
        [
            ring_ellipse((0, 0.0, 0.785), 0.212, 0.204, n=22),
            ring_ellipse((0, 0.0, 0.820), 0.200, 0.192, n=22),
        ],
        mat=m_leath,
        cap_start=False,
        cap_end=False,
    )
    # Oversized Brass Goggles with Glowing Green Lenses resting on bald forehead!
    for sx in (-1, 1):
        add_ring(f"gog_{sx}", (sx * 0.088, -0.206, 0.812), 0.060, 0.017, segs=14, mat=m_brass)
        add_sphere(f"glens_{sx}", r=0.046, loc=(sx * 0.088, -0.210, 0.812), scale=(1.0, 0.45, 1.0), mat=m_acid)

    finalize_and_preview("alquimista", target_h=1.05, rim_color=(0.75, 1.0, 0.25))


def sculpt_dancarina_tempo():
    clear_scene()
    m_skin  = make_mat("skin",       0xF6D0B4, roughness=0.58, metallic=0.0)
    m_blush = make_mat("blush",      0xF49797, roughness=0.65)
    m_eye   = make_mat("eye_dark",   0x1C1018, roughness=0.14)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair  = make_mat("hair_blk",   0x181822, roughness=0.46)
    m_red   = make_mat("scarlet",    0xDC2626, roughness=0.42, metallic=0.12)
    m_obs   = make_mat("past_obs",   0x18181B, roughness=0.38, metallic=0.35)
    m_gold  = make_mat("clock_gold", 0xF59E0B, roughness=0.22, metallic=0.90)
    m_fut   = make_mat("fut_red",    0xFB7185, roughness=0.08, emission_hex=0xEF4444, emission_strength=3.2)
    m_past  = make_mat("past_vio",   0xA78BFA, roughness=0.08, emission_hex=0x7C3AED, emission_strength=3.0)

    # 1. Graceful Dancer Legs & Ballet Pointe Slippers with Ribbon Ankle Wraps
    # Left leg planted gracefully, right foot poised slightly forward en demi-pointe
    leg_specs = [
        (-1, -0.092, -0.040, 0.042, 0.0),   # Right leg stepped slightly forward
        ( 1,  0.095,  0.032, 0.040, 0.0),   # Left leg supporting
    ]
    for sx, lx, ly, sz, _ in leg_specs:
        # Slender dancer leg (skin/tights)
        add_loft(f"leg_{sx}", [
            ring_ellipse((lx, ly, 0.045), 0.038, 0.040, 12),
            ring_ellipse((lx * 0.96, ly * 0.6, 0.145), 0.046, 0.048, 12),
            ring_ellipse((lx * 0.92, ly * 0.3, 0.245), 0.052, 0.054, 12),
        ], mat=m_skin)
        # Sleek satin ballet pointe slipper
        add_sphere(f"slipper_{sx}", r=0.052, loc=(lx, ly - 0.028, sz), scale=(0.82, 1.32, 0.62), mat=m_red)
        # Delicate crossed satin ankle ribbons
        for rz in (0.068, 0.098, 0.126):
            add_loft(f"ribbon_wrap_{sx}_{int(rz*100)}", [
                ring_ellipse((lx, ly * 0.85, rz - 0.008), 0.044, 0.046, 12),
                ring_ellipse((lx, ly * 0.85, rz + 0.008), 0.044, 0.046, 12),
            ], mat=m_red, cap_start=False, cap_end=False)

    # 2. Fitted Ballet Corset Bodice + Layered Flared Ruffled Tutu Skirt + Back Bow & Silk Ribbons
    add_loft("bodice", [
        ring_ellipse((0, 0, 0.25), 0.148, 0.132, 16),
        ring_ellipse((0, 0, 0.35), 0.168, 0.148, 16),
        ring_ellipse((0, 0, 0.45), 0.162, 0.142, 16),
        ring_ellipse((0, 0, 0.50), 0.128, 0.118, 16),
    ], mat=m_red)
    # Corset golden V-embroidery on front chest
    for sx in (-1, 1):
        add_tube(f"corset_trim_{sx}", [(0, -0.146, 0.30), (sx * 0.085, -0.132, 0.44)], [0.011, 0.010], mat=m_gold, n=6)
    add_crystal("corset_gem", (0, -0.156, 0.39), scale=(0.024, 0.014, 0.034), mat=m_fut)

    # Full Flared Ruffled Ballet Tutu (Two-tier: scarlet ruffled outer + obsidian ruffled petticoat)
    add_loft("tutu_outer", [
        ring_ellipse((0, 0, 0.285), 0.152, 0.136, 24),
        ring_ellipse((0, 0, 0.240), 0.255, 0.242, 24, wave_amp=0.06, wave_freq=10),
        ring_ellipse((0, 0, 0.185), 0.315, 0.300, 24, wave_amp=0.09, wave_freq=10),
    ], mat=m_red, cap_end=False)
    add_loft("tutu_inner", [
        ring_ellipse((0, 0, 0.260), 0.148, 0.134, 24),
        ring_ellipse((0, 0, 0.200), 0.245, 0.232, 24, wave_amp=0.05, wave_freq=10),
        ring_ellipse((0, 0, 0.148), 0.288, 0.276, 24, wave_amp=0.08, wave_freq=10),
    ], mat=m_obs, cap_end=False)

    # Golden satin waist sash + sculpted back bow + flowing silk dancer ribbons
    add_loft("belt", [
        ring_ellipse((0, 0, 0.268), 0.164, 0.148, 18),
        ring_ellipse((0, 0, 0.302), 0.164, 0.148, 18),
    ], mat=m_gold)
    add_sphere("bow_knot", r=0.032, loc=(0, 0.162, 0.285), mat=m_gold)
    for sx in (-1, 1):
        add_sphere(f"bow_loop_{sx}", r=0.048, loc=(sx * 0.058, 0.182, 0.292), scale=(1.35, 0.62, 0.82), rot=(0, sx * -0.25, sx * 0.22), mat=m_red)
        add_ribbon(
            f"sash_ribbon_{sx}",
            [
                (sx * 0.032, 0.172, 0.275),
                (sx * 0.110, 0.255, 0.190),
                (sx * 0.175, 0.320, 0.095),
            ],
            [0.044, 0.058, 0.024], 0.012, mat=m_red if sx == 1 else m_obs,
        )

    # 3. Graceful Ballet Port-de-Bras Arms (Off-shoulder puffs + slender arms + Twin Rapiers)
    for sx in (-1, 1):
        add_sphere(f"puff_sleeve_{sx}", r=0.056, loc=(sx * 0.172, -0.005, 0.445), scale=(1.05, 0.95, 0.85), mat=m_red if sx == -1 else m_obs)

    r_hand = Vector((-0.315, -0.175, 0.455))
    l_hand = Vector(( 0.310, -0.105, 0.565))  # Raised graceful ballet arm!
    add_tube("arm_R", [(-0.175, 0, 0.445), (-0.255, -0.090, 0.440), (-0.305, -0.160, 0.452)], [0.044, 0.038, 0.034], mat=m_skin, n=12)
    add_sphere("hand_R", r=0.042, loc=r_hand, mat=m_skin)
    add_tube("arm_L", [( 0.175, 0, 0.445), ( 0.255, -0.045, 0.495), ( 0.300, -0.095, 0.555)], [0.044, 0.038, 0.034], mat=m_skin, n=12)
    add_sphere("hand_L", r=0.042, loc=l_hand, mat=m_skin)
    # Delicate golden wrist bracelets
    add_sphere("wrist_R", r=0.038, loc=(-0.295, -0.145, 0.450), scale=(1.0, 1.0, 0.65), mat=m_gold)
    add_sphere("wrist_L", r=0.038, loc=( 0.292, -0.088, 0.542), scale=(1.0, 1.0, 0.65), mat=m_gold)

    # Future Crimson Rapier (-X) & Past Violet-Obsidian Rapier (+X)
    add_sphere("rap_cup_R", r=0.042, loc=r_hand + Vector((-0.02, -0.04, 0.02)), mat=m_gold)
    add_tube("rap_fut", [r_hand, r_hand + Vector((-0.24, -0.44, 0.28))], [0.016, 0.004], mat=m_fut, n=8)
    add_sphere("rap_cup_L", r=0.042, loc=l_hand + Vector((0.02, -0.03, 0.02)), mat=m_gold)
    add_tube("rap_past", [l_hand, l_hand + Vector((0.28, -0.24, 0.32))], [0.016, 0.004], mat=m_past, n=8)

    # 4. Graceful Chibi Dancer Head + High Ballerina Hair Bun + Silk Hair Ribbon (NO rings/halos!)
    add_sphere("head", r=0.212, loc=(0, 0, 0.688), scale=(1.02, 0.98, 0.93), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.022, loc=(0, -0.210, 0.664), scale=(1.05, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"ear_{sx}", r=0.036, loc=(sx * 0.208, -0.01, 0.678), scale=(0.55, 0.78, 1.0), mat=m_skin)
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.075, -0.192, 0.696), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"catch_{sx}", r=0.011, loc=(sx * 0.067, -0.208, 0.708), mat=m_catch)
        add_sphere(f"blush_{sx}", r=0.026, loc=(sx * 0.110, -0.182, 0.656), scale=(1.15, 0.35, 0.65), mat=m_blush)
        # Soft side-swept dancer bangs framing the cheeks
        add_tube(f"bang_{sx}", [(sx * 0.06, -0.175, 0.835), (sx * 0.165, -0.135, 0.745), (sx * 0.185, -0.085, 0.625)], [0.044, 0.038, 0.016], mat=m_hair, n=8)

    add_sphere("hair_cap", r=0.224, loc=(0, 0.024, 0.728), scale=(1.03, 0.99, 0.89), segs=20, rings=14, mat=m_hair)
    # Classic High Ballerina Chignon / Bun on top-back of head + silk scrunchie & floral gem pin
    add_sphere("hair_bun", r=0.108, loc=(0, 0.095, 0.925), scale=(1.06, 0.98, 0.90), segs=16, rings=12, mat=m_hair)
    add_loft("bun_ribbon", [
        ring_ellipse((0, 0.085, 0.862), 0.105, 0.102, 16),
        ring_ellipse((0, 0.085, 0.892), 0.112, 0.108, 16),
    ], mat=m_red, cap_start=False, cap_end=False)
    # Side floral/crystal hair ornament tucked neatly by the bun (no hoop!)
    add_crystal("hair_gem", (0.105, -0.010, 0.875), scale=(0.028, 0.020, 0.036), rot=(0.2, 0.4, 0.0), mat=m_fut)
    for k in range(4):
        a = k * math.pi * 0.5
        add_sphere(f"hair_petal_{k}", r=0.020, loc=(0.105 + math.cos(a) * 0.022, -0.015, 0.875 + math.sin(a) * 0.022), segs=8, rings=6, mat=m_gold)

    finalize_and_preview("dancarina_tempo", target_h=1.08, rim_color=(1.0, 0.25, 0.40))


def sculpt_xama():
    clear_scene()
    m_teal = make_mat("shaman_tl", 0x0D9488, roughness=0.56, metallic=0.08)
    m_wood = make_mat("earth_wd",  0x6B4226, roughness=0.78)
    m_bone = make_mat("bone_msk",  0xFEF3C7, roughness=0.52)
    m_red  = make_mat("tribal_rd", 0xDC2626, roughness=0.52)
    m_glow = make_mat("spirit_tl", 0x2DD4BF, roughness=0.08, emission_hex=0x14B8A6, emission_strength=3.2)

    for sx in (-1, 1):
        add_sphere(f"shoe_{sx}", r=0.058, loc=(sx * 0.10, -0.045, 0.044), scale=(0.95, 1.25, 0.72), mat=m_wood)
    add_loft("robe", [
        ring_ellipse((0, 0, 0.045), 0.252, 0.228, 18, wave_amp=0.05, wave_freq=6),
        ring_ellipse((0, 0, 0.200), 0.218, 0.196, 18),
        ring_ellipse((0, 0, 0.360), 0.198, 0.180, 18),
        ring_ellipse((0, 0, 0.505), 0.165, 0.150, 18),
    ], mat=m_wood)
    add_ring("robe_hem", (0, 0, 0.055), 0.252, 0.018, segs=18, rot=(0, 0, 0), mat=m_teal)
    add_box("stole", (0.122, 0.024, 0.245), (0, -0.216, 0.205), rot=(-0.17, 0, 0), bevel=0.007, mat=m_teal)
    # Bone Necklace Beads around collar
    for k in range(7):
        a = -math.pi * 0.80 + k * (math.pi * 0.60 / 6)
        add_sphere(f"bead_{k}", r=0.026, loc=(math.cos(a) * 0.185, math.sin(a) * 0.175, 0.49), mat=m_bone)

    # Arms + Carved Glowing Spirit Totem-Staff + Floating Mini Spirit Totem!
    r_hand = Vector((-0.280, -0.145, 0.375))
    l_hand = Vector(( 0.275, -0.170, 0.415))
    add_tube("arm_R", [(-0.182, 0, 0.46), (-0.250, -0.068, 0.41), (-0.272, -0.125, 0.38)], [0.064, 0.060, 0.056], mat=m_teal, n=12)
    add_sphere("hand_R", r=0.052, loc=r_hand, mat=m_wood)
    add_tube("arm_L", [( 0.182, 0, 0.46), ( 0.245, -0.080, 0.43), ( 0.268, -0.150, 0.418)], [0.064, 0.060, 0.056], mat=m_teal, n=12)
    add_sphere("hand_L", r=0.052, loc=l_hand, mat=m_wood)

    add_tube("totem_staff", [(-0.292, -0.148, 0.005), (-0.280, -0.145, 0.375), (-0.292, -0.148, 0.92)], [0.026, 0.026, 0.030], mat=m_wood, n=10)
    top = Vector((-0.292, -0.148, 0.96))
    add_box("tst_head", (0.14, 0.10, 0.15), top, bevel=0.018, mat=m_wood)
    add_box("tst_wings", (0.26, 0.04, 0.055), top + Vector((0, 0, 0.02)), bevel=0.010, mat=m_teal)
    add_crystal("tst_gem", top + Vector((0, -0.055, 0.02)), scale=(0.036, 0.018, 0.048), mat=m_glow)

    # Floating Miniature Ancestral Spirit Totem above left hand
    add_box("mini_totem", (0.11, 0.09, 0.18), l_hand + Vector((0.02, -0.02, 0.14)), bevel=0.015, mat=m_wood)
    add_crystal("mt_eye", l_hand + Vector((0.02, -0.072, 0.16)), scale=(0.032, 0.015, 0.028), mat=m_glow)

    # Iconic Carved Chibi Tribal Spirit Mask Head + Crown of 5 Colorful Feathers!
    add_sphere("head_base", r=0.215, loc=(0, 0.02, 0.695), scale=(1.0, 0.96, 0.92), segs=18, rings=14, mat=m_wood)
    add_box("spirit_mask", (0.34, 0.16, 0.36), (0, -0.125, 0.705), bevel=0.045, mat=m_bone)
    for sx in (-1, 1):
        add_crystal(f"meye_{sx}", (sx * 0.078, -0.212, 0.725), scale=(0.042, 0.018, 0.028), mat=m_glow)
        add_box(f"mpaint_{sx}", (0.068, 0.024, 0.022), (sx * 0.088, -0.208, 0.655), bevel=0.004, mat=m_red)
    for k in range(5):
        a = -0.88 + k * (1.76 / 4)
        add_crystal(f"feather_{k}", (math.sin(a) * 0.25, 0.0, 0.94 + math.cos(a) * 0.14), scale=(0.040, 0.018, 0.145), rot=(0, a, 0), mat=m_red if k % 2 == 0 else m_teal)

    finalize_and_preview("xama", target_h=1.08, rim_color=(0.15, 0.95, 0.85))


def sculpt_artifice():
    clear_scene()
    m_skin  = make_mat("skin",       0xF2C6A0, roughness=0.60, metallic=0.0)
    m_hair  = make_mat("hair_brn",   0x3B2314, roughness=0.70)
    m_blue  = make_mat("eng_blue",   0x0284C7, roughness=0.45, metallic=0.28)
    m_steel = make_mat("steel_hull", 0x475569, roughness=0.30, metallic=0.84)
    m_brass = make_mat("brass_gear", 0xF59E0B, roughness=0.25, metallic=0.90)
    m_cyan  = make_mat("arc_cyan",   0x38BDF8, roughness=0.08, emission_hex=0x0EA5E9, emission_strength=3.2)

    for sx in (-1, 1):
        lx = sx * 0.105
        add_sphere(f"boot_{sx}", r=0.068, loc=(lx, -0.025, 0.052), scale=(0.95, 1.28, 0.76), mat=m_steel)
        add_loft(f"leg_{sx}", [ring_ellipse((lx, 0, 0.06), 0.060, 0.064, 12), ring_ellipse((lx, 0, 0.24), 0.066, 0.068, 12)], mat=m_steel)

    add_loft("jacket", [
        ring_ellipse((0, 0, 0.19), 0.205, 0.185, 16),
        ring_ellipse((0, 0, 0.34), 0.215, 0.195, 16),
        ring_ellipse((0, 0, 0.47), 0.222, 0.198, 16),
        ring_ellipse((0, 0, 0.52), 0.168, 0.152, 16),
    ], mat=m_blue)
    add_loft("belt", [ring_ellipse((0, 0, 0.265), 0.218, 0.198, 16), ring_ellipse((0, 0, 0.315), 0.218, 0.198, 16)], mat=m_brass)
    add_crystal("chest_arc", (0, -0.205, 0.40), scale=(0.040, 0.020, 0.045), mat=m_cyan)
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.105, loc=(sx * 0.225, 0, 0.48), scale=(1.1, 1.0, 0.78), mat=m_brass)

    # Brass Gear Backpack (+Y) + Cute Hovering Mini Turret-Drone Companion!
    add_box("mech_pack", (0.28, 0.14, 0.28), (0, 0.21, 0.40), bevel=0.020, mat=m_steel)
    add_ring("back_gear", (0, 0.29, 0.42), 0.12, 0.022, segs=10, mat=m_brass, smooth=False)
    dc = Vector((0.40, 0.02, 0.88))
    add_sphere("mini_drone", r=0.095, loc=dc, mat=m_steel)
    add_ring("drone_ring", dc, 0.135, 0.016, segs=12, rot=(0.2, 0.2, 0), mat=m_brass)
    add_sphere("drone_eye", r=0.042, loc=dc + Vector((0, -0.088, 0)), scale=(1, 0.5, 1), mat=m_cyan)

    # Right Arm holding Arcane-Tech Laser Blaster; Left Arm holding Heavy Brass Wrench!
    r_hand = Vector((-0.285, -0.175, 0.395))
    l_hand = Vector(( 0.285, -0.155, 0.380))
    add_tube("arm_R", [(-0.185, 0, 0.46), (-0.255, -0.085, 0.42), (-0.278, -0.155, 0.398)], [0.064, 0.058, 0.054], mat=m_blue, n=12)
    add_sphere("glove_R", r=0.054, loc=r_hand, mat=m_steel)
    add_box("blaster_b", (0.095, 0.28, 0.115), r_hand + Vector((0, -0.10, 0.02)), bevel=0.016, mat=m_steel)
    add_tube("blaster_bar", [r_hand + Vector((0, -0.22, 0.04)), r_hand + Vector((0, -0.38, 0.04))], [0.036, 0.044], mat=m_brass, n=10)
    add_sphere("blaster_c", r=0.036, loc=r_hand + Vector((0, -0.39, 0.04)), mat=m_cyan)

    add_tube("arm_L", [( 0.185, 0, 0.46), ( 0.255, -0.075, 0.41), ( 0.278, -0.135, 0.385)], [0.064, 0.058, 0.054], mat=m_blue, n=12)
    add_sphere("glove_L", r=0.054, loc=l_hand, mat=m_steel)
    add_tube("wrench_s", [l_hand + Vector((0, 0, -0.14)), l_hand + Vector((0, -0.02, 0.24))], [0.024, 0.026], mat=m_brass, n=8)
    add_box("wrench_h", (0.12, 0.055, 0.075), l_hand + Vector((0, -0.02, 0.26)), bevel=0.012, mat=m_brass)

    # Engineer Chibi Head + Steel Helmet + Glowing Cyan Tech-Visor Goggles!
    add_sphere("head", r=0.220, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.028, loc=(0, -0.214, 0.664), scale=(1.08, 0.85, 0.80), mat=m_skin)
    add_sphere("ehelm", r=0.236, loc=(0, 0.025, 0.745), scale=(1.04, 1.00, 0.88), segs=20, rings=14, mat=m_steel)
    add_box("tech_visor", (0.30, 0.09, 0.095), (0, -0.195, 0.718), bevel=0.018, mat=m_brass)
    add_box("tech_lens",  (0.25, 0.04, 0.062), (0, -0.232, 0.718), bevel=0.008, mat=m_cyan, smooth=False)

    finalize_and_preview("artifice", target_h=1.06, rim_color=(0.20, 0.82, 1.0))


def sculpt_canhoneiro():
    clear_scene()
    m_skin  = make_mat("skin",       0xE6B08A, roughness=0.62, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x181210, roughness=0.14)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_beard = make_mat("beard_dk",   0x291A12, roughness=0.76)
    m_red   = make_mat("artil_red",  0xB91C1C, roughness=0.52, metallic=0.12)
    m_iron  = make_mat("cast_iron",  0x1E293B, roughness=0.34, metallic=0.84)
    m_brass = make_mat("brass_bnd",  0xF59E0B, roughness=0.25, metallic=0.90)
    m_wood  = make_mat("keg_wood",   0x784421, roughness=0.76)
    m_fuse  = make_mat("fuse_glow",  0xFB923C, roughness=0.08, emission_hex=0xFF5722, emission_strength=3.2)

    for sx in (-1, 1):
        lx = sx * 0.112
        add_sphere(f"boot_{sx}", r=0.072, loc=(lx, -0.025, 0.054), scale=(0.98, 1.28, 0.76), mat=m_iron)
        add_loft(f"leg_{sx}", [ring_ellipse((lx, 0, 0.06), 0.064, 0.068, 12), ring_ellipse((lx, 0, 0.24), 0.070, 0.072, 12)], mat=m_iron)

    add_loft("coat", [
        ring_ellipse((0, 0, 0.18), 0.220, 0.198, 16),
        ring_ellipse((0, 0, 0.34), 0.235, 0.210, 16),
        ring_ellipse((0, 0, 0.47), 0.242, 0.215, 16),
        ring_ellipse((0, 0, 0.52), 0.178, 0.162, 16),
    ], mat=m_red)
    add_loft("belt", [ring_ellipse((0, 0, 0.265), 0.238, 0.214, 16), ring_ellipse((0, 0, 0.320), 0.238, 0.214, 16)], mat=m_iron)
    add_box("buckle", (0.10, 0.045, 0.072), (0, -0.218, 0.292), bevel=0.012, mat=m_brass)

    # Right Arm bracing MASSIVE Brass-Banded Hand-Cannon over right shoulder!
    r_hand = Vector((-0.30, -0.14, 0.46))
    add_tube("arm_R", [(-0.21, 0, 0.46), (-0.29, -0.06, 0.45), (-0.30, -0.13, 0.46)], [0.070, 0.064, 0.058], mat=m_red, n=12)
    add_sphere("glove_R", r=0.058, loc=r_hand, mat=m_iron)
    add_tube("cannon", [(-0.30, 0.26, 0.56), (-0.30, -0.08, 0.54), (-0.30, -0.44, 0.52)], [0.105, 0.125, 0.145], mat=m_iron, n=12)
    add_ring("cband1", (-0.30, -0.40, 0.52), 0.148, 0.022, segs=12, mat=m_brass)
    add_ring("cband2", (-0.30,  0.04, 0.55), 0.125, 0.020, segs=12, mat=m_brass)
    add_sphere("cmuzzle", r=0.085, loc=(-0.30, -0.45, 0.52), scale=(1, 0.35, 1), mat=m_fuse)

    # Left Arm carrying Oak Gunpowder Barrel with Glowing Lit Fuse!
    l_hand = Vector((0.29, -0.14, 0.36))
    add_tube("arm_L", [(0.21, 0, 0.46), (0.28, -0.06, 0.40), (0.29, -0.12, 0.36)], [0.070, 0.064, 0.058], mat=m_red, n=12)
    add_sphere("glove_L", r=0.056, loc=l_hand, mat=m_iron)
    kc = l_hand + Vector((0.06, -0.02, -0.04))
    add_loft("keg", [ring_ellipse(kc + Vector((0, 0, -0.12)), 0.10, 0.10, 12), ring_ellipse(kc, 0.13, 0.13, 12), ring_ellipse(kc + Vector((0, 0, 0.12)), 0.10, 0.10, 12)], mat=m_wood)
    add_ring("kr1", kc + Vector((0, 0, -0.06)), 0.122, 0.014, segs=12, rot=(0, 0, 0), mat=m_brass)
    add_ring("kr2", kc + Vector((0, 0,  0.06)), 0.122, 0.014, segs=12, rot=(0, 0, 0), mat=m_brass)
    add_crystal("keg_fuse", kc + Vector((0, 0, 0.18)), scale=(0.040, 0.040, 0.058), mat=m_fuse)

    # Burly Bearded Artillery Captain Face (with Eyepatch!) + Pirate Tricorne Hat!
    add_sphere("head", r=0.222, loc=(0, 0, 0.695), scale=(1.04, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.034, loc=(0, -0.218, 0.672), scale=(1.15, 0.90, 0.85), mat=m_skin)
    add_sphere("eye_L", r=0.030, loc=(0.080, -0.200, 0.705), scale=(0.90, 0.55, 1.12), mat=m_eye)
    add_sphere("catch_L", r=0.010, loc=(0.072, -0.216, 0.716), mat=m_catch)
    # Pirate Eyepatch over right eye (-X)!
    add_box("eyepatch", (0.078, 0.035, 0.068), (-0.080, -0.208, 0.705), bevel=0.012, mat=m_iron)
    for sx in (-1, 1):
        add_sphere(f"stache_{sx}", r=0.048, loc=(sx * 0.058, -0.212, 0.630), scale=(1.35, 0.72, 0.72), rot=(0, sx * -0.22, 0), mat=m_beard)
    add_loft("c_beard", [ring_ellipse((0, -0.175, 0.60), 0.14, 0.065, 12), ring_ellipse((0, -0.190, 0.52), 0.11, 0.055, 12), ring_ellipse((0, -0.175, 0.45), 0.05, 0.035, 12)], mat=m_beard)

    # Iconic Pirate Captain Tricorne Hat with Gold Trim!
    add_loft("tricorne", [
        ring_ellipse((0, 0, 0.815), 0.36, 0.34, 12, wave_amp=0.14, wave_freq=3),
        ring_ellipse((0, 0, 0.910), 0.28, 0.26, 12, wave_amp=0.12, wave_freq=3),
        ring_ellipse((0, 0, 1.000), 0.15, 0.15, 12),
    ], mat=m_iron)
    add_ring("tri_trim", (0, 0, 0.915), 0.285, 0.018, segs=12, rot=(0, 0, 0), mat=m_brass)

    finalize_and_preview("canhoneiro", target_h=1.06, rim_color=(1.0, 0.40, 0.20))


if __name__ == "__main__":
    only = set(sys.argv[sys.argv.index("--") + 1:]) if "--" in sys.argv else None
    batch = [
        ("alquimista", sculpt_alquimista),
        ("dancarina_tempo", sculpt_dancarina_tempo),
        ("xama", sculpt_xama),
        ("artifice", sculpt_artifice),
        ("canhoneiro", sculpt_canhoneiro),
    ]
    for key, fn in batch:
        if only and key not in only:
            continue
        fn()

