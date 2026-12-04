"""
Boss-Grade Faceted Low-Poly Monster Sculptor — Batch 2: 12 Golems, Automatons, Constructs & Special Props
steam_golem, rune_construct, megalith_guardian, obsidian_colossus, clockwork_guardian,
gear_automaton, glitch_static_golem, mimic, rune_blade,
training_dummy, training_dummy_armored, training_dummy_mystic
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
    add_halo_ring, add_weapon_sword, finalize_monster,
)


def _sculpt_colossus(key, c_dark, c_mid, c_hi, c_glow, c_spark, style="steam"):
    """Boss-grade Golem/Colossus/Automaton matching Golem de Basalto's imposing faceted silhouette!"""
    clear_scene()
    mats = [
        make_mat("m0", c_dark,  roughness=0.60, metallic=0.35),
        make_mat("m1", c_mid,   roughness=0.45, metallic=0.45),
        make_mat("m2", c_hi,    roughness=0.32, metallic=0.72),
        make_mat("m3", c_glow,  roughness=0.10, emission_hex=c_glow,  emission_strength=3.4),
        make_mat("m4", c_spark, roughness=0.08, emission_hex=c_spark, emission_strength=4.0),
        make_mat("m5", 0x121620, roughness=0.48, metallic=0.45),
    ]
    # Pillar legs
    for sx, ly in ((-1, -0.04), (1, 0.04)):
        fx = sx * 0.24
        add_loft(f"foot_{sx}", [hex_ring((fx, ly - 0.02, 0.0), 0.16, 0.19, 6), hex_ring((fx, ly, 0.14), 0.12, 0.13, 6)], mats, [0])
        add_loft(f"leg_{sx}", [hex_ring((fx, ly, 0.14), 0.12, 0.12, 6), hex_ring((fx, ly - 0.02, 0.36), 0.145, 0.15, 6), hex_ring((fx * 0.88, 0, 0.56), 0.14, 0.14, 6)], mats, [1, 0])
        add_diamond_gem(f"knee_{sx}", (fx, ly - 0.15, 0.36), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.085, 0.05, 0.10, mats, 2)
    # Waist + Hulking Torso
    add_loft("waist", [hex_ring((0, 0, 0.52), 0.22, 0.17, 6), hex_ring((0, 0, 0.68), 0.20, 0.16, 6)], mats, [5])
    add_loft("waist_glow", [hex_ring((0, 0, 0.65), 0.205, 0.165, 6), hex_ring((0, 0, 0.70), 0.215, 0.175, 6)], mats, [3])
    add_loft("chest", [
        hex_ring((0, 0, 0.69), 0.26, 0.20, 8),
        hex_ring((0, -0.02, 0.90), 0.40, 0.28, 8, front_peak=1.12),
        hex_ring((0, -0.02, 1.10), 0.45, 0.30, 8),
        hex_ring((0, 0.02, 1.22), 0.32, 0.23, 8),
    ], mats, [0, 1, 0])
    # Chest Core
    add_box_flat("core_box", (0.26, 0.10, 0.24), (0, -0.255, 0.94), mats=mats, mi=5, bevel=0.02)
    add_diamond_gem("core_gem", (0, -0.305, 0.94), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.11, 0.06, 0.13, mats, 3)
    add_diamond_gem("core_spk", (0, -0.335, 0.94), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.055, 0.032, 0.068, mats, 4)
    # Head
    add_loft("head", [hex_ring((0, -0.08, 1.08), 0.14, 0.15, 6), hex_ring((0, -0.09, 1.22), 0.18, 0.19, 6, front_peak=1.20), hex_ring((0, -0.07, 1.36), 0.12, 0.13, 6)], mats, [1, 2])
    add_box_flat("visor_slot", (0.24, 0.06, 0.06), (0, -0.24, 1.22), mats=mats, mi=5)
    for sx in (-1, 1):
        add_diamond_gem(f"eye_{sx}", (sx * 0.07, -0.275, 1.22), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.045, 0.024, 0.026, mats, 4)
    # Shoulders & Arms
    for sx in (-1, 1):
        add_box_flat(f"pauld_{sx}", (0.28, 0.28, 0.24), (sx * 0.45, 0, 1.08), rot=(0.06, sx * -0.22, 0), mats=mats, mi=2, bevel=0.03)
        add_loft(f"arm_{sx}", [hex_ring((sx * 0.45, 0, 0.98), 0.12, 0.12, 6), hex_ring((sx * 0.52, -0.10, 0.72), 0.145, 0.145, 6), hex_ring((sx * 0.52, -0.24, 0.46), 0.175, 0.175, 6)], mats, [5, 1])
        add_box_flat(f"fist_{sx}", (0.22, 0.22, 0.20), (sx * 0.52, -0.28, 0.42), mats=mats, mi=2, bevel=0.025)

    # Style-specific unmistakable silhouette features!
    if style == "steam":
        for sx in (-1, 1):
            add_hex_pillar(f"pipe_{sx}", (sx * 0.28, 0.22, 1.08), (sx * 0.18, 0.24, 0.95), 0.44, 0.08, 0.095, mats, 2, 3)
        add_box_flat("boiler", (0.42, 0.24, 0.38), (0, 0.28, 0.92), mats=mats, mi=1, bevel=0.03)
    elif style == "rune":
        add_halo_ring("rune_halo", (0, 0.22, 1.18), 0.44, 0.022, 8, mats=mats, mi=3)
        for sx in (-1, 1):
            add_diamond_gem(f"rcrys_{sx}", (sx * 0.44, 0.18, 1.32), (1, 0, 0), (0, -1, 0), (sx * 0.2, 0, 1), 0.06, 0.05, 0.16, mats, 4)
    elif style == "megalith":
        for sx in (-1, 1):
            add_hex_pillar(f"mega_{sx}", (sx * 0.34, 0.12, 1.06), (sx * 0.30, 0.20, 0.92), 0.52, 0.12, 0.08, mats, 1, 2)
        add_hex_pillar("mega_c", (0, 0.20, 1.10), (0, 0.25, 0.96), 0.58, 0.13, 0.08, mats, 0, 3)
    elif style == "obsidian":
        for sx in (-1, 1):
            add_diamond_gem(f"obs_sh_{sx}", (sx * 0.44, 0.08, 1.32), (1, 0, 0), (0, -1, 0), (sx * 0.35, 0.15, 1), 0.08, 0.06, 0.24, mats, 3)
        add_weapon_sword("obs_blade", (-0.52, -0.28, 0.42), (-0.15, -0.55, 0.82), 0.85, 0.09, mats, 2, 0, 3)
    elif style == "clockwork":
        add_halo_ring("gear_back", (0, 0.26, 1.02), 0.42, 0.026, 10, mats=mats, mi=2)
        add_halo_ring("gear_in",   (0, 0.26, 1.02), 0.24, 0.020, 8,  mats=mats, mi=3)
        for k in range(8):
            a = 2 * math.pi * k / 8
            add_box_flat(f"tooth_{k}", (0.07, 0.05, 0.07), (math.cos(a) * 0.46, 0.26, 1.02 + math.sin(a) * 0.46), rot=(0, a, 0), mats=mats, mi=2)
    elif style == "gear_auto":
        add_halo_ring("auto_gear", (0, 0.24, 0.96), 0.34, 0.024, 8, mats=mats, mi=2)
        add_box_flat("auto_shield", (0.34, 0.12, 0.48), (0.54, -0.32, 0.58), rot=(0, 0, -0.4), mats=mats, mi=2, bevel=0.02)
    elif style == "glitch_static":
        add_halo_ring("g_halo", (0, 0.20, 1.18), 0.42, 0.022, 8, mats=mats, mi=3, gap_every=4)
        for i, (px, py, pz, mi) in enumerate([(-0.56, 0.14, 1.32, 3), (0.58, 0.12, 1.24, 4), (0.48, 0.24, 0.88, 3)]):
            add_box_flat(f"gpix_{i}", (0.11, 0.11, 0.11), (px, py, pz), rot=(0.4 * i, 0.5, 0.3), mats=mats, mi=mi)

    finalize_monster(key, target_h=1.12)


