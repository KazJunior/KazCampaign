"""
Boss-Grade Faceted Low-Poly Monster Sculptor — Batch 4: 16 Raiders, Cultists & Dark Casters
goblin, orc, kobold_gunner, berserker_warrior, steppe_hunter, cursed_blacksmith,
dark_mage, thorn_witch, pyromancer, storm_shaman, glyph_weaver,
void_cultist, cronos_cultist, time_weaver, fate_scribe, abyssal_siren
"""
import math
import os
import sys
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from monster_sculpt_lib import (
    clear_scene, make_mat, add_loft, hex_ring, add_limb_tube,
    add_box_flat, add_icosa_flat, add_diamond_gem,
    add_ribbon, add_halo_ring, add_bat_wings,
    add_weapon_sword, add_weapon_staff, finalize_monster,
)


def _sculpt_raider(key, c_skin, c_armor, c_trim, c_glow, width=1.0, ears="none", horns=False, weapon="axe", target_h=1.05):
    clear_scene()
    mats = [
        make_mat("armor", c_armor, roughness=0.58, metallic=0.25),
        make_mat("skin",  c_skin,  roughness=0.68, metallic=0.05),
        make_mat("trim",  c_trim,  roughness=0.35, metallic=0.72),
        make_mat("glow",  c_glow,  roughness=0.10, emission_hex=c_glow, emission_strength=3.2),
        make_mat("dark",  0x181A22, roughness=0.62, metallic=0.25),
    ]
    w = width
    for sx, ly in ((-1, -0.04), (1, 0.04)):
        fx = sx * 0.17 * w
        add_loft(f"foot_{sx}", [hex_ring((fx, ly - 0.02, 0.0), 0.09 * w, 0.13, 6), hex_ring((fx, ly, 0.12), 0.08 * w, 0.09, 6)], mats, [4])
        add_loft(f"leg_{sx}", [hex_ring((fx, ly, 0.12), 0.08 * w, 0.08, 6), hex_ring((fx * 0.9, 0, 0.48), 0.10 * w, 0.10, 6)], mats, [0])
    # Torso & belt
    add_loft("torso", [
        hex_ring((0, 0, 0.46), 0.19 * w, 0.15 * w, 8),
        hex_ring((0, -0.02, 0.72), 0.28 * w, 0.20 * w, 8, front_peak=1.12),
        hex_ring((0, -0.02, 0.96), 0.30 * w, 0.21 * w, 8),
        hex_ring((0, 0, 1.06), 0.16 * w, 0.15 * w, 8),
    ], mats, [0, 0, 2])
    add_box_flat("belt_b", (0.12 * w, 0.06, 0.09), (0, -0.18 * w, 0.50), mats=mats, mi=2)
    for sx in (-1, 1):
        add_box_flat(f"pauld_{sx}", (0.18 * w, 0.20, 0.16), (sx * 0.32 * w, 0, 0.94), rot=(0, sx * -0.25, 0), mats=mats, mi=2, bevel=0.02)
    # Head + glowing eyes + ears/horns
    add_loft("head", [hex_ring((0, -0.04, 1.04), 0.13 * w, 0.14, 6), hex_ring((0, -0.06, 1.18), 0.16 * w, 0.16, 6, front_peak=1.22), hex_ring((0, -0.04, 1.30), 0.11 * w, 0.12, 6)], mats, [1, 1])
    for sx in (-1, 1):
        add_diamond_gem(f"eye_{sx}", (sx * 0.065 * w, -0.22, 1.19), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.030, 0.018, 0.022, mats, 3)
        if ears == "goblin":
            add_diamond_gem(f"ear_{sx}", (sx * 0.22 * w, -0.02, 1.20), (0, 1, 0), (0, 0, 1), (sx, 0, 0.35), 0.032, 0.032, 0.16, mats, 1)
        elif ears == "snout":
            add_box_flat("snout", (0.12, 0.14, 0.08), (0, -0.24, 1.13), mats=mats, mi=1)
        if horns:
            add_limb_tube(f"horn_{sx}", [(sx * 0.12 * w, -0.04, 1.26), (sx * 0.26 * w, -0.06, 1.38), (sx * 0.22 * w, -0.08, 1.50)], [0.034, 0.024, 0.006], mats, 5, [2, 2])
    # Arms & Signature Weapon
    r_hand = Vector((-0.36 * w, -0.22, 0.72))
    l_hand = Vector(( 0.36 * w, -0.22, 0.74))
    add_limb_tube("arm_R", [(-0.28 * w, 0, 0.92), (-0.36 * w, -0.10, 0.80), r_hand], [0.08 * w, 0.07 * w, 0.065 * w], mats, 6, [1, 4])
    add_limb_tube("arm_L", [( 0.28 * w, 0, 0.92), ( 0.36 * w, -0.10, 0.80), l_hand], [0.08 * w, 0.07 * w, 0.065 * w], mats, 6, [1, 4])

    if weapon == "dagger":
        add_weapon_sword("dag", r_hand, (-0.35, -0.78, 0.48), 0.44, 0.045, mats, 4, 2, 3)
    elif weapon == "axe":
        add_limb_tube("axe_sh", [r_hand - Vector((0, 0, 0.22)), r_hand + Vector((0, -0.15, 0.56))], [0.026, 0.030], mats, 6, [4])
        add_diamond_gem("axe_bl", r_hand + Vector((0, -0.18, 0.50)), (0, 1, 0), (1, 0, 0), (0, -1, 0), 0.14, 0.03, 0.18, mats, 2)
        add_box_flat("oshield", (0.28, 0.08, 0.36), l_hand + Vector((0.06, -0.06, 0)), rot=(0, 0, -0.35), mats=mats, mi=0, bevel=0.02)
    elif weapon == "dual_axe":
        for tag, hd, sg in (("R", r_hand, -1), ("L", l_hand, 1)):
            add_limb_tube(f"da_{tag}", [hd - Vector((0, 0, 0.16)), hd + Vector((sg * 0.12, -0.22, 0.44))], [0.026, 0.028], mats, 6, [4])
            add_diamond_gem(f"dbl_{tag}", hd + Vector((sg * 0.14, -0.26, 0.40)), (0, 1, 0), (1, 0, 0), (0, -1, 0), 0.12, 0.026, 0.16, mats, 3)
    elif weapon == "gun":
        add_box_flat("gun_b", (0.10, 0.42, 0.12), r_hand + Vector((0.04, -0.18, 0.02)), mats=mats, mi=4, bevel=0.015)
        add_limb_tube("gun_bar", [r_hand + Vector((0.04, -0.38, 0.04)), r_hand + Vector((0.04, -0.64, 0.04))], [0.045, 0.062], mats, 6, [2])
        add_diamond_gem("gun_fl", r_hand + Vector((0.04, -0.66, 0.04)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.045, 0.025, 0.045, mats, 3)
    elif weapon == "bow":
        add_limb_tube("hbow", [l_hand + Vector((0, 0.12, -0.38)), l_hand + Vector((0, -0.04, 0)), l_hand + Vector((0, 0.12, 0.38))], [0.016, 0.028, 0.016], mats, 6, [2, 2])
        add_limb_tube("harr", [l_hand + Vector((0, 0.16, 0)), l_hand + Vector((0, -0.32, 0))], [0.012, 0.012], mats, 4, [3])
    elif weapon == "hammer":
        add_limb_tube("ham_sh", [r_hand - Vector((0, 0, 0.24)), r_hand + Vector((0, -0.12, 0.60))], [0.030, 0.032], mats, 6, [4])
        add_box_flat("ham_hd", (0.20, 0.32, 0.20), r_hand + Vector((0, -0.14, 0.62)), mats=mats, mi=2, bevel=0.025)
        add_diamond_gem("ham_gl", r_hand + Vector((0, -0.31, 0.62)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.07, 0.025, 0.07, mats, 3)

    finalize_monster(key, target_h=target_h)


def _sculpt_caster(key, c_robe, c_trim, c_accent, c_glow, headgear="hood", back="halo", wings=False, target_h=1.08):
    clear_scene()
    mats = [
        make_mat("robe",   c_robe,   roughness=0.60, metallic=0.14),
        make_mat("trim",   c_trim,   roughness=0.45, metallic=0.35),
        make_mat("accent", c_accent, roughness=0.28, metallic=0.82),
        make_mat("glow",   c_glow,   roughness=0.08, emission_hex=c_glow, emission_strength=3.4),
        make_mat("shadow", 0x0B0C14, roughness=0.90),
    ]
    # Layered faceted mage/cultist robes
    add_loft("robe", [
        hex_ring((0, 0.02, 0.03), 0.32, 0.28, 8, wave_amp=0.08, wave_freq=4),
        hex_ring((0, 0.00, 0.36), 0.24, 0.20, 8),
        hex_ring((0, -0.02, 0.68), 0.22, 0.18, 8),
        hex_ring((0, -0.02, 0.96), 0.26, 0.20, 8),
        hex_ring((0, 0.00, 1.06), 0.14, 0.14, 8),
    ], mats, [2, 0, 0, 1])
    add_ribbon("stole", [(0, -0.18, 0.92), (0, -0.22, 0.50), (0, -0.28, 0.10)], [0.12, 0.14, 0.16], 0.028, mats, mi=2)
    for sx in (-1, 1):
        add_box_flat(f"sh_{sx}", (0.16, 0.18, 0.12), (sx * 0.28, 0, 0.94), rot=(0, sx * -0.24, 0), mats=mats, mi=1, bevel=0.02)
    # Shadowed head & blazing eyes + bespoke headgear
    add_loft("head", [hex_ring((0, -0.02, 1.04), 0.13, 0.14, 6), hex_ring((0, -0.02, 1.24), 0.14, 0.15, 6)], mats, [4])
    for sx in (-1, 1):
        add_diamond_gem(f"eye_{sx}", (sx * 0.055, -0.175, 1.16), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.018, 0.022, mats, 3)

    if headgear == "hood":
        add_loft("hood", [hex_ring((0, 0.05, 1.04), 0.18, 0.16, 8), hex_ring((0, 0.06, 1.26), 0.19, 0.18, 8), hex_ring((0, 0.22, 1.34), 0.05, 0.05, 8)], mats, [0, 1])
    elif headgear == "witch":
        add_loft("what", [hex_ring((0, 0, 1.24), 0.34, 0.32, 8), hex_ring((0, 0, 1.30), 0.16, 0.16, 8), hex_ring((0.12, 0.10, 1.56), 0.02, 0.02, 8)], mats, [0, 2])
    elif headgear == "horns":
        add_loft("hood", [hex_ring((0, 0.05, 1.04), 0.18, 0.16, 8), hex_ring((0, 0.06, 1.26), 0.19, 0.18, 8)], mats, [0])
        for sx in (-1, 1):
            add_limb_tube(f"chorn_{sx}", [(sx * 0.14, 0, 1.24), (sx * 0.28, -0.02, 1.38), (sx * 0.24, -0.04, 1.52)], [0.034, 0.022, 0.006], mats, 5, [2, 3])
    elif headgear == "crown":
        add_halo_ring("crown", (0, 0, 1.26), 0.16, 0.022, 8, rot=(0, 0, 0), mats=mats, mi=2)
        for k in range(3):
            a = -0.6 + k * 0.6
            add_diamond_gem(f"cspk_{k}", (math.sin(a) * 0.16, -math.cos(a) * 0.16, 1.36), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.028, 0.022, 0.11, mats, 3)

    if back == "halo":
        add_halo_ring("chalo", (0, 0.20, 1.18), 0.34, 0.018, 10, mats=mats, mi=3)
    elif back == "clock":
        add_halo_ring("cclock", (0, 0.22, 1.16), 0.38, 0.020, 12, mats=mats, mi=2)
        add_box_flat("ch1", (0.03, 0.02, 0.28), (0, 0.22, 1.28), rot=(0, 0.4, 0), mats=mats, mi=3)
    elif back == "tablets":
        for sx in (-1, 1):
            add_box_flat(f"ctab_{sx}", (0.10, 0.04, 0.26), (sx * 0.42, 0.14, 1.18), mats=mats, mi=1)
            add_diamond_gem(f"ctabg_{sx}", (sx * 0.42, 0.11, 1.18), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.018, 0.075, mats, 3)
    if wings:
        add_bat_wings("swings", origin_y=0.16, origin_z=0.92, span=0.58, height=0.50, mats=mats, mi_bone=2, mi_web=1)

    # Arms + Staff + Glowing Focus Orb
    r_hand = Vector((-0.34, -0.22, 0.78))
    l_hand = Vector(( 0.34, -0.28, 0.84))
    add_limb_tube("arm_R", [(-0.24, 0, 0.94), (-0.32, -0.10, 0.84), r_hand], [0.068, 0.062, 0.056], mats, 6, [0, 1])
    add_limb_tube("arm_L", [( 0.24, 0, 0.94), ( 0.32, -0.14, 0.86), l_hand], [0.068, 0.062, 0.056], mats, 6, [0, 1])
    add_weapon_staff("cstaff", r_hand, (-0.06, -0.12, 0.98), 1.38, mats, mi_shaft=1, mi_head=2, mi_gem=3)
    add_diamond_gem("corb", l_hand + Vector((0.02, -0.06, 0.12)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.068, 0.068, 0.105, mats, 3)

    finalize_monster(key, target_h=target_h)


if __name__ == "__main__":
    # 6 Raiders & Warriors
    _sculpt_raider("goblin",            0x4CAF50, 0x795548, 0x9E9E9E, 0xFFEA00, width=0.82, ears="goblin", weapon="dagger", target_h=0.85)
    _sculpt_raider("orc",               0x388E3C, 0x4E342E, 0x78909C, 0xFF5252, width=1.18, horns=True,    weapon="axe",    target_h=1.12)
    _sculpt_raider("kobold_gunner",     0xBF360C, 0x455A64, 0xF59E0B, 0xFF7043, width=0.86, ears="snout",  weapon="gun",    target_h=0.88)
    _sculpt_raider("berserker_warrior", 0xD99B78, 0x7F1D1D, 0x94A3B8, 0xFF1744, width=1.18, horns=True,    weapon="dual_axe", target_h=1.12)
    _sculpt_raider("steppe_hunter",     0xC8966E, 0x2E7D32, 0x8D6E63, 0x69F0AE, width=0.96, ears="none",   weapon="bow",    target_h=1.05)
    _sculpt_raider("cursed_blacksmith", 0x5D4037, 0x263238, 0x8D6E63, 0xFF6D00, width=1.16, horns=True,    weapon="hammer", target_h=1.12)
    # 10 Cultists, Witches & Dark Casters
    _sculpt_caster("dark_mage",      0x311B92, 0x1A102E, 0x7E57C2, 0xE040FB, headgear="hood",  back="halo")
    _sculpt_caster("thorn_witch",    0x1B5E20, 0x3E2723, 0x66BB6A, 0x76FF03, headgear="witch", back="none")
    _sculpt_caster("pyromancer",     0xB71C1C, 0x212121, 0xFF9800, 0xFF5722, headgear="horns", back="halo")
    _sculpt_caster("storm_shaman",   0x01579B, 0x263238, 0x0288D1, 0xFFEA00, headgear="horns", back="halo")
    _sculpt_caster("glyph_weaver",   0x1A237E, 0x3949AB, 0xF59E0B, 0x40C4FF, headgear="crown", back="tablets")
    _sculpt_caster("void_cultist",   0x4A148C, 0x12061E, 0xAB47BC, 0xE040FB, headgear="hood",  back="halo")
    _sculpt_caster("cronos_cultist", 0x78350F, 0x291A0E, 0xF59E0B, 0xFDE047, headgear="hood",  back="clock")
    _sculpt_caster("time_weaver",    0x581C87, 0x1E1B4B, 0xF59E0B, 0x38BDF8, headgear="crown", back="clock")
    _sculpt_caster("fate_scribe",    0x4A148C, 0x1E293B, 0xF59E0B, 0xC084FC, headgear="crown", back="tablets")
    _sculpt_caster("abyssal_siren",  0x006064, 0x0D1B2A, 0x00ACC1, 0x26C6DA, headgear="crown", back="none", wings=True)

