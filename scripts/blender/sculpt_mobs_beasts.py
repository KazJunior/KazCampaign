"""
Boss-Grade Faceted Low-Poly Monster Sculptor — Batch 1: 12 Beasts, Drakes, Crawlers & Worms
spider, void_crawler, spectral_wolf, thunder_wolf, hell_hound, temporal_hound,
war_bear, magma_lizard, lava_worm, volcanic_drake, chronos_drake, iron_gargoyle
"""
import math
import os
import sys
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from monster_sculpt_lib import (
    clear_scene, make_mat, add_loft, hex_ring, add_limb_tube,
    add_box_flat, add_icosa_flat, add_diamond_gem, add_hex_pillar,
    add_ribbon, add_halo_ring, add_bat_wings, finalize_monster,
)


def _sculpt_wolf(key, col_body, col_mane, col_trim, col_glow, horns=False, halo=False, bolts=False, target_h=0.88):
    clear_scene()
    mats = [
        make_mat("body", col_body, roughness=0.58, metallic=0.18),
        make_mat("mane", col_mane, roughness=0.45, metallic=0.30),
        make_mat("trim", col_trim, roughness=0.32, metallic=0.72),
        make_mat("glow", col_glow, roughness=0.10, emission_hex=col_glow, emission_strength=3.2),
        make_mat("dark", 0x121620, roughness=0.55, metallic=0.30),
    ]
    # Compact athletic predator torso (fits cleanly in 1x1 tile!)
    add_loft("torso", [
        hex_ring((0,  0.34, 0.44), 0.12, 0.13, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0,  0.12, 0.46), 0.16, 0.17, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.14, 0.50), 0.21, 0.22, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.32, 0.52), 0.16, 0.17, 6, rot=(math.pi * 0.5, 0, 0)),
    ], mats, mat_per_ring=[0, 0, 1])
    # Jagged dorsal mane spikes
    for k, (my, mz, mh) in enumerate([(-0.22, 0.68, 0.12), (-0.08, 0.66, 0.14), (0.06, 0.62, 0.11), (0.20, 0.58, 0.09)]):
        add_diamond_gem(f"mane_{k}", (0, my, mz), (1, 0, 0), (0, -1, 0), (0, 0.35, 1), 0.05, 0.04, mh, mats, 3 if (bolts and k % 2 == 0) else 1)
    # Wolf neck, angular head & snout
    add_loft("head", [
        hex_ring((0, -0.30, 0.56), 0.14, 0.14, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.44, 0.64), 0.15, 0.14, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.60, 0.60), 0.075, 0.065, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.66, 0.58), 0.035, 0.035, 6, rot=(math.pi * 0.5, 0, 0)),
    ], mats, mat_per_ring=[1, 0, 0])
    for sx in (-1, 1):
        add_diamond_gem(f"eye_{sx}", (sx * 0.085, -0.52, 0.67), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.028, 0.022, 0.018, mats, 3)
        add_diamond_gem(f"ear_{sx}", (sx * 0.095, -0.40, 0.78), (1, 0, 0), (0, -1, 0), (sx * 0.25, 0.15, 1), 0.032, 0.028, 0.095, mats, 1)
        if horns:
            add_limb_tube(f"horn_{sx}", [(sx * 0.08, -0.40, 0.74), (sx * 0.18, -0.28, 0.86), (sx * 0.14, -0.16, 0.94)], [0.030, 0.020, 0.006], mats, 5, [2, 2])
    if halo:
        add_halo_ring("chrono_collar", (0, -0.28, 0.58), 0.24, 0.016, 10, rot=(math.pi * 0.5, 0, 0), mats=mats, mi=2)
    # 4 predatory legs
    for tag, x, y0, y1 in [("FL", 0.15, -0.24, -0.28), ("FR", -0.15, -0.24, -0.20), ("BL", 0.15, 0.26, 0.30), ("BR", -0.15, 0.26, 0.22)]:
        add_limb_tube(f"leg_{tag}", [(x, y0, 0.42), (x * 1.05, (y0 + y1) * 0.5, 0.22), (x, y1, 0.04)], [0.068, 0.048, 0.042], mats, 6, [0, 4])
        add_box_flat(f"paw_{tag}", (0.08, 0.12, 0.05), (x, y1 - 0.03, 0.025), mats=mats, mi=2)
    # Sweeping faceted tail
    add_limb_tube("tail", [(0, 0.34, 0.46), (0, 0.48, 0.54), (0, 0.56, 0.68)], [0.065, 0.055, 0.012], mats, 6, [1, 3 if bolts else 1])
    finalize_monster(key, target_h=target_h)


