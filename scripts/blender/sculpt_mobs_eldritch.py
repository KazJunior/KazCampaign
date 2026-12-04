"""
Boss-Grade Faceted Low-Poly Monster Sculptor — Batch 3: 14 Eldritch Horrors, Elementals, Crystals & Era Orbs
ember_elemental, ash_specter, abyssal_tentacle, miasma_aberration, madness_eye,
void_blob, living_nightmare, cosmic_parasite,
cristal_luz, cristal_trevas,
orbe_era_abismo, orbe_era_sangue, orbe_era_vazio, orbe_era_caos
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
    add_ribbon, add_halo_ring, finalize_monster,
)


def sculpt_ember_elemental():
    clear_scene()
    mats = [
        make_mat("char",  0x261A18, roughness=0.72),
        make_mat("magma", 0xE65100, roughness=0.35, emission_hex=0xFF5722, emission_strength=2.2),
        make_mat("flame", 0xFF9800, roughness=0.12, emission_hex=0xFF6D00, emission_strength=3.4),
        make_mat("core",  0xFFF176, roughness=0.08, emission_hex=0xFFD600, emission_strength=4.0),
    ]
    # Swirling ember vortex tapering from ground to broad flaming torso!
    add_loft("vortex", [
        hex_ring((0, 0, 0.04), 0.14, 0.14, 6),
        hex_ring((0, 0, 0.28), 0.18, 0.18, 6, rot=(0, 0, 0.4)),
        hex_ring((0, 0, 0.56), 0.30, 0.26, 6, rot=(0, 0, 0.8)),
        hex_ring((0, 0, 0.86), 0.36, 0.28, 6, rot=(0, 0, 1.2)),
        hex_ring((0, 0, 1.06), 0.18, 0.18, 6),
    ], mats, [0, 1, 2, 2])
    # Floating charred basalt shoulder rocks & blazing flame crown
    for sx in (-1, 1):
        add_icosa_flat(f"esh_{sx}", (sx * 0.42, 0, 0.88), 0.15, 1, mats=mats, mi=0)
        add_limb_tube(f"earm_{sx}", [(sx * 0.40, 0, 0.82), (sx * 0.48, -0.14, 0.62), (sx * 0.42, -0.26, 0.48)], [0.09, 0.08, 0.11], mats, 6, [1, 2])
    add_diamond_gem("ehead", (0, -0.04, 1.14), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.15, 0.14, 0.20, mats, 2)
    for sx in (-1, 1):
        add_diamond_gem(f"eeye_{sx}", (sx * 0.06, -0.16, 1.14), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.02, 0.024, mats, 3)
    add_halo_ring("efire_ring", (0, 0, 0.26), 0.34, 0.018, 8, rot=(0.12, -0.10, 0), mats=mats, mi=3, gap_every=4)
    finalize_monster("ember_elemental", target_h=1.08)


def sculpt_ash_specter():
    clear_scene()
    mats = [
        make_mat("ash_dk",  0x37474F, roughness=0.78),
        make_mat("ash_mid", 0x78909C, roughness=0.68),
        make_mat("wisp",    0xCFD8DC, roughness=0.45),
        make_mat("ember",   0xFF7043, roughness=0.10, emission_hex=0xFF5722, emission_strength=3.4),
    ]
    # Hovering tattered ghostly shroud
    add_loft("shroud", [
        hex_ring((0, 0.08, 0.08), 0.24, 0.22, 8, wave_amp=0.18, wave_freq=4),
        hex_ring((0, 0.04, 0.36), 0.22, 0.20, 8),
        hex_ring((0, 0.00, 0.72), 0.28, 0.22, 8),
        hex_ring((0, -0.04, 0.96), 0.20, 0.18, 8),
    ], mats, [0, 1, 0])
    # Shadowed spectral cowl & blazing ember eyes + outstretched claw hands
    add_loft("cowl", [hex_ring((0, -0.02, 0.94), 0.22, 0.22, 8), hex_ring((0, 0.04, 1.18), 0.18, 0.20, 8), hex_ring((0, 0.18, 1.26), 0.06, 0.06, 8)], mats, [0, 1])
    for sx in (-1, 1):
        add_diamond_gem(f"aeye_{sx}", (sx * 0.06, -0.18, 1.06), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.036, 0.02, 0.024, mats, 3)
        add_limb_tube(f"aarm_{sx}", [(sx * 0.24, 0, 0.84), (sx * 0.36, -0.18, 0.76), (sx * 0.32, -0.36, 0.74)], [0.075, 0.055, 0.035], mats, 6, [1, 2])
    finalize_monster("ash_specter", target_h=1.08)


def sculpt_abyssal_tentacle():
    clear_scene()
    mats = [
        make_mat("abyss",  0x311B92, roughness=0.45, metallic=0.20),
        make_mat("purple", 0x6A1B9A, roughness=0.42, metallic=0.18),
        make_mat("sucker", 0xCE93D8, roughness=0.35),
        make_mat("glow",   0xE040FB, roughness=0.10, emission_hex=0xD500F9, emission_strength=3.2),
    ]
    # Abyssal portal ring at Z=0
    add_halo_ring("t_portal", (0, 0, 0.03), 0.38, 0.022, 10, rot=(0, 0, 0), mats=mats, mi=3)
    # Towering S-curved writhing giant kraken tentacle!
    pts = [(0, 0, 0.04), (0.06, 0.06, 0.28), (-0.08, -0.06, 0.56), (0.10, -0.14, 0.84), (-0.04, -0.24, 1.10), (-0.16, -0.16, 1.24)]
    rads = [0.22, 0.18, 0.14, 0.10, 0.06, 0.015]
    add_limb_tube("tentacle", pts, rads, mats, n=8, mat_per_seg=[0, 1, 0, 1, 0])
    # Glowing sucker nodes along the front curve
    for i, (px, py, pz) in enumerate([(0.04, -0.14, 0.28), (-0.06, -0.20, 0.54), (0.08, -0.24, 0.80)]):
        add_diamond_gem(f"suck_{i}", (px, py, pz), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.055, 0.035, 0.055, mats, 3 if i == 1 else 2)
    finalize_monster("abyssal_tentacle", target_h=1.12)


def sculpt_miasma_aberration():
    clear_scene()
    mats = [
        make_mat("sludge", 0x1B5E20, roughness=0.42, metallic=0.12),
        make_mat("blight", 0x2E7D32, roughness=0.38, metallic=0.15),
        make_mat("pustul", 0xAEEA00, roughness=0.12, emission_hex=0x76FF03, emission_strength=3.2),
        make_mat("bone",   0xC5E1A5, roughness=0.50),
    ]
    # Hulking asymmetrical toxic sludge horror with glowing pustules & uneven arms
    add_loft("mbase", [hex_ring((0, 0, 0.0), 0.38, 0.36, 8, wave_amp=0.12, wave_freq=4), hex_ring((0, 0, 0.36), 0.34, 0.32, 8), hex_ring((0, -0.04, 0.72), 0.38, 0.32, 8), hex_ring((0, -0.04, 0.98), 0.24, 0.22, 8)], mats, [0, 1, 0])
    # 4 glowing toxic eyes & pulsing acid pustules
    for i, (px, py, pz, r) in enumerate([(-0.18, -0.28, 0.74, 0.08), (0.20, -0.24, 0.60, 0.09), (0.0, -0.32, 0.84, 0.07), (0.14, 0.16, 0.88, 0.10)]):
        add_icosa_flat(f"pust_{i}", (px, py, pz), r, 1, mats=mats, mi=2)
    # Oversized mutated left claw arm & stubby right tendril
    add_limb_tube("marm_L", [(0.34, 0, 0.72), (0.48, -0.14, 0.50), (0.42, -0.32, 0.32)], [0.12, 0.14, 0.16], mats, 6, [1, 0])
    add_limb_tube("marm_R", [(-0.32, 0, 0.72), (-0.42, -0.18, 0.58)], [0.09, 0.06], mats, 6, [0])
    finalize_monster("miasma_aberration", target_h=1.02)


def sculpt_madness_eye():
    clear_scene()
    mats = [
        make_mat("flesh",  0x880E4F, roughness=0.45, metallic=0.15),
        make_mat("sclera", 0xFCE4EC, roughness=0.30),
        make_mat("iris",   0xFF1744, roughness=0.08, emission_hex=0xF50057, emission_strength=3.6),
        make_mat("pupil",  0x0B0610, roughness=0.10),
        make_mat("gold",   0xF59E0B, roughness=0.25, metallic=0.88),
    ]
    # Floating Beholder / Eldritch Madness Eye with 6 writhing eyestalks & golden crown ring!
    add_halo_ring("m_ring", (0, 0, 0.68), 0.44, 0.018, 12, rot=(math.pi * 0.5, 0, 0), mats=mats, mi=4)
    add_icosa_flat("eyeball", (0, 0, 0.68), 0.32, subdiv=2, mats=mats, mi=0)
    add_icosa_flat("sclera",  (0, -0.16, 0.68), 0.22, subdiv=2, scale=(1.0, 0.6, 1.0), mats=mats, mi=1)
    add_diamond_gem("iris",  (0, -0.29, 0.68), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.12, 0.03, 0.12, mats, 2)
    add_diamond_gem("pupil", (0, -0.315, 0.68), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.035, 0.02, 0.095, mats, 3)
    # 6 Writhing Eyestalks & Lower Tentacles
    for k in range(6):
        a = 2 * math.pi * k / 6
        bx, bz = math.cos(a) * 0.26, 0.68 + math.sin(a) * 0.26
        tx, tz = math.cos(a) * 0.48, 0.68 + math.sin(a) * 0.48
        add_limb_tube(f"stalk_{k}", [(bx, 0.04, bz), (tx, -0.06, tz)], [0.048, 0.024], mats, 5, [0])
        add_diamond_gem(f"seye_{k}", (tx, -0.08, tz), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.038, 0.032, 0.038, mats, 2)
    # Ground anchor shadow ring
    add_halo_ring("m_base", (0, 0, 0.04), 0.26, 0.014, 8, rot=(0, 0, 0), mats=mats, mi=2)
    finalize_monster("madness_eye", target_h=1.08)


def sculpt_void_blob():
    clear_scene()
    mats = [
        make_mat("gel_dk", 0x311B92, roughness=0.22, metallic=0.20),
        make_mat("gel_hi", 0x673AB7, roughness=0.18, metallic=0.25),
        make_mat("core",   0xE040FB, roughness=0.08, emission_hex=0xD500F9, emission_strength=3.4),
    ]
    add_loft("blob", [
        hex_ring((0, 0, 0.0),  0.44, 0.42, 10, wave_amp=0.14, wave_freq=5),
        hex_ring((0, 0, 0.26), 0.40, 0.38, 10, wave_amp=0.10, wave_freq=5),
        hex_ring((0, 0, 0.56), 0.30, 0.28, 10),
        hex_ring((0, 0, 0.78), 0.14, 0.14, 10),
    ], mats, [0, 1, 1])
    # Floating crystal shards & glowing eyes suspended inside the void ooze!
    for sx in (-1, 1):
        add_diamond_gem(f"beye_{sx}", (sx * 0.12, -0.34, 0.44), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.048, 0.028, 0.048, mats, 2)
    for k, (px, py, pz) in enumerate([(-0.28, 0.14, 0.56), (0.30, 0.10, 0.64), (0.0, 0.18, 0.84)]):
        add_diamond_gem(f"bsh_{k}", (px, py, pz), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.055, 0.055, 0.10, mats, 2)
    finalize_monster("void_blob", target_h=0.86)


def sculpt_living_nightmare():
    clear_scene()
    mats = [
        make_mat("void",   0x120618, roughness=0.62, metallic=0.22),
        make_mat("plum",   0x880E4F, roughness=0.45, metallic=0.25),
        make_mat("claw",   0xF48FB1, roughness=0.28, metallic=0.70),
        make_mat("terror", 0xFF1744, roughness=0.08, emission_hex=0xFF1744, emission_strength=3.6),
    ]
    # Towering shadow nightmare with curved scythe-like arms, horned crown & 3 crimson eyes!
    add_loft("nbody", [
        hex_ring((0, 0.06, 0.04), 0.18, 0.18, 8),
        hex_ring((0, 0.02, 0.42), 0.24, 0.20, 8),
        hex_ring((0, -0.02, 0.84), 0.34, 0.24, 8),
        hex_ring((0, -0.04, 1.08), 0.18, 0.18, 8),
    ], mats, [0, 1, 0])
    add_diamond_gem("nhead", (0, -0.06, 1.18), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.16, 0.16, 0.20, mats, 0)
    for ex, ez in ((-0.07, 1.18), (0.07, 1.18), (0.0, 1.26)):
        add_diamond_gem(f"neye_{ex}_{ez}", (ex, -0.21, ez), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.02, 0.024, mats, 3)
    for sx in (-1, 1):
        add_limb_tube(f"nhorn_{sx}", [(sx * 0.12, -0.04, 1.28), (sx * 0.28, 0.02, 1.44), (sx * 0.20, 0.08, 1.56)], [0.036, 0.024, 0.008], mats, 5, [1, 3])
        add_limb_tube(f"narm_{sx}", [(sx * 0.30, 0, 0.88), (sx * 0.48, -0.12, 0.68), (sx * 0.42, -0.34, 0.42)], [0.08, 0.06, 0.02], mats, 5, [0, 3])
    finalize_monster("living_nightmare", target_h=1.12)


def sculpt_cosmic_parasite():
    clear_scene()
    mats = [
        make_mat("cos_dk", 0x0D1B2A, roughness=0.35, metallic=0.65),
        make_mat("cos_tl", 0x00B4D8, roughness=0.28, metallic=0.55),
        make_mat("star",   0x90E0EF, roughness=0.08, emission_hex=0x00E5FF, emission_strength=3.4),
        make_mat("mag",    0xE040FB, roughness=0.10, emission_hex=0xD500F9, emission_strength=3.0),
    ]
    # Floating geometric alien starfish/jellyfish parasite with glowing core & hanging tentacles!
    add_halo_ring("cp_ring", (0, 0, 0.72), 0.36, 0.018, 8, rot=(0.25, 0, 0), mats=mats, mi=2)
    add_diamond_gem("cp_cap", (0, 0, 0.84), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.30, 0.30, 0.22, mats, 0)
    add_diamond_gem("cp_core", (0, -0.16, 0.76), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.11, 0.11, 0.14, mats, 3)
    for k in range(5):
        a = 2 * math.pi * k / 5
        bx, by = math.cos(a) * 0.18, math.sin(a) * 0.18
        add_limb_tube(f"cpt_{k}", [(bx, by, 0.70), (bx * 1.4, by * 1.4, 0.40), (bx * 1.1, by * 1.1, 0.08)], [0.042, 0.028, 0.008], mats, 5, [1, 2])
    finalize_monster("cosmic_parasite", target_h=1.05)


def _sculpt_crystal(key, c_base, c_body, c_glow):
    clear_scene()
    mats = [
        make_mat("ped",  c_base, roughness=0.55, metallic=0.35),
        make_mat("body", c_body, roughness=0.22, metallic=0.45),
        make_mat("glow", c_glow, roughness=0.08, emission_hex=c_glow, emission_strength=3.6),
    ]
    # Cracked stone base + Towering Faceted Central Crystal + 4 flanking shards + orbiting ring!
    add_loft("cbase", [hex_ring((0, 0, 0.0), 0.36, 0.36, 6), hex_ring((0, 0, 0.14), 0.28, 0.28, 6)], mats, [0])
    add_diamond_gem("c_main", (0, 0, 0.64), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.22, 0.22, 0.48, mats, 2)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.4
        add_diamond_gem(f"c_sh_{k}", (math.cos(a) * 0.24, math.sin(a) * 0.24, 0.34), (1, 0, 0), (0, -1, 0), (math.cos(a) * 0.3, math.sin(a) * 0.3, 1), 0.09, 0.09, 0.26, mats, 1)
    add_halo_ring("c_ring", (0, 0, 0.64), 0.38, 0.018, 8, rot=(0.45, 0.30, 0), mats=mats, mi=2)
    finalize_monster(key, target_h=1.08)


def _sculpt_era_orb(key, c_ring, c_core, c_spark):
    clear_scene()
    mats = [
        make_mat("dark",  0x18141E, roughness=0.35, metallic=0.75),
        make_mat("ring",  c_ring,   roughness=0.25, metallic=0.82),
        make_mat("core",  c_core,   roughness=0.10, emission_hex=c_core,  emission_strength=3.4),
        make_mat("spark", c_spark,  roughness=0.08, emission_hex=c_spark, emission_strength=4.0),
    ]
    # Floating Gyroscopic Era Orb with 2 crossed faceted rings & blazing heart!
    add_halo_ring("orb_base", (0, 0, 0.04), 0.28, 0.014, 8, rot=(0, 0, 0), mats=mats, mi=2)
    add_icosa_flat("orb_core", (0, 0, 0.64), 0.24, subdiv=1, mats=mats, mi=2)
    add_halo_ring("orb_r1", (0, 0, 0.64), 0.38, 0.020, 12, rot=(0.55, 0.25, 0), mats=mats, mi=1)
    add_halo_ring("orb_r2", (0, 0, 0.64), 0.34, 0.018, 12, rot=(-0.60, 0.45, 0.6), mats=mats, mi=0)
    for k in range(4):
        a = 2 * math.pi * k / 4
        add_diamond_gem(f"ospk_{k}", (math.cos(a) * 0.42, math.sin(a) * 0.14, 0.64 + math.sin(a) * 0.28), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.045, 0.045, 0.08, mats, 3)
    finalize_monster(key, target_h=1.02)


if __name__ == "__main__":
    sculpt_ember_elemental()
    sculpt_ash_specter()
    sculpt_abyssal_tentacle()
    sculpt_miasma_aberration()
    sculpt_madness_eye()
    sculpt_void_blob()
    sculpt_living_nightmare()
    sculpt_cosmic_parasite()
    _sculpt_crystal("cristal_luz",    0x453214, 0xF59E0B, 0xFEF08A)
    _sculpt_crystal("cristal_trevas", 0x1A0F2E, 0x6B21A8, 0xC084FC)
    _sculpt_era_orb("orbe_era_abismo", 0xD97706, 0xF97316, 0xFDE047)
    _sculpt_era_orb("orbe_era_sangue", 0x991B1B, 0xDC2626, 0xFB7185)
    _sculpt_era_orb("orbe_era_vazio",  0x581C87, 0xA855F7, 0xE879F9)
    _sculpt_era_orb("orbe_era_caos",   0xB91C1C, 0xEF4444, 0xFACC15)