def sculpt_mimic():
    clear_scene()
    mats = [
        make_mat("oak",   0x6D4C41, roughness=0.72, metallic=0.06),
        make_mat("gold",  0xFFA726, roughness=0.25, metallic=0.88),
        make_mat("flesh", 0x880E4F, roughness=0.45, metallic=0.10),
        make_mat("tooth", 0xFFF8E1, roughness=0.40),
        make_mat("eye",   0xFFEA00, roughness=0.08, emission_hex=0xFFD600, emission_strength=3.6),
    ]
    # Lower wooden treasure chest box with gold bands
    add_box_flat("chest_bot", (0.72, 0.54, 0.34), (0, 0, 0.18), mats=mats, mi=0, bevel=0.02)
    for sx in (-0.30, 0.30):
        add_box_flat(f"band_b_{sx}", (0.07, 0.57, 0.36), (sx, 0, 0.18), mats=mats, mi=1)
    # Hinged open upper lid tilted menacingly back (+Y)!
    add_box_flat("chest_lid", (0.72, 0.54, 0.22), (0, 0.14, 0.58), rot=(-0.72, 0, 0), mats=mats, mi=0, bevel=0.025)
    for sx in (-0.30, 0.30):
        add_box_flat(f"band_t_{sx}", (0.07, 0.57, 0.24), (sx, 0.14, 0.58), rot=(-0.72, 0, 0), mats=mats, mi=1)
    # Jagged white fangs along upper & lower jaw + curling fleshy tongue!
    for tx in (-0.24, -0.12, 0.0, 0.12, 0.24):
        add_diamond_gem(f"tb_{tx}", (tx, -0.25, 0.38), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.028, 0.085, mats, 3)
        add_diamond_gem(f"tt_{tx}", (tx, -0.06, 0.64), (1, 0, 0), (0, -1, 0), (0, 0, -1), 0.032, 0.028, 0.085, mats, 3)
    add_limb_tube("tongue", [(0, 0.0, 0.34), (0, -0.28, 0.40), (0.08, -0.46, 0.26), (0.04, -0.52, 0.14)], [0.09, 0.07, 0.05, 0.015], mats, 6, [2, 2, 2])
    # 3 glowing yellow mimic eyes peering out from inside the maw!
    for ex, ez in ((-0.14, 0.48), (0.0, 0.52), (0.14, 0.48)):
        add_diamond_gem(f"meye_{ex}", (ex, -0.14, ez), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.042, 0.032, 0.042, mats, 4)
    finalize_monster("mimic", target_h=0.84)