def sculpt_spider():
    clear_scene()
    mats = [
        make_mat("chitin", 0x1E132B, roughness=0.38, metallic=0.45),
        make_mat("violet", 0x6B21A8, roughness=0.45, metallic=0.25),
        make_mat("fang",   0xCBD5E1, roughness=0.28, metallic=0.80),
        make_mat("venom",  0xE879F9, roughness=0.10, emission_hex=0xD946EF, emission_strength=3.2),
    ]
    # Bulbous faceted venomous abdomen (+Y) & armored cephalothorax (-Y)
    add_icosa_flat("abdomen", (0, 0.22, 0.42), 0.28, subdiv=1, scale=(1.05, 1.25, 0.95), mats=mats, mi=1)
    add_diamond_gem("abd_rune", (0, 0.24, 0.66), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.10, 0.14, 0.04, mats, 3)
    add_icosa_flat("thorax", (0, -0.18, 0.34), 0.18, subdiv=1, scale=(1.05, 1.10, 0.85), mats=mats, mi=0)
    # 6 blazing magenta spider eyes + curved fangs
    for ex, ez, er in [(-0.07, 0.38, 0.032), (0.07, 0.38, 0.032), (-0.12, 0.34, 0.022), (0.12, 0.34, 0.022), (-0.03, 0.42, 0.020), (0.03, 0.42, 0.020)]:
        add_diamond_gem(f"eye_{ex}_{ez}", (ex, -0.35, ez), (1, 0, 0), (0, -1, 0), (0, 0, 1), er, 0.018, er, mats, 3)
    for sx in (-1, 1):
        add_limb_tube(f"fang_{sx}", [(sx * 0.07, -0.32, 0.28), (sx * 0.09, -0.44, 0.22), (sx * 0.04, -0.46, 0.14)], [0.028, 0.020, 0.006], mats, 5, [2, 3])
    # 8 articulated jagged spider legs (compact footprint!)
    for sx in (-1, 1):
        for idx, (y0, y_mid, y_tip, x_mid, x_tip) in enumerate([
            (-0.18, -0.34, -0.44, 0.36, 0.44),
            (-0.10, -0.14, -0.18, 0.44, 0.52),
            (-0.02,  0.08,  0.14, 0.44, 0.52),
            ( 0.06,  0.28,  0.42, 0.36, 0.44),
        ]):
            add_limb_tube(f"sleg_{sx}_{idx}", [(sx * 0.14, y0, 0.32), (sx * x_mid, y_mid, 0.54), (sx * x_tip, y_tip, 0.02)], [0.032, 0.026, 0.010], mats, 5, [0, 1])
    finalize_monster("spider", target_h=0.82)


