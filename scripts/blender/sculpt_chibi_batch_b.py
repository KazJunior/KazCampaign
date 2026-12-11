"""
Bespoke Chibi Hero Sculptor — Batch B: 6 Elemental & Arcane Mages (100% from scratch in Blender 5.3)
7.  ice_mage      (Mago de Gelo)
8.  electric_mage (Mago Elétrico)
9.  wind_mage     (Mago de Vento)
10. necromancer   (Necromante)
11. rune_mage     (Mago Rúnico)
12. omnimage      (Omnimago)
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
    add_chibi_hood,
    finalize_and_preview,
)


def _chibi_robe_base(m_robe, m_trim, m_stole, m_belt, m_buckle, m_shoe, m_mantle):
    for sx in (-1, 1):
        add_sphere(f"shoe_{sx}", r=0.056, loc=(sx * 0.10, -0.048, 0.042), scale=(0.95, 1.25, 0.72), mat=m_shoe)
    add_loft("robe", [
        ring_ellipse((0, 0, 0.045), 0.252, 0.228, 18),
        ring_ellipse((0, 0, 0.200), 0.218, 0.196, 18),
        ring_ellipse((0, 0, 0.360), 0.196, 0.178, 18),
        ring_ellipse((0, 0, 0.505), 0.162, 0.148, 18),
    ], mat=m_robe)
    add_ring("robe_hem", (0, 0, 0.055), 0.252, 0.016, segs=18, rot=(0, 0, 0), mat=m_trim)
    add_box("stole", (0.120, 0.024, 0.225), (0, -0.216, 0.192), rot=(-0.17, 0, 0), bevel=0.007, mat=m_stole)
    add_loft("belt", [ring_ellipse((0, 0, 0.285), 0.216, 0.200, 18), ring_ellipse((0, 0, 0.335), 0.216, 0.200, 18)], mat=m_belt)
    add_box("buckle", (0.088, 0.036, 0.062), (0, -0.206, 0.310), bevel=0.010, mat=m_buckle)
    add_loft("mantle", [
        ring_ellipse((0, 0.0, 0.375), 0.216, 0.198, 18),
        ring_ellipse((0, 0.0, 0.450), 0.196, 0.180, 18),
        ring_ellipse((0, 0.0, 0.515), 0.172, 0.160, 18),
    ], mat=m_mantle)


def _caster_arms(m_sleeve, m_hand):
    r_hand = Vector((-0.278, -0.145, 0.375))
    l_hand = Vector(( 0.275, -0.170, 0.415))
    add_tube("arm_R", [(-0.198, 0, 0.425), (-0.250, -0.068, 0.400), (-0.270, -0.125, 0.380)], [0.055, 0.058, 0.064], mat=m_sleeve, n=12)
    add_sphere("hand_R", r=0.052, loc=r_hand, mat=m_hand)
    add_tube("arm_L", [( 0.198, 0, 0.425), ( 0.248, -0.080, 0.418), ( 0.268, -0.150, 0.415)], [0.055, 0.058, 0.064], mat=m_sleeve, n=12)
    add_sphere("hand_L", r=0.052, loc=l_hand, mat=m_hand)
    return r_hand, l_hand


def sculpt_ice_mage():
    clear_scene()
    m_skin  = make_mat("skin",       0xECF2F8, roughness=0.58, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x0F172A, roughness=0.14)
    m_iris  = make_mat("eye_ice",    0x67E8F9, roughness=0.10, emission_hex=0x06B6D4, emission_strength=1.8)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair  = make_mat("hair_frost", 0xE0F2FE, roughness=0.45)
    m_blue  = make_mat("glacier",    0x0284C7, roughness=0.48, metallic=0.14)
    m_fur   = make_mat("snow_fur",   0xF8FAFC, roughness=0.72)
    m_silv  = make_mat("ice_silv",   0xBAE6FD, roughness=0.22, metallic=0.80)
    m_glow  = make_mat("frost_glow", 0x67E8F9, roughness=0.08, emission_hex=0x06B6D4, emission_strength=3.0)

    _chibi_robe_base(m_blue, m_fur, m_fur, m_silv, m_glow, m_silv, m_fur)
    r_hand, l_hand = _caster_arms(m_blue, m_skin)

    # Crystalline Icicle Staff grounded at Z=0
    add_tube("ice_staff", [(-0.290, -0.148, 0.005), (-0.278, -0.145, 0.375), (-0.290, -0.148, 0.94)], [0.024, 0.023, 0.026], mat=m_silv, n=10)
    top = Vector((-0.290, -0.148, 0.94))
    for sx in (-1, 1):
        add_crystal(f"ist_p_{sx}", top + Vector((sx * 0.065, 0, 0.09)), scale=(0.028, 0.024, 0.095), rot=(0, sx * -0.25, 0), mat=m_silv)
    add_crystal("ist_gem", top + Vector((0, 0, 0.14)), scale=(0.055, 0.055, 0.115), mat=m_glow)
    # Floating Frost Crystal Cluster above left hand
    add_crystal("hand_ice", l_hand + Vector((0.01, -0.02, 0.12)), scale=(0.052, 0.052, 0.105), mat=m_glow)

    # Frost-Pale Chibi Face, Sleek Icy-White Hair & Jagged Ice-Crystal Crown!
    add_sphere("head", r=0.218, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.026, loc=(0, -0.214, 0.668), scale=(1.05, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.196, 0.700), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.017, loc=(sx * 0.078, -0.209, 0.688), scale=(0.9, 0.4, 0.8), mat=m_iris)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.712), mat=m_catch)
        add_box(f"brow_{sx}", (0.064, 0.022, 0.016), (sx * 0.078, -0.200, 0.746), rot=(0, sx * -0.10, 0), bevel=0.005, mat=m_hair)
    add_sphere("hair_cap", r=0.224, loc=(0, 0.018, 0.730), scale=(1.03, 0.98, 0.86), segs=20, rings=14, mat=m_hair)
    for sx in (-1, 1):
        add_tube(f"lock_{sx}", [(sx * 0.205, -0.04, 0.735), (sx * 0.216, -0.055, 0.625), (sx * 0.195, -0.060, 0.555)], [0.050, 0.044, 0.026], mat=m_hair, n=8)
    # Jagged Ice-Crystal Crown wrapping cleanly outside hair_cap
    add_ring("ice_band", (0, 0.016, 0.842), 0.238, 0.019, segs=16, rot=(0, 0, 0), mat=m_silv)
    for k in range(5):
        a = -math.pi * 0.82 + k * (math.pi * 0.64 / 4)
        add_crystal(f"icrk_{k}", (math.cos(a) * 0.236, 0.016 + math.sin(a) * 0.234, 0.92 + (0.04 if k == 2 else 0)), scale=(0.030, 0.022, 0.12 if k == 2 else 0.085), mat=m_glow)

    finalize_and_preview("ice_mage", target_h=1.08, rim_color=(0.35, 0.90, 1.0))


def sculpt_electric_mage():
    clear_scene()
    m_skin   = make_mat("skin",       0xF2C6A0, roughness=0.60, metallic=0.0)
    m_eye    = make_mat("eye_dark",   0x141422, roughness=0.14)
    m_iris   = make_mat("eye_volt",   0xFDE047, roughness=0.10, emission_hex=0xEAB308, emission_strength=2.2)
    m_catch  = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair   = make_mat("hair_gld",   0xFACC15, roughness=0.45)
    m_indigo = make_mat("storm_ind",  0x1E1B4B, roughness=0.50, metallic=0.20)
    m_cobalt = make_mat("cobalt",     0x3730A3, roughness=0.48, metallic=0.24)
    m_brass  = make_mat("brass",      0xD97706, roughness=0.26, metallic=0.88)
    m_bolt   = make_mat("bolt_glow",  0xFEF08A, roughness=0.08, emission_hex=0xFACC15, emission_strength=3.2)

    _chibi_robe_base(m_indigo, m_brass, m_cobalt, m_brass, m_bolt, m_indigo, m_cobalt)
    r_hand, l_hand = _caster_arms(m_indigo, m_skin)

    # Tesla-Coil Lightning Staff grounded at Z=0
    add_tube("volt_staff", [(-0.290, -0.148, 0.005), (-0.278, -0.145, 0.375), (-0.290, -0.148, 0.92)], [0.024, 0.024, 0.028], mat=m_brass, n=10)
    top = Vector((-0.290, -0.148, 0.92))
    for tz in (0.04, 0.10, 0.16):
        add_ring(f"tcoil_{tz}", top + Vector((0, 0, tz)), 0.065, 0.014, segs=12, rot=(0, 0, 0), mat=m_brass)
    add_sphere("t_orb", r=0.068, loc=top + Vector((0, 0, 0.22)), segs=12, rings=8, mat=m_bolt, smooth=False)

    # Crackling Jagged Lightning Bolt held in left hand!
    add_ribbon("hand_bolt", [
        l_hand + Vector((0, -0.02, 0.04)),
        l_hand + Vector((0.06, -0.03, 0.14)),
        l_hand + Vector((-0.02, -0.04, 0.19)),
        l_hand + Vector((0.05, -0.05, 0.32)),
    ], [0.045, 0.040, 0.036, 0.010], 0.022, mat=m_bolt, side_vec=(0, 1, 0), smooth=False)

    # Energetic Spiky Golden-Blonde Electromancer Head & Lightning-Fin Circlet
    add_sphere("head", r=0.218, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.028, loc=(0, -0.214, 0.668), scale=(1.08, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.196, 0.700), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.017, loc=(sx * 0.078, -0.209, 0.688), scale=(0.9, 0.4, 0.8), mat=m_iris)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.712), mat=m_catch)
        add_box(f"brow_{sx}", (0.068, 0.024, 0.018), (sx * 0.078, -0.202, 0.746), rot=(0, sx * -0.22, 0), bevel=0.005, mat=m_brass)
    add_sphere("hair_cap", r=0.224, loc=(0, 0.018, 0.732), scale=(1.03, 0.98, 0.86), segs=20, rings=14, mat=m_hair)
    # Wild static-charged spiky hair cleanly clearing v_band!
    for i, (b, t) in enumerate([
        ((0, 0.02, 0.88), (0, 0.08, 1.06)),
        ((-0.14, 0.0, 0.86), (-0.28, 0.06, 1.02)),
        (( 0.14, 0.0, 0.86), ( 0.28, 0.06, 1.02)),
        ((-0.10, -0.175, 0.800), (-0.15, -0.210, 0.710)),
        (( 0.10, -0.175, 0.800), ( 0.15, -0.210, 0.710)),
    ]):
        add_tube(f"espike_{i}", [b, t], [0.048, 0.008], mat=m_hair, n=8)
    add_ring("v_band", (0, 0.016, 0.840), 0.240, 0.018, segs=16, rot=(0, 0, 0), mat=m_brass)
    for sx in (-1, 1):
        add_ribbon(f"vfin_{sx}", [(sx * 0.238, 0.016, 0.844), (sx * 0.34, 0.04, 0.94), (sx * 0.30, 0.06, 0.98), (sx * 0.42, 0.08, 1.10)], [0.045, 0.04, 0.035, 0.01], 0.018, mat=m_bolt, side_vec=(0, 1, 0), smooth=False)

    finalize_and_preview("electric_mage", target_h=1.08, rim_color=(1.0, 0.88, 0.25))


def sculpt_wind_mage():
    clear_scene()
    m_skin  = make_mat("skin",       0xF5CBB0, roughness=0.58, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x122220, roughness=0.14)
    m_iris  = make_mat("eye_teal",   0x5EEAD4, roughness=0.10, emission_hex=0x14B8A6, emission_strength=1.8)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair  = make_mat("hair_mint",  0x99F6E4, roughness=0.48)
    m_teal  = make_mat("gale_teal",  0x0D9488, roughness=0.48, metallic=0.10)
    m_ivory = make_mat("cloud_wht",  0xF0FDFA, roughness=0.52)
    m_silv  = make_mat("wind_silv",  0xCBD5E1, roughness=0.25, metallic=0.80)
    m_glow  = make_mat("wind_glow",  0x5EEAD4, roughness=0.10, emission_hex=0x14B8A6, emission_strength=2.8)

    # Swirling Wind Vortex Ring at feet
    add_ring("wind_vortex", (0, 0, 0.04), 0.31, 0.016, segs=18, rot=(0.06, -0.06, 0), mat=m_glow)
    _chibi_robe_base(m_ivory, m_teal, m_teal, m_teal, m_silv, m_teal, m_teal)
    r_hand, l_hand = _caster_arms(m_ivory, m_skin)

    # Winged Wind-Blade Staff
    add_tube("wind_staff", [(-0.290, -0.148, 0.005), (-0.278, -0.145, 0.375), (-0.290, -0.148, 0.94)], [0.022, 0.022, 0.024], mat=m_silv, n=10)
    top = Vector((-0.290, -0.148, 0.94))
    add_crystal("wst_gem", top + Vector((0, 0, 0.10)), scale=(0.045, 0.045, 0.085), mat=m_glow)
    for sx in (-1, 1):
        add_ribbon(f"wwing_{sx}", [top + Vector((0, 0, 0.04)), top + Vector((sx * 0.14, 0, 0.12)), top + Vector((sx * 0.20, 0.02, 0.22))], [0.06, 0.07, 0.015], 0.016, mat=m_ivory, side_vec=(0, 1, 0))
    # Swirling Wind Ring above left hand
    add_ring("hand_gale", l_hand + Vector((0.02, -0.03, 0.10)), 0.095, 0.014, segs=14, rot=(0.4, 0.3, 0), mat=m_glow)

    # Breezy Flowing Scarf & Wind Ribbons streaming back (+Y)
    add_ring("w_scarf", (0, 0, 0.515), 0.182, 0.038, segs=16, rot=(0, 0, 0), mat=m_teal)
    add_ribbon("w_tail1", [(0.06, 0.18, 0.50), (0.20, 0.36, 0.56), (0.34, 0.54, 0.48)], [0.12, 0.10, 0.025], 0.018, mat=m_glow, side_vec=(0, 0, 1))
    add_ribbon("w_tail2", [(-0.06, 0.18, 0.48), (-0.18, 0.36, 0.38), (-0.28, 0.50, 0.26)], [0.11, 0.09, 0.025], 0.018, mat=m_teal, side_vec=(0, 0, 1))

    # Breezy Mint-Haired Chibi Aeromancer Head (swept sideways by the wind!)
    add_sphere("head", r=0.218, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.026, loc=(0, -0.214, 0.668), scale=(1.05, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.196, 0.700), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.017, loc=(sx * 0.078, -0.209, 0.688), scale=(0.9, 0.4, 0.8), mat=m_iris)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.712), mat=m_catch)
        add_box(f"brow_{sx}", (0.064, 0.022, 0.016), (sx * 0.078, -0.200, 0.746), rot=(0, sx * 0.08, 0), bevel=0.005, mat=m_teal)
    add_sphere("hair_cap", r=0.232, loc=(0, 0.022, 0.735), scale=(1.04, 1.00, 0.88), segs=20, rings=14, mat=m_hair)
    # Windswept ponytail flowing to the left (+X, +Y)
    add_tube("ponytail", [(0.14, 0.14, 0.76), (0.30, 0.24, 0.72), (0.42, 0.34, 0.60)], [0.085, 0.070, 0.020], mat=m_hair, n=10)
    for bx in (-0.08, 0.02, 0.11):
        add_tube(f"wbang_{bx}", [(bx, -0.18, 0.82), (bx + 0.06, -0.21, 0.74)], [0.042, 0.012], mat=m_hair, n=8)

    finalize_and_preview("wind_mage", target_h=1.06, rim_color=(0.25, 1.0, 0.85))


def sculpt_necromancer():
    clear_scene()
    m_face  = make_mat("void_face",  0x12081E, roughness=0.90)
    m_plum  = make_mat("necro_plum", 0x4C1D95, roughness=0.58, metallic=0.12)
    m_obs   = make_mat("obsidian",   0x181822, roughness=0.55, metallic=0.25)
    m_bone  = make_mat("bone_ivory", 0xEDE9DF, roughness=0.48)
    m_soul  = make_mat("soul_mag",   0xE879F9, roughness=0.10, emission_hex=0xC026D3, emission_strength=3.2)

    _chibi_robe_base(m_plum, m_obs, m_bone, m_obs, m_soul, m_obs, m_obs)
    # Bone Shoulder Pauldrons
    for sx in (-1, 1):
        add_sphere(f"bpauld_{sx}", r=0.095, loc=(sx * 0.22, 0, 0.485), scale=(1.1, 1.0, 0.78), mat=m_bone)
    r_hand, l_hand = _caster_arms(m_plum, m_bone)

    # Skull-Topped Soul-Drain Staff grounded at Z=0
    add_tube("necro_staff", [(-0.290, -0.148, 0.005), (-0.278, -0.145, 0.375), (-0.290, -0.148, 0.92)], [0.024, 0.024, 0.028], mat=m_obs, n=10)
    top = Vector((-0.290, -0.148, 0.95))
    add_sphere("st_skull", r=0.088, loc=top, scale=(0.95, 1.0, 1.05), mat=m_bone)
    for sx in (-1, 1):
        add_sphere(f"st_seye_{sx}", r=0.022, loc=top + Vector((sx * 0.036, -0.078, 0.01)), mat=m_soul)
    # Ghostly Violet Soul Orb above left hand
    add_crystal("soul_orb", l_hand + Vector((0.01, -0.02, 0.12)), scale=(0.058, 0.058, 0.095), mat=m_soul)

    # Spooky Cute Shadowed Face with Blazing Magenta Eyes + Horned Necromancer Hood!
    add_sphere("head", r=0.215, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=20, rings=14, mat=m_face)
    for sx in (-1, 1):
        add_sphere(f"neye_{sx}", r=0.036, loc=(sx * 0.078, -0.198, 0.705), scale=(1.0, 0.55, 1.0), mat=m_soul)
    add_chibi_hood("necro_hood", head_z=0.695, mat_hood=m_obs, mat_trim=m_plum)
    # Twin Curved Bone Horns sprouting from hood!
    for sx in (-1, 1):
        add_tube(f"nhorn_{sx}", [(sx * 0.18, 0.02, 0.85), (sx * 0.30, 0.0, 0.95), (sx * 0.28, -0.04, 1.10)], [0.038, 0.026, 0.008], mat=m_bone, n=8)

    finalize_and_preview("necromancer", target_h=1.08, rim_color=(0.85, 0.25, 1.0))


def sculpt_rune_mage():
    clear_scene()
    m_skin  = make_mat("skin",       0xF2C6A0, roughness=0.60, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x121828, roughness=0.14)
    m_iris  = make_mat("eye_blue",   0x60A5FA, roughness=0.10, emission_hex=0x3B82F6, emission_strength=2.2)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair  = make_mat("hair_wht",   0xE2E8F0, roughness=0.52)
    m_royal = make_mat("royal_blue", 0x1D4ED8, roughness=0.48, metallic=0.18)
    m_navy  = make_mat("obs_tab",    0x1E293B, roughness=0.45, metallic=0.42)
    m_gold  = make_mat("gold_rune",  0xF59E0B, roughness=0.24, metallic=0.90)
    m_ether = make_mat("ether_glow", 0x60A5FA, roughness=0.08, emission_hex=0x3B82F6, emission_strength=3.2)

    _chibi_robe_base(m_royal, m_gold, m_gold, m_navy, m_gold, m_navy, m_navy)
    r_hand, l_hand = _caster_arms(m_royal, m_skin)

    # Gilded Crystalline Rune Staff grounded at Z=0
    add_tube("rune_staff", [(-0.290, -0.148, 0.005), (-0.278, -0.145, 0.375), (-0.290, -0.148, 0.94)], [0.024, 0.024, 0.026], mat=m_gold, n=10)
    top = Vector((-0.290, -0.148, 0.94))
    add_ring("rst_ring", top + Vector((0, 0, 0.11)), 0.10, 0.016, segs=8, mat=m_gold, smooth=False)
    add_crystal("rst_gem", top + Vector((0, 0, 0.11)), scale=(0.052, 0.052, 0.095), mat=m_ether)

    # Open Runic Grimoire held cleanly in left hand
    bc = l_hand + Vector((0.02, -0.04, 0.06))
    add_box("rbook_L", (0.11, 0.15, 0.022), bc + Vector((-0.045, 0, 0)), rot=(0.35, -0.35, 0), bevel=0.005, mat=m_navy)
    add_box("rbook_R", (0.11, 0.15, 0.022), bc + Vector(( 0.045, 0, 0)), rot=(0.35,  0.35, 0), bevel=0.005, mat=m_navy)
    add_crystal("rbook_g", bc + Vector((0, 0, 0.07)), scale=(0.036, 0.036, 0.055), mat=m_ether)

    # 2 Floating Obsidian Runic Tablets flanking shoulders
    for sx in (-1, 1):
        add_box(f"rtab_{sx}", (0.09, 0.038, 0.20), (sx * 0.36, 0.14, 0.78), bevel=0.008, mat=m_navy)
        add_crystal(f"rtab_g_{sx}", (sx * 0.36, 0.115, 0.78), scale=(0.028, 0.016, 0.065), mat=m_ether)

    # Scholarly Chibi Face with Trim White Beard & Tall Faceted Runic Mitre Crown!
    add_sphere("head", r=0.218, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.028, loc=(0, -0.214, 0.668), scale=(1.08, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.196, 0.702), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.017, loc=(sx * 0.078, -0.209, 0.690), scale=(0.9, 0.4, 0.8), mat=m_iris)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.714), mat=m_catch)
        add_box(f"brow_{sx}", (0.068, 0.024, 0.018), (sx * 0.078, -0.202, 0.748), rot=(0, sx * -0.10, 0), bevel=0.005, mat=m_hair)
    add_sphere("hair_cap", r=0.222, loc=(0, 0.014, 0.708), scale=(1.01, 0.95, 0.70), segs=18, rings=12, mat=m_hair)
    # Tall Faceted Gold & Royal-Blue Runic Mitre Crown cleanly enveloping upper head!
    add_loft("mitre", [
        ring_ellipse((0, 0.010, 0.822), 0.244, 0.238, 8),
        ring_ellipse((0, 0.010, 1.000), 0.188, 0.184, 8),
        ring_ellipse((0, 0.010, 1.160), 0.035, 0.035, 8),
    ], mat=m_royal, smooth=False)
    add_ring("mitre_rim", (0, 0.010, 0.832), 0.248, 0.022, segs=8, rot=(0, 0, 0), mat=m_gold, smooth=False)
    add_crystal("mitre_eye", (0, -0.212, 0.96), scale=(0.042, 0.022, 0.072), mat=m_ether)

    finalize_and_preview("rune_mage", target_h=1.08, rim_color=(0.30, 0.65, 1.0))


def sculpt_omnimage():
    clear_scene()
    m_skin  = make_mat("skin",       0xF5CBB0, roughness=0.58, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x1A0F24, roughness=0.14)
    m_prism = make_mat("prism_glow", 0xF0ABFC, roughness=0.08, emission_hex=0xD946EF, emission_strength=3.2)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair  = make_mat("hair_lav",   0xF5D0FE, roughness=0.45)
    m_mag   = make_mat("omni_mag",   0x9333EA, roughness=0.45, metallic=0.22)
    m_ivory = make_mat("omni_wht",   0xFAF5FF, roughness=0.48)
    m_gold  = make_mat("omni_gold",  0xF59E0B, roughness=0.22, metallic=0.92)
    m_fire  = make_mat("el_fire",    0xFF5722, roughness=0.08, emission_hex=0xFF5722, emission_strength=3.2)
    m_ice   = make_mat("el_ice",     0x38BDF8, roughness=0.08, emission_hex=0x06B6D4, emission_strength=3.2)
    m_wind  = make_mat("el_wind",    0x2DD4BF, roughness=0.08, emission_hex=0x14B8A6, emission_strength=3.2)
    m_volt  = make_mat("el_volt",    0xFDE047, roughness=0.08, emission_hex=0xEAB308, emission_strength=3.2)

    _chibi_robe_base(m_mag, m_gold, m_ivory, m_gold, m_prism, m_mag, m_ivory)
    r_hand, l_hand = _caster_arms(m_mag, m_skin)

    # Grand Prismatic Archmage Staff grounded at Z=0
    add_tube("omni_staff", [(-0.290, -0.148, 0.005), (-0.278, -0.145, 0.375), (-0.290, -0.148, 0.94)], [0.024, 0.024, 0.028], mat=m_gold, n=10)
    top = Vector((-0.290, -0.148, 0.94))
    add_ring("ost_ring", top + Vector((0, 0, 0.11)), 0.105, 0.018, segs=12, mat=m_gold)
    add_crystal("ost_gem", top + Vector((0, 0, 0.11)), scale=(0.056, 0.056, 0.105), mat=m_prism)
    # Floating Prismatic Orb above left hand
    add_sphere("prism_orb", r=0.072, loc=l_hand + Vector((0.01, -0.02, 0.12)), segs=12, rings=8, mat=m_prism, smooth=False)

    # Grand Golden Elemental Halo behind back (+Y) studded with the 4 Elemental Crystals!
    add_ring("omni_halo", (0, 0.22, 0.80), 0.38, 0.020, segs=20, mat=m_gold)
    for i, (ex, ez, em) in enumerate([(-0.38, 0.96, m_fire), (0.38, 0.96, m_ice), (-0.36, 0.62, m_volt), (0.36, 0.62, m_wind)]):
        add_crystal(f"el_crys_{i}", (ex, 0.20, ez), scale=(0.060, 0.048, 0.105), mat=em)

    # Radiant Prismatic Archmage Chibi Head, Lavender Hair & Grand Golden Crown!
    add_sphere("head", r=0.218, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.026, loc=(0, -0.214, 0.668), scale=(1.05, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.196, 0.700), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.017, loc=(sx * 0.078, -0.209, 0.688), scale=(0.9, 0.4, 0.8), mat=m_prism)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.712), mat=m_catch)
        add_box(f"brow_{sx}", (0.064, 0.022, 0.016), (sx * 0.078, -0.200, 0.746), rot=(0, sx * -0.12, 0), bevel=0.005, mat=m_mag)
    add_sphere("hair_cap", r=0.224, loc=(0, 0.018, 0.730), scale=(1.03, 0.98, 0.86), segs=20, rings=14, mat=m_hair)
    add_ring("omni_crown", (0, 0.016, 0.842), 0.238, 0.020, segs=16, rot=(0, 0, 0), mat=m_gold)
    add_crystal("omni_crest", (0, -0.234, 0.910), scale=(0.042, 0.022, 0.088), mat=m_prism)

    finalize_and_preview("omnimage", target_h=1.08, rim_color=(0.90, 0.35, 1.0))


if __name__ == "__main__":
    for fn in (sculpt_ice_mage, sculpt_electric_mage, sculpt_wind_mage, sculpt_necromancer, sculpt_rune_mage, sculpt_omnimage):
        fn()

