"""
Boss-Grade Faceted Low-Poly Monster Sculptor — Batch 5: 18 Dark Champions, Seraphs & Cyber-Glitch Entities
fallen_knight, dark_valkyrie, astral_stalker, black_sun_templar, eclipse_herald,
doom_inquisitor, fallen_seraph, twilight_reaper, celestial_slayer, chaos_praetorian, cataclysm_avatar,
glitch_pixel_wraith, glitch_firewall_sentinel, glitch_corrupt_drone, glitch_binary_assassin,
glitch_error_weaver, glitch_dead_pixel, glitch_reboot_terminal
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
    add_ribbon, add_halo_ring, add_bat_wings, add_blade_wings,
    add_weapon_sword, add_weapon_staff, finalize_monster,
)


def _sculpt_champion(key, c_armor, c_cloth, c_trim, c_glow, wings="none", halo=False, horns=False, weapon="greatsword", target_h=1.12):
    clear_scene()
    mats = [
        make_mat("armor", c_armor, roughness=0.35, metallic=0.78),
        make_mat("cloth", c_cloth, roughness=0.58, metallic=0.18),
        make_mat("trim",  c_trim,  roughness=0.25, metallic=0.88),
        make_mat("glow",  c_glow,  roughness=0.08, emission_hex=c_glow, emission_strength=3.4),
        make_mat("dark",  0x10121A, roughness=0.52, metallic=0.40),
    ]
    # Armored champion legs
    for sx, ly in ((-1, -0.04), (1, 0.04)):
        fx = sx * 0.17
        add_loft(f"foot_{sx}", [hex_ring((fx, ly - 0.02, 0.0), 0.095, 0.14, 6), hex_ring((fx, ly, 0.12), 0.08, 0.09, 6)], mats, [0])
        add_loft(f"leg_{sx}", [hex_ring((fx, ly, 0.12), 0.08, 0.085, 6), hex_ring((fx, ly, 0.32), 0.095, 0.10, 6), hex_ring((fx * 0.9, 0, 0.52), 0.10, 0.10, 6)], mats, [0, 4])
        add_diamond_gem(f"knee_{sx}", (fx, ly - 0.10, 0.32), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.055, 0.035, 0.070, mats, 2)
    # Regal Faceted Cuirass, Cape & Spiked Pauldrons
    add_loft("cuirass", [
        hex_ring((0, 0, 0.50), 0.19, 0.15, 8),
        hex_ring((0, -0.02, 0.76), 0.28, 0.21, 8, front_peak=1.14),
        hex_ring((0, -0.02, 1.00), 0.30, 0.21, 8),
        hex_ring((0, 0, 1.10), 0.15, 0.14, 8),
    ], mats, [0, 0, 2])
    add_diamond_gem("chest_core", (0, -0.22, 0.84), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.068, 0.032, 0.092, mats, 3)
    add_ribbon("cape", [(0, 0.18, 1.00), (0, 0.26, 0.60), (0, 0.34, 0.16)], [0.36, 0.48, 0.58], 0.030, mats, mi=1)
    for sx in (-1, 1):
        add_box_flat(f"pauld_{sx}", (0.20, 0.22, 0.18), (sx * 0.34, 0, 0.98), rot=(0, sx * -0.26, 0), mats=mats, mi=0, bevel=0.025)
        add_diamond_gem(f"pspk_{sx}", (sx * 0.42, 0, 1.10), (1, 0, 0), (0, -1, 0), (sx * 0.45, 0, 1), 0.036, 0.032, 0.11, mats, 2)
    # Angular Knight Greathelm & Blazing Visor Slit
    add_loft("helm", [hex_ring((0, -0.03, 1.08), 0.13, 0.14, 6), hex_ring((0, -0.04, 1.24), 0.16, 0.17, 6, front_peak=1.22), hex_ring((0, -0.03, 1.38), 0.09, 0.10, 6)], mats, [0, 2])
    add_box_flat("visor", (0.18, 0.05, 0.036), (0, -0.205, 1.24), mats=mats, mi=3)
    if horns:
        for sx in (-1, 1):
            add_limb_tube(f"horn_{sx}", [(sx * 0.13, -0.03, 1.30), (sx * 0.28, -0.04, 1.44), (sx * 0.24, -0.06, 1.60)], [0.034, 0.024, 0.006], mats, 5, [2, 3])
    if halo:
        add_halo_ring("ch_halo", (0, 0.20, 1.28), 0.34, 0.020, 12, mats=mats, mi=3)
    if wings == "blade":
        add_blade_wings("bw", origin_y=0.18, origin_z=0.96, span=0.72, height=0.68, mats=mats, mi_frame=2, mi_blade=3)
    elif wings == "bat":
        add_bat_wings("dw", origin_y=0.18, origin_z=0.96, span=0.68, height=0.62, mats=mats, mi_bone=2, mi_web=1)

    # Arms & Signature Weapon
    r_hand = Vector((-0.38, -0.22, 0.78))
    l_hand = Vector(( 0.38, -0.22, 0.78))
    add_limb_tube("arm_R", [(-0.30, 0, 0.96), (-0.36, -0.10, 0.85), r_hand], [0.075, 0.068, 0.062], mats, 6, [0, 4])
    add_limb_tube("arm_L", [( 0.30, 0, 0.96), ( 0.36, -0.10, 0.85), l_hand], [0.075, 0.068, 0.062], mats, 6, [0, 4])

    if weapon == "greatsword":
        add_weapon_sword("gs", r_hand, (-0.16, -0.52, 0.84), 0.95, 0.075, mats, 2, 0, 3)
    elif weapon == "sword_shield":
        add_weapon_sword("sw", r_hand, (-0.18, -0.55, 0.80), 0.82, 0.065, mats, 2, 0, 3)
        add_box_flat("sh", (0.34, 0.09, 0.52), l_hand + Vector((0.06, -0.08, 0.02)), rot=(0, 0, -0.4), mats=mats, mi=1, bevel=0.02)
        add_diamond_gem("sh_g", l_hand + Vector((0.09, -0.14, 0.02)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.08, 0.025, 0.14, mats, 3)
    elif weapon == "scythe":
        add_limb_tube("sc_sh", [r_hand - Vector((0, 0, 0.56)), r_hand + Vector((0, -0.14, 0.72))], [0.026, 0.028], mats, 6, [4])
        top = r_hand + Vector((0, -0.14, 0.72))
        add_ribbon("sc_bl", [top, top + Vector((0.26, -0.08, 0.10)), top + Vector((0.52, -0.12, -0.16))], [0.15, 0.14, 0.015], 0.024, mats, mi=3, side_vec=(0, 1, 0))
    elif weapon == "dual_blades":
        add_weapon_sword("db_R", r_hand, (-0.42, -0.68, 0.56), 0.72, 0.052, mats, 2, 0, 3)
        add_weapon_sword("db_L", l_hand, ( 0.42, -0.68, 0.56), 0.72, 0.052, mats, 2, 0, 3)
    elif weapon == "spear":
        add_limb_tube("sp_sh", [r_hand - Vector((0, -0.15, 0.48)), r_hand + Vector((0, -0.25, 0.78))], [0.024, 0.026], mats, 6, [2])
        add_diamond_gem("sp_hd", r_hand + Vector((0, -0.28, 0.90)), (1, 0, 0), (0, -1, 0), (0, -0.2, 1), 0.068, 0.028, 0.22, mats, 3)

    finalize_monster(key, target_h=target_h)


def _sculpt_glitch_entity(key, kind, c_main, c_sec, c_glow1, c_glow2):
    """Cyber-glitch faceted entities matching Kage Corrompido & Null-0 Architect boss aesthetic!"""
    clear_scene()
    mats = [
        make_mat("obs",  0x11131F, roughness=0.32, metallic=0.78),
        make_mat("main", c_main,   roughness=0.38, metallic=0.65),
        make_mat("sec",  c_sec,    roughness=0.28, metallic=0.82),
        make_mat("g1",   c_glow1,  roughness=0.08, emission_hex=c_glow1, emission_strength=3.4),
        make_mat("g2",   c_glow2,  roughness=0.08, emission_hex=c_glow2, emission_strength=3.2),
    ]
    if kind == "wraith":
        add_loft("gw_body", [hex_ring((0, 0, 0.08), 0.22, 0.20, 6), hex_ring((0, 0, 0.54), 0.26, 0.22, 6), hex_ring((0, 0, 0.96), 0.18, 0.18, 6)], mats, [0, 1])
        add_box_flat("gw_head", (0.26, 0.24, 0.26), (0, 0, 1.12), rot=(0, 0, 0.35), mats=mats, mi=0)
        add_box_flat("gw_vis",  (0.22, 0.06, 0.05), (0, -0.14, 1.12), mats=mats, mi=3)
        add_halo_ring("gw_halo", (0, 0.14, 1.14), 0.32, 0.018, 8, mats=mats, mi=4, gap_every=4)
        for i, (px, py, pz) in enumerate([(-0.38, 0, 0.86), (0.38, 0, 0.74), (-0.30, 0.18, 0.44), (0.32, 0.18, 1.06)]):
            add_box_flat(f"gwp_{i}", (0.09, 0.09, 0.09), (px, py, pz), rot=(0.4 * i, 0.5, 0.2), mats=mats, mi=3 if i % 2 == 0 else 4)
    elif kind == "firewall":
        add_loft("fw_base", [hex_ring((0, 0, 0.0), 0.30, 0.28, 6), hex_ring((0, 0, 0.65), 0.34, 0.26, 6), hex_ring((0, 0, 1.02), 0.26, 0.22, 6)], mats, [0, 1])
        add_box_flat("fw_sh_L", (0.34, 0.10, 0.72), (0.42, -0.22, 0.64), rot=(0, 0, -0.35), mats=mats, mi=2, bevel=0.02)
        add_box_flat("fw_sh_R", (0.34, 0.10, 0.72), (-0.42, -0.22, 0.64), rot=(0, 0, 0.35), mats=mats, mi=2, bevel=0.02)
        add_diamond_gem("fw_core", (0, -0.28, 0.72), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.12, 0.05, 0.16, mats, 3)
        add_box_flat("fw_vis", (0.24, 0.06, 0.055), (0, -0.24, 1.06), mats=mats, mi=4)
    elif kind == "drone":
        add_halo_ring("dr_base", (0, 0, 0.04), 0.28, 0.014, 8, rot=(0, 0, 0), mats=mats, mi=3)
        add_icosa_flat("dr_hull", (0, 0, 0.68), 0.26, subdiv=1, mats=mats, mi=0)
        add_halo_ring("dr_ring", (0, 0, 0.68), 0.40, 0.022, 8, rot=(0.25, 0.20, 0), mats=mats, mi=3, gap_every=4)
        add_diamond_gem("dr_eye", (0, -0.25, 0.68), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.11, 0.05, 0.11, mats, 4)
        for sx in (-1, 1):
            add_box_flat(f"dr_wing_{sx}", (0.22, 0.08, 0.34), (sx * 0.40, 0.04, 0.68), rot=(0, sx * -0.25, 0), mats=mats, mi=1)
    elif kind == "dead_pixel":
        # Floating Glitched Nested Hypercube!
        add_halo_ring("dp_base", (0, 0, 0.04), 0.30, 0.016, 4, rot=(0, 0, 0.78), mats=mats, mi=3)
        add_box_flat("dp_core", (0.38, 0.38, 0.38), (0, 0, 0.64), rot=(0.65, 0.55, 0.45), mats=mats, mi=0)
        add_box_flat("dp_glow", (0.26, 0.26, 0.26), (0, 0, 0.64), rot=(-0.45, 0.35, 0.25), mats=mats, mi=3)
        for i, (px, py, pz) in enumerate([(-0.34, -0.14, 0.94), (0.36, 0.12, 0.88), (-0.32, 0.18, 0.36), (0.34, -0.16, 0.40)]):
            add_box_flat(f"dpc_{i}", (0.11, 0.11, 0.11), (px, py, pz), rot=(0.3 * i, 0.4, 0.2), mats=mats, mi=4 if i % 2 == 0 else 3)
    elif kind == "terminal":
        # Cyber-Glitch Reboot Server Pillar with Glowing Screen & Antennas!
        add_box_flat("term_base", (0.52, 0.46, 0.14), (0, 0, 0.07), mats=mats, mi=0, bevel=0.02)
        add_box_flat("term_body", (0.42, 0.34, 0.78), (0, 0, 0.52), mats=mats, mi=1, bevel=0.02)
        add_box_flat("term_scr",  (0.32, 0.04, 0.34), (0, -0.18, 0.66), mats=mats, mi=3)
        add_box_flat("term_bar",  (0.28, 0.05, 0.06), (0, -0.19, 0.36), mats=mats, mi=4)
        for sx in (-1, 1):
            add_limb_tube(f"ant_{sx}", [(sx * 0.14, 0.06, 0.90), (sx * 0.18, 0.08, 1.18)], [0.022, 0.012], mats, 5, [2])
            add_diamond_gem(f"ant_t_{sx}", (sx * 0.18, 0.08, 1.22), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.04, 0.04, 0.05, mats, 3)
    finalize_monster(key, target_h=1.08)


if __name__ == "__main__":
    # 11 Dark Knights, Valkyries, Seraphs & Apocalypse Champions
    _sculpt_champion("fallen_knight",     0x3E2723, 0x5D4037, 0x8D6E63, 0xFF7043, weapon="sword_shield")
    _sculpt_champion("dark_valkyrie",     0x2A143B, 0x6A1B9A, 0xCE93D8, 0xE040FB, wings="bat",   weapon="spear")
    _sculpt_champion("astral_stalker",    0x1A103D, 0x311B92, 0x7C4DFF, 0x00E5FF, weapon="dual_blades")
    _sculpt_champion("black_sun_templar", 0x181614, 0x451A03, 0xF59E0B, 0xFACC15, halo=True,     weapon="greatsword")
    _sculpt_champion("eclipse_herald",    0x1C1420, 0xBF360C, 0xFF9800, 0xFF6D00, halo=True,     horns=True, weapon="spear")
    _sculpt_champion("doom_inquisitor",   0x211414, 0x7F1D1D, 0xD97706, 0xFF3D00, halo=True,     weapon="greatsword")
    _sculpt_champion("fallen_seraph",     0x1E102E, 0x4A148C, 0xE2E8F0, 0xE040FB, wings="blade", halo=True, weapon="greatsword")
    _sculpt_champion("twilight_reaper",   0x1C1018, 0x7F1D1D, 0x94A3B8, 0xFF1744, wings="bat",   weapon="scythe")
    _sculpt_champion("celestial_slayer",  0xE2E8F0, 0xF59E0B, 0xFFB300, 0xFEF08A, wings="blade", halo=True, weapon="dual_blades")
    _sculpt_champion("chaos_praetorian",  0x241014, 0x991B1B, 0xF59E0B, 0xFF1744, horns=True,    weapon="sword_shield")
    _sculpt_champion("cataclysm_avatar",  0x1A0B0E, 0xB71C1C, 0xFF6D00, 0xFF1744, wings="blade", horns=True, halo=True, weapon="greatsword", target_h=1.18)

    # 7 Cyber-Glitch Entities
    _sculpt_glitch_entity("glitch_pixel_wraith",      "wraith",     0x0E7490, 0x22D3EE, 0x06B6D4, 0xEC4899)
    _sculpt_glitch_entity("glitch_firewall_sentinel", "firewall",   0x78350F, 0xF59E0B, 0xFACC15, 0xFF5722)
    _sculpt_glitch_entity("glitch_corrupt_drone",     "drone",      0x831843, 0xEC4899, 0xF43F5E, 0x22D3EE)
    _sculpt_champion("glitch_binary_assassin",        0x11131F, 0x4A044E, 0x22D3EE, 0xD946EF, halo=True, weapon="dual_blades")
    _sculpt_champion("glitch_error_weaver",           0x1E1B4B, 0x4C1D95, 0x8B5CF6, 0x38BDF8, halo=True, weapon="spear")
    _sculpt_glitch_entity("glitch_dead_pixel",        "dead_pixel", 0x18181B, 0xEC4899, 0xF43F5E, 0x22D3EE)
    _sculpt_glitch_entity("glitch_reboot_terminal",   "terminal",   0x1E293B, 0x38BDF8, 0x22D3EE, 0xFACC15)