def sculpt_void_crawler():
    clear_scene()
    mats = [
        make_mat("abyss_ch", 0x1A237E, roughness=0.36, metallic=0.55),
        make_mat("void_dk",  0x0F1336, roughness=0.45, metallic=0.40),
        make_mat("shell_hi", 0x5C6BC0, roughness=0.35, metallic=0.65),
        make_mat("void_glw", 0x38BDF8, roughness=0.10, emission_hex=0x00E5FF, emission_strength=3.2),
    ]
    # Armored arched chitinous carapace segments
    for k, (cy, cz, rx, rz) in enumerate([(-0.24, 0.26, 0.20, 0.16), (0.0, 0.34, 0.24, 0.20), (0.24, 0.28, 0.20, 0.16)]):
        add_box_flat(f"seg_{k}", (rx * 2, 0.26, rz * 1.4), (0, cy, cz), rot=(0.15 * (1 - k), 0, 0), mats=mats, mi=0 if k % 2 == 0 else 1, bevel=0.04)
        add_diamond_gem(f"spine_{k}", (0, cy, cz + rz * 0.95), (1, 0, 0), (0, -1, 0), (0, 0.2, 1), 0.045, 0.045, 0.12, mats, 3)
    # Mandibles & 6 armored legs
    for sx in (-1, 1):
        add_limb_tube(f"mand_{sx}", [(sx * 0.10, -0.34, 0.22), (sx * 0.18, -0.48, 0.20), (sx * 0.08, -0.56, 0.18)], [0.036, 0.026, 0.008], mats, 5, [2, 3])
        add_diamond_gem(f"ceye_{sx}", (sx * 0.09, -0.37, 0.28), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.020, 0.024, mats, 3)
        for li, ly in enumerate((-0.20, 0.02, 0.22)):
            add_limb_tube(f"cleg_{sx}_{li}", [(sx * 0.18, ly, 0.24), (sx * 0.36, ly, 0.32), (sx * 0.42, ly, 0.02)], [0.034, 0.026, 0.014], mats, 5, [1, 2])
    finalize_monster("void_crawler", target_h=0.78)


def sculpt_war_bear():
    clear_scene()
    mats = [
        make_mat("snow_fur",  0xCFD8DC, roughness=0.78, metallic=0.05),
        make_mat("ice_plate", 0x546E7A, roughness=0.34, metallic=0.78),
        make_mat("frost_hi",  0xECEFF1, roughness=0.60, metallic=0.15),
        make_mat("ice_glow",  0x38BDF8, roughness=0.10, emission_hex=0x06B6D4, emission_strength=3.0),
        make_mat("claw_dk",   0x1C252E, roughness=0.42, metallic=0.60),
    ]
    # Hulking bipedal/rearing glacial war bear!
    for sx in (-1, 1):
        add_loft(f"bleg_{sx}", [hex_ring((sx * 0.22, 0.02, 0.0), 0.14, 0.17, 6), hex_ring((sx * 0.22, 0.0, 0.24), 0.13, 0.14, 6), hex_ring((sx * 0.18, 0.0, 0.44), 0.14, 0.14, 6)], mats, [4, 0])
    add_loft("btorso", [
        hex_ring((0, 0.0, 0.40), 0.28, 0.24, 8),
        hex_ring((0, -0.02, 0.68), 0.38, 0.30, 8, front_peak=1.12),
        hex_ring((0, -0.04, 0.94), 0.36, 0.28, 8),
        hex_ring((0, -0.02, 1.08), 0.22, 0.20, 8),
    ], mats, [0, 0, 2])
    # Armored glacial shoulder plates & chest harness
    for sx in (-1, 1):
        add_box_flat(f"bpauld_{sx}", (0.24, 0.26, 0.22), (sx * 0.38, -0.02, 0.94), rot=(0, sx * -0.25, 0), mats=mats, mi=1, bevel=0.03)
        add_diamond_gem(f"bice_{sx}", (sx * 0.44, -0.02, 1.08), (1, 0, 0), (0, -1, 0), (sx * 0.3, 0, 1), 0.045, 0.040, 0.11, mats, 3)
    # Massive bear arms & clawed paws
    for sx in (-1, 1):
        add_limb_tube(f"barm_{sx}", [(sx * 0.36, -0.02, 0.88), (sx * 0.46, -0.14, 0.66), (sx * 0.42, -0.28, 0.48)], [0.13, 0.12, 0.11], mats, 6, [0, 1])
        add_box_flat(f"bpaw_{sx}", (0.16, 0.18, 0.14), (sx * 0.42, -0.32, 0.44), mats=mats, mi=4, bevel=0.02)
    # Fierce Bear Head with Steel Brow-Plate & Glowing Ice Eyes
    add_loft("bhead", [
        hex_ring((0, -0.10, 1.04), 0.18, 0.18, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.26, 1.06), 0.20, 0.18, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.42, 1.00), 0.11, 0.10, 6, rot=(math.pi * 0.5, 0, 0)),
    ], mats, [0, 2])
    add_box_flat("bhelm", (0.30, 0.16, 0.10), (0, -0.26, 1.18), rot=(0.15, 0, 0), mats=mats, mi=1, bevel=0.02)
    for sx in (-1, 1):
        add_diamond_gem(f"beye_{sx}", (sx * 0.095, -0.36, 1.09), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.020, 0.022, mats, 3)
        add_icosa_flat(f"bear_ear_{sx}", (sx * 0.14, -0.18, 1.22), 0.065, subdiv=1, mats=mats, mi=0)
    finalize_monster("war_bear", target_h=1.08)