def sculpt_rune_blade():
    clear_scene()
    mats = [
        make_mat("obs",  0x1A202C, roughness=0.35, metallic=0.80),
        make_mat("silv", 0xCBD5E1, roughness=0.22, metallic=0.92),
        make_mat("gold", 0xF59E0B, roughness=0.24, metallic=0.90),
        make_mat("cyan", 0x00E5FF, roughness=0.08, emission_hex=0x00E5FF, emission_strength=3.6),
    ]
    # Floating Sentient Greatsword hovering above a runic magic ring!
    add_halo_ring("rb_base", (0, 0, 0.04), 0.34, 0.018, 8, rot=(0, 0, 0), mats=mats, mi=3)
    add_halo_ring("rb_ring", (0, 0, 0.58), 0.30, 0.018, 6, rot=(math.pi * 0.5, 0, 0.5), mats=mats, mi=3)
    add_weapon_sword("sentient_sword", (0, 0, 0.28), (0, 0, 1), 0.92, 0.11, mats, mi_hilt=2, mi_blade=1, mi_edge=3)
    add_diamond_gem("rb_eye", (0, -0.05, 0.36), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.05, 0.03, 0.06, mats, 3)
    finalize_monster("rune_blade", target_h=1.10)


def _sculpt_dummy(key, c_main, c_trim, c_glow=None, armored=False, mystic=False):
    clear_scene()
    mats = [
        make_mat("wood",  0x6D4C41, roughness=0.78),
        make_mat("straw", c_main,   roughness=0.72, metallic=0.45 if armored else 0.05),
        make_mat("trim",  c_trim,   roughness=0.35, metallic=0.75),
        make_mat("glow",  c_glow or 0xF59E0B, roughness=0.12, emission_hex=c_glow, emission_strength=3.0 if c_glow else 0.0),
    ]
    # Crossed wooden base & vertical post
    add_box_flat("b1", (0.56, 0.10, 0.06), (0, 0, 0.03), mats=mats, mi=0)
    add_box_flat("b2", (0.10, 0.56, 0.06), (0, 0, 0.03), mats=mats, mi=0)
    add_limb_tube("post", [(0, 0, 0.04), (0, 0, 1.05)], [0.055, 0.050], mats, 6, [0])
    # Crossbar arms
    add_limb_tube("cross", [(-0.44, 0, 0.78), (0.44, 0, 0.78)], [0.042, 0.042], mats, 6, [0])
    # Torso sack / armored breastplate + target bullseye
    add_loft("torso", [hex_ring((0, 0, 0.40), 0.18, 0.16, 8), hex_ring((0, 0, 0.65), 0.22, 0.18, 8), hex_ring((0, 0, 0.86), 0.18, 0.16, 8)], mats, [1, 1])
    add_diamond_gem("target", (0, -0.19, 0.64), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.08, 0.03, 0.08, mats, 3 if mystic else 2)
    # Head sack / helm
    add_icosa_flat("head", (0, 0, 1.02), 0.16, subdiv=1, mats=mats, mi=1)
    if armored:
        for sx in (-1, 1):
            add_box_flat(f"dp_{sx}", (0.16, 0.18, 0.14), (sx * 0.28, 0, 0.82), mats=mats, mi=2, bevel=0.02)
    if mystic:
        add_halo_ring("dhalo", (0, 0.12, 1.04), 0.26, 0.016, 8, mats=mats, mi=3)
    finalize_monster(key, target_h=1.02)