def sculpt_magma_lizard():
    clear_scene()
    mats = [
        make_mat("obs_scale", 0x261A1A, roughness=0.52, metallic=0.25),
        make_mat("magma_red", 0xBF360C, roughness=0.45, metallic=0.18),
        make_mat("ash_ridge", 0x4E342E, roughness=0.65, metallic=0.12),
        make_mat("lava_glow", 0xFF6D00, roughness=0.10, emission_hex=0xFF3D00, emission_strength=3.4),
    ]
    # Compact arched Salamander (high dorsal crest + curled tail so it fits 1x1 cleanly!)
    add_loft("lbody", [
        hex_ring((0,  0.26, 0.26), 0.15, 0.14, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0,  0.02, 0.34), 0.22, 0.19, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.22, 0.38), 0.20, 0.18, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.40, 0.44), 0.15, 0.13, 6, rot=(math.pi * 0.5, 0, 0)),
        hex_ring((0, -0.52, 0.40), 0.08, 0.07, 6, rot=(math.pi * 0.5, 0, 0)),
    ], mats, [1, 0, 1, 0])
    # Blazing Magma Dorsal Crest Fins along spine!
    for k, (cy, cz, ch) in enumerate([(-0.34, 0.56, 0.13), (-0.18, 0.56, 0.16), (0.0, 0.52, 0.15), (0.18, 0.44, 0.12)]):
        add_diamond_gem(f"crest_{k}", (0, cy, cz), (1, 0, 0), (0, -1, 0), (0, 0.25, 1), 0.036, 0.055, ch, mats, 3)
    # Curled Fiery Tail sweeping up behind (+Y)
    add_limb_tube("ltail", [(0, 0.26, 0.26), (0.12, 0.42, 0.34), (0.18, 0.46, 0.52), (0.08, 0.38, 0.64)], [0.11, 0.08, 0.05, 0.015], mats, 6, [0, 1, 3])
    # 4 splayed lizard legs + glowing eyes
    for sx in (-1, 1):
        add_diamond_gem(f"leye_{sx}", (sx * 0.10, -0.46, 0.48), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.030, 0.022, 0.022, mats, 3)
        for ly in (-0.20, 0.18):
            add_limb_tube(f"lleg_{sx}_{ly}", [(sx * 0.16, ly, 0.26), (sx * 0.32, ly - 0.04, 0.22), (sx * 0.34, ly - 0.06, 0.03)], [0.062, 0.048, 0.040], mats, 5, [0, 2])
    finalize_monster("magma_lizard", target_h=0.82)


def sculpt_lava_worm():
    clear_scene()
    mats = [
        make_mat("basalt_sh", 0x2D2322, roughness=0.68, metallic=0.18),
        make_mat("magma_seg", 0xBF360C, roughness=0.45, metallic=0.15),
        make_mat("fang_bone", 0xFFE0B2, roughness=0.40),
        make_mat("lava_maw",  0xFF6D00, roughness=0.08, emission_hex=0xFF3D00, emission_strength=3.6),
    ]
    # Cracked basalt eruption crater at Z=0
    add_loft("crater", [hex_ring((0, 0, 0.0), 0.44, 0.44, 8), hex_ring((0, 0, 0.16), 0.32, 0.32, 8)], mats, [0])
    # Towering curved segmented Lava Wyrm bursting upward!
    pts = [(0, 0.06, 0.12), (0, 0.12, 0.36), (0, 0.08, 0.62), (0, -0.04, 0.86), (0, -0.22, 1.02)]
    rads = [0.24, 0.22, 0.20, 0.21, 0.24]
    add_limb_tube("worm_body", pts, rads, mats, n=8, mat_per_seg=[0, 1, 0, 1])
    # Armored dorsal ridge plates + glowing lava seams
    for k, (wy, wz) in enumerate([(0.24, 0.38), (0.22, 0.62), (0.12, 0.88)]):
        add_diamond_gem(f"wplate_{k}", (0, wy, wz), (1, 0, 0), (0, -1, 0), (0, 0.5, 1), 0.10, 0.06, 0.12, mats, 0)
    # Circular jagged maw with 6 teeth & blazing molten throat
    add_diamond_gem("maw_throat", (0, -0.28, 1.02), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.14, 0.08, 0.14, mats, 3)
    for k in range(6):
        a = 2 * math.pi * k / 6
        add_diamond_gem(f"tooth_{k}", (math.cos(a) * 0.18, -0.32, 1.02 + math.sin(a) * 0.18), (1, 0, 0), (0, 0, 1), (0, -1, 0), 0.032, 0.032, 0.095, mats, 2)
    finalize_monster("lava_worm", target_h=1.08)


def _sculpt_drake(key, col_body, col_web, col_horn, col_glow, chrono_halo=False):
    clear_scene()
    mats = [
        make_mat("body", col_body, roughness=0.48, metallic=0.25),
        make_mat("web",  col_web,  roughness=0.52, metallic=0.15),
        make_mat("horn", col_horn, roughness=0.30, metallic=0.75),
        make_mat("glow", col_glow, roughness=0.10, emission_hex=col_glow, emission_strength=3.4),
        make_mat("dark", 0x16141C, roughness=0.55, metallic=0.30),
    ]
    # Perched upright dragon/wyvern body
    for sx in (-1, 1):
        add_limb_tube(f"dleg_{sx}", [(sx * 0.16, 0.06, 0.36), (sx * 0.20, 0.12, 0.18), (sx * 0.18, -0.02, 0.03)], [0.08, 0.06, 0.05], mats, 6, [0, 4])
    add_loft("dtorso", [
        hex_ring((0, 0.06, 0.30), 0.18, 0.18, 6),
        hex_ring((0, 0.00, 0.56), 0.24, 0.22, 6, front_peak=1.15),
        hex_ring((0, -0.06, 0.78), 0.16, 0.16, 6),
    ], mats, [0, 0])
    add_diamond_gem("dchest", (0, -0.22, 0.56), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.08, 0.04, 0.11, mats, 3)
    # S-curved Dragon Neck, Horned Snout & Blazing Eyes
    add_limb_tube("dneck", [(0, -0.06, 0.76), (0, -0.14, 0.96), (0, -0.28, 1.04)], [0.11, 0.095, 0.09], mats, 6, [0, 0])
    add_loft("dsnout", [hex_ring((0, -0.26, 1.04), 0.11, 0.10, 6, rot=(math.pi * 0.5, 0, 0)), hex_ring((0, -0.46, 1.00), 0.055, 0.05, 6, rot=(math.pi * 0.5, 0, 0))], mats, [0])
    for sx in (-1, 1):
        add_diamond_gem(f"deye_{sx}", (sx * 0.075, -0.36, 1.08), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.028, 0.022, 0.020, mats, 3)
        add_limb_tube(f"dhorn_{sx}", [(sx * 0.07, -0.22, 1.12), (sx * 0.18, -0.08, 1.24), (sx * 0.22, 0.06, 1.32)], [0.032, 0.020, 0.006], mats, 5, [2, 2])
    # Sweeping Bat Wings & Curled Spiked Tail (+Y)
    add_bat_wings("dwing", origin_y=0.14, origin_z=0.68, span=0.64, height=0.56, mats=mats, mi_bone=2, mi_web=1)
    add_limb_tube("dtail", [(0, 0.18, 0.30), (0.08, 0.42, 0.22), (0.16, 0.56, 0.38)], [0.08, 0.05, 0.014], mats, 6, [0, 2])
    if chrono_halo:
        add_halo_ring("chronos_halo", (0, 0.18, 1.04), 0.30, 0.018, 12, mats=mats, mi=2)
    finalize_monster(key, target_h=1.10)