if __name__ == "__main__":
    _sculpt_colossus("steam_golem",         0x37474F, 0x607D8B, 0xD97706, 0xFF9800, 0xFFE066, style="steam")
    _sculpt_colossus("rune_construct",      0x261B47, 0x4527A0, 0x9575CD, 0x7C4DFF, 0xE040FB, style="rune")
    _sculpt_colossus("megalith_guardian",   0x263238, 0x455A64, 0x78909C, 0x26C6DA, 0x80DEEA, style="megalith")
    _sculpt_colossus("obsidian_colossus",   0x121218, 0x21212B, 0x424252, 0xFF3D00, 0xFFAB00, style="obsidian")
    _sculpt_colossus("clockwork_guardian",  0x4A2C12, 0xB45309, 0xF59E0B, 0xFDE047, 0xFFFFFF, style="clockwork")
    _sculpt_colossus("gear_automaton",      0x3E2723, 0xBF360C, 0xEA580C, 0xFF9800, 0xFFF176, style="gear_auto")
    _sculpt_colossus("glitch_static_golem", 0x0F172A, 0x1E293B, 0x38BDF8, 0x00E5FF, 0xEC4899, style="glitch_static")
    sculpt_mimic()
    sculpt_rune_blade()
    _sculpt_dummy("training_dummy",         0xD99B52, 0xB91C1C)
    _sculpt_dummy("training_dummy_armored", 0x94A3B8, 0x475569, armored=True)
    _sculpt_dummy("training_dummy_mystic",  0x4F46E5, 0x818CF8, c_glow=0xA5B4FC, mystic=True)