def sculpt_iron_gargoyle():
    clear_scene()
    mats = [
        make_mat("cast_iron", 0x37474F, roughness=0.38, metallic=0.80),
        make_mat("slate_st",  0x546E7A, roughness=0.62, metallic=0.25),
        make_mat("bronze_tr", 0x90A4AE, roughness=0.32, metallic=0.75),
        make_mat("ember_eye", 0xFF6D00, roughness=0.10, emission_hex=0xFF3D00, emission_strength=3.2),
    ]
    # Stone plinth perched at Z=0
    add_loft("plinth", [hex_ring((0, 0, 0.0), 0.36, 0.34, 6), hex_ring((0, 0, 0.18), 0.30, 0.28, 6)], mats, [1])
    # Crouching hunched gargoyle body
    for sx in (-1, 1):
        add_limb_tube(f"gleg_{sx}", [(sx * 0.16, 0.06, 0.42), (sx * 0.22, -0.06, 0.28), (sx * 0.18, -0.02, 0.18)], [0.075, 0.065, 0.055], mats, 6, [0, 0])
        add_limb_tube(f"garm_{sx}", [(sx * 0.24, -0.04, 0.68), (sx * 0.30, -0.18, 0.44), (sx * 0.22, -0.22, 0.20)], [0.072, 0.064, 0.058], mats, 6, [0, 2])
    add_loft("gtorso", [hex_ring((0, 0.02, 0.36), 0.20, 0.18, 6), hex_ring((0, -0.06, 0.68), 0.28, 0.22, 6, front_peak=1.15), hex_ring((0, -0.08, 0.80), 0.16, 0.16, 6)], mats, [0, 0])
    # Horned demonic stone head + swept forged-iron bat wings
    add_loft("ghead", [hex_ring((0, -0.12, 0.78), 0.14, 0.15, 6), hex_ring((0, -0.14, 0.96), 0.16, 0.16, 6, front_peak=1.2)], mats, [0])
    for sx in (-1, 1):
        add_diamond_gem(f"geye_{sx}", (sx * 0.065, -0.29, 0.90), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.018, 0.022, mats, 3)
        add_limb_tube(f"ghorn_{sx}", [(sx * 0.10, -0.12, 0.96), (sx * 0.24, -0.04, 1.12), (sx * 0.20, 0.06, 1.24)], [0.036, 0.024, 0.008], mats, 5, [2, 2])
    add_bat_wings("gwing", origin_y=0.14, origin_z=0.72, span=0.62, height=0.58, mats=mats, mi_bone=2, mi_web=0)
    finalize_monster("iron_gargoyle", target_h=1.08)


if __name__ == "__main__":
    sculpt_spider()
    sculpt_void_crawler()
    _sculpt_wolf("spectral_wolf",  0x1E3A5F, 0x29B6F6, 0x81D4FA, 0x38BDF8, target_h=0.88)
    _sculpt_wolf("thunder_wolf",   0x164E63, 0x00ACC1, 0xFACC15, 0xFDE047, bolts=True, target_h=0.90)
    _sculpt_wolf("hell_hound",     0x231414, 0x991B1B, 0x451A03, 0xFF5722, horns=True, target_h=0.92)
    _sculpt_wolf("temporal_hound", 0x2A1215, 0xB91C1C, 0xF59E0B, 0xFB7185, halo=True, target_h=0.90)
    sculpt_war_bear()
    sculpt_magma_lizard()
    sculpt_lava_worm()
    _sculpt_drake("volcanic_drake", 0x3E1B14, 0xBF360C, 0xFF8A65, 0xFF5722)
    _sculpt_drake("chronos_drake",  0x2B1118, 0xB91C1C, 0xF59E0B, 0xFACC15, chrono_halo=True)
    sculpt_iron_gargoyle()

