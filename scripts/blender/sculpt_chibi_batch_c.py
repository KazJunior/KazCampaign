"""
Bespoke Chibi Hero Sculptor — Batch C: 5 Ranged, Stealth & Performance Classes (100% from scratch in Blender 5.3)
13. sniper          (Sniper)
14. shinobi_ruptura (Shinobi da Ruptura)
15. bard            (Bardo)
16. cartomante      (Cartomante)
17. invocador       (Invocador)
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
    add_ring,
    add_ribbon,
    add_chibi_hood,
    finalize_and_preview,
)


def sculpt_sniper():
    clear_scene()
    m_skin  = make_mat("skin",       0xECC09C, roughness=0.60, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x121814, roughness=0.14)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_tac   = make_mat("tac_emr",    0x065F46, roughness=0.62, metallic=0.10)
    m_dark  = make_mat("tac_dark",   0x111827, roughness=0.64, metallic=0.18)
    m_gun   = make_mat("gunmetal",   0x334155, roughness=0.30, metallic=0.86)
    m_silv  = make_mat("barrel_slv", 0x94A3B8, roughness=0.26, metallic=0.86)
    m_laser = make_mat("laser_grn",  0x34D399, roughness=0.08, emission_hex=0x10B981, emission_strength=3.2)

    for sx in (-1, 1):
        lx = sx * 0.105
        add_sphere(f"boot_{sx}", r=0.066, loc=(lx, -0.025, 0.050), scale=(0.94, 1.28, 0.74), mat=m_dark)
        add_loft(f"leg_{sx}", [ring_ellipse((lx, 0, 0.06), 0.058, 0.062, 12), ring_ellipse((lx, 0, 0.24), 0.064, 0.066, 12)], mat=m_dark)

    add_loft("tunic", [
        ring_ellipse((0, 0, 0.17), 0.210, 0.188, 16),
        ring_ellipse((0, 0, 0.32), 0.200, 0.180, 16),
        ring_ellipse((0, 0, 0.46), 0.208, 0.185, 16),
        ring_ellipse((0, 0, 0.51), 0.162, 0.148, 16),
    ], mat=m_tac)
    add_loft("belt", [ring_ellipse((0, 0, 0.265), 0.208, 0.188, 16), ring_ellipse((0, 0, 0.315), 0.208, 0.188, 16)], mat=m_dark)
    add_box("buckle", (0.084, 0.040, 0.060), (0, -0.192, 0.290), bevel=0.010, mat=m_silv)
    add_loft("cloak", [ring_ellipse((0, 0.14, 0.49), 0.18, 0.04, 10), ring_ellipse((0, 0.22, 0.32), 0.24, 0.04, 10), ring_ellipse((0, 0.26, 0.16), 0.28, 0.038, 10)], mat=m_tac)

    # Braced Two-Handed Long-Barrel Sniper Rifle aimed straight forward (-Y)!
    r_hand = Vector((-0.14, -0.22, 0.38))
    l_hand = Vector(( 0.06, -0.34, 0.39))
    add_tube("arm_R", [(-0.18, 0, 0.45), (-0.24, -0.10, 0.40), (-0.16, -0.20, 0.38)], [0.062, 0.056, 0.052], mat=m_tac, n=12)
    add_sphere("glove_R", r=0.052, loc=r_hand, mat=m_dark)
    add_tube("arm_L", [( 0.18, 0, 0.45), ( 0.22, -0.18, 0.41), ( 0.08, -0.32, 0.39)], [0.062, 0.056, 0.052], mat=m_tac, n=12)
    add_sphere("glove_L", r=0.052, loc=l_hand, mat=m_dark)

    add_box("r_stock", (0.06, 0.26, 0.095), (-0.08, -0.12, 0.40), bevel=0.012, mat=m_dark)
    add_box("r_body",  (0.072, 0.36, 0.090), (-0.04, -0.36, 0.41), bevel=0.012, mat=m_gun)
    add_tube("r_barrel", [(-0.04, -0.52, 0.42), (-0.04, -0.92, 0.42)], [0.024, 0.020], mat=m_silv, n=10)
    add_box("r_muzzle", (0.052, 0.085, 0.052), (-0.04, -0.94, 0.42), bevel=0.008, mat=m_gun)
    add_tube("r_scope", [(-0.04, -0.24, 0.49), (-0.04, -0.48, 0.49)], [0.028, 0.034], mat=m_gun, n=10)
    add_crystal("r_slens", (-0.04, -0.50, 0.49), scale=(0.026, 0.016, 0.026), mat=m_laser)

    # Focused Masked Sniper Face with Glowing Green Tactical Monocle Visor + Hood!
    add_sphere("head", r=0.218, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_loft("tac_mask", [ring_ellipse((0, -0.01, 0.535), 0.210, 0.205, 16), ring_ellipse((0, -0.02, 0.665), 0.226, 0.218, 16)], mat=m_dark)
    add_sphere("eye_L", r=0.030, loc=(0.078, -0.198, 0.710), scale=(0.90, 0.55, 1.12), mat=m_eye)
    add_sphere("catch_L", r=0.010, loc=(0.070, -0.214, 0.720), mat=m_catch)
    # Glowing Green Targeting Monocle over right eye (-X)
    add_ring("monocle_rim", (-0.078, -0.210, 0.710), 0.048, 0.014, segs=12, mat=m_gun)
    add_sphere("monocle_lens", r=0.038, loc=(-0.078, -0.214, 0.710), scale=(1.0, 0.45, 1.0), mat=m_laser)
    add_chibi_hood("sniper_hood", head_z=0.695, mat_hood=m_tac, mat_trim=m_dark)

    finalize_and_preview("sniper", target_h=1.05, rim_color=(0.20, 1.0, 0.65))


def sculpt_shinobi_ruptura():
    clear_scene()
    m_obs  = make_mat("cyber_obs", 0x11131F, roughness=0.36, metallic=0.72)
    m_tit  = make_mat("titanium",  0x475569, roughness=0.28, metallic=0.86)
    m_suit = make_mat("suit_ind",  0x1E1B4B, roughness=0.58, metallic=0.16)
    m_mag  = make_mat("neon_mag",  0xEC4899, roughness=0.08, emission_hex=0xF43F5E, emission_strength=3.2)
    m_cyn  = make_mat("neon_cyn",  0x22D3EE, roughness=0.08, emission_hex=0x06B6D4, emission_strength=3.2)

    for sx in (-1, 1):
        lx = sx * 0.108
        add_sphere(f"boot_{sx}", r=0.066, loc=(lx, -0.025, 0.050), scale=(0.92, 1.28, 0.74), mat=m_obs)
        add_loft(f"shin_{sx}", [ring_ellipse((lx, 0, 0.06), 0.058, 0.062, 12), ring_ellipse((lx, 0, 0.24), 0.064, 0.066, 12)], mat=m_suit)
        add_crystal(f"knee_{sx}", (lx, -0.068, 0.16), scale=(0.026, 0.016, 0.032), mat=m_mag if sx < 0 else m_cyn)

    add_loft("armor", [
        ring_ellipse((0, 0, 0.19), 0.198, 0.180, 16),
        ring_ellipse((0, 0, 0.34), 0.212, 0.192, 16),
        ring_ellipse((0, 0, 0.47), 0.220, 0.195, 16),
        ring_ellipse((0, 0, 0.52), 0.165, 0.150, 16),
    ], mat=m_obs)
    # Crossed X-Rift Core on chest (Magenta + Cyan!)
    add_box("xr_1", (0.14, 0.03, 0.024), (0, -0.205, 0.39), rot=(0, 0.78, 0), bevel=0.004, mat=m_mag)
    add_box("xr_2", (0.14, 0.03, 0.024), (0, -0.205, 0.39), rot=(0, -0.78, 0), bevel=0.004, mat=m_cyn)
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.100, loc=(sx * 0.220, 0, 0.48), scale=(1.1, 1.0, 0.78), mat=m_obs)
        add_crystal(f"pspk_{sx}", (sx * 0.27, 0, 0.54), scale=(0.024, 0.022, 0.070), rot=(0, sx * 0.55, 0), mat=m_cyn if sx > 0 else m_mag)

    # Billowing Cyber-Glitch Scarf & Floating 0-FPS Chromatic Pixel Shards
    add_ribbon("g_scarf", [(0, 0.16, 0.50), (0.12, 0.34, 0.48), (0.24, 0.50, 0.38)], [0.13, 0.10, 0.03], 0.022, mat=m_mag, side_vec=(0, 0, 1))
    for i, (px, py, pz, m) in enumerate([(-0.36, 0.14, 0.88, m_cyn), (0.38, 0.12, 0.78, m_mag), (0.30, 0.24, 0.54, m_cyn)]):
        add_box(f"gpix_{i}", (0.062, 0.062, 0.062), (px, py, pz), rot=(0.4 * i, 0.5, 0.3), bevel=0.005, mat=m, smooth=False)

    # Dual Neon Glitch Blades (Magenta Right + Cyan Left!)
    r_hand = Vector((-0.285, -0.155, 0.375))
    l_hand = Vector(( 0.285, -0.175, 0.405))
    add_tube("arm_R", [(-0.185, 0, 0.46), (-0.255, -0.075, 0.41), (-0.278, -0.135, 0.38)], [0.062, 0.056, 0.052], mat=m_obs, n=12)
    add_sphere("gaunt_R", r=0.054, loc=r_hand, mat=m_tit)
    add_tube("arm_L", [( 0.185, 0, 0.46), ( 0.255, -0.085, 0.43), ( 0.278, -0.155, 0.408)], [0.062, 0.056, 0.052], mat=m_obs, n=12)
    add_sphere("gaunt_L", r=0.054, loc=l_hand, mat=m_tit)

    add_tube("gbl_R", [r_hand, r_hand + Vector((-0.26, -0.34, -0.16))], [0.028, 0.006], mat=m_mag, n=6, smooth=False)
    add_tube("gbl_L", [l_hand, l_hand + Vector(( 0.24, -0.34,  0.22))], [0.028, 0.006], mat=m_cyn, n=6, smooth=False)

    # Cyber-Shinobi Chibi Helmet with Blazing Neon Magenta Visor & Swept Cyan V-Crest!
    add_sphere("chelm", r=0.228, loc=(0, 0, 0.700), scale=(1.04, 1.00, 0.94), segs=20, rings=14, mat=m_obs)
    add_box("cvisor", (0.28, 0.08, 0.062), (0, -0.208, 0.715), bevel=0.012, mat=m_mag, smooth=False)
    add_box("cjaw", (0.24, 0.09, 0.085), (0, -0.190, 0.615), bevel=0.018, mat=m_tit)
    for sx in (-1, 1):
        add_ribbon(f"vcrest_{sx}", [(0, -0.22, 0.80), (sx * 0.16, -0.20, 0.90), (sx * 0.24, -0.14, 1.02)], [0.042, 0.034, 0.010], 0.018, mat=m_cyn, side_vec=(0, 1, 0), smooth=False)
    add_ring("ghalo", (0, 0.20, 0.82), 0.28, 0.016, segs=8, mat=m_mag, smooth=False)

    finalize_and_preview("shinobi_ruptura", target_h=1.08, rim_color=(1.0, 0.20, 0.65))


def sculpt_bard():
    clear_scene()
    m_skin  = make_mat("skin",       0xF6D0B4, roughness=0.58, metallic=0.0)
    m_blush = make_mat("blush",      0xF49797, roughness=0.65)
    m_eye   = make_mat("eye_dark",   0x1C141A, roughness=0.14)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair  = make_mat("hair_chst",  0x9A3412, roughness=0.62)
    m_mag   = make_mat("bard_mag",   0xDB2777, roughness=0.48, metallic=0.12)
    m_plum  = make_mat("bard_plum",  0x4C1D95, roughness=0.56)
    m_gold  = make_mat("bard_gold",  0xF59E0B, roughness=0.25, metallic=0.88)
    m_wood  = make_mat("lute_wood",  0xB45309, roughness=0.55)
    m_note  = make_mat("note_glow",  0xFDE047, roughness=0.10, emission_hex=0xFACC15, emission_strength=3.0)

    for sx in (-1, 1):
        lx = sx * 0.102
        add_sphere(f"boot_{sx}", r=0.062, loc=(lx, -0.025, 0.048), scale=(0.92, 1.25, 0.74), mat=m_plum)
        add_loft(f"leg_{sx}", [ring_ellipse((lx, 0, 0.06), 0.054, 0.058, 12), ring_ellipse((lx, 0, 0.24), 0.060, 0.062, 12)], mat=m_plum)

    add_loft("doublet", [
        ring_ellipse((0, 0, 0.17), 0.205, 0.185, 16),
        ring_ellipse((0, 0, 0.32), 0.195, 0.178, 16),
        ring_ellipse((0, 0, 0.46), 0.202, 0.182, 16),
        ring_ellipse((0, 0, 0.51), 0.158, 0.145, 16),
    ], mat=m_mag)
    add_loft("belt", [ring_ellipse((0, 0, 0.265), 0.204, 0.186, 16), ring_ellipse((0, 0, 0.312), 0.204, 0.186, 16)], mat=m_gold)
    # Jaunty Asymmetric Half-Cape on left shoulder (+X, +Y)
    add_ribbon("half_cape", [(0.14, 0.14, 0.49), (0.24, 0.24, 0.34), (0.32, 0.34, 0.16)], [0.22, 0.28, 0.32], 0.024, mat=m_plum, side_vec=(1, 0.4, 0))

    # Arms strumming a cute chunky Wooden Fantasy Lute across chest!
    r_hand = Vector((-0.10, -0.25, 0.36))
    l_hand = Vector(( 0.20, -0.24, 0.43))
    add_tube("arm_R", [(-0.18, 0, 0.45), (-0.23, -0.14, 0.40), (-0.12, -0.24, 0.36)], [0.060, 0.054, 0.050], mat=m_mag, n=12)
    add_sphere("hand_R", r=0.050, loc=r_hand, mat=m_skin)
    add_tube("arm_L", [( 0.18, 0, 0.45), ( 0.25, -0.12, 0.43), ( 0.21, -0.22, 0.43)], [0.060, 0.054, 0.050], mat=m_mag, n=12)
    add_sphere("hand_L", r=0.050, loc=l_hand, mat=m_skin)

    add_sphere("lute_body", r=0.145, loc=(-0.05, -0.24, 0.36), scale=(1.05, 0.48, 1.15), rot=(0, -0.45, 0), mat=m_wood)
    add_sphere("lute_hole", r=0.042, loc=(-0.05, -0.305, 0.36), scale=(1.0, 0.3, 1.0), mat=m_plum)
    add_tube("lute_neck", [(0.02, -0.25, 0.39), (0.30, -0.25, 0.50)], [0.028, 0.022], mat=m_gold, n=8)
    for i, (nx, ny, nz) in enumerate([(-0.34, -0.08, 0.78), (0.36, -0.06, 0.86)]):
        add_crystal(f"note_{i}", (nx, ny, nz), scale=(0.042, 0.024, 0.064), mat=m_note)

    # Cheerful Chibi Minstrel Face + Wide-Brimmed Feathered Cavalier Hat!
    add_sphere("head", r=0.218, loc=(0, 0, 0.690), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.026, loc=(0, -0.214, 0.664), scale=(1.05, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.196, 0.698), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"catch_{sx}", r=0.011, loc=(sx * 0.070, -0.212, 0.710), mat=m_catch)
        add_sphere(f"blush_{sx}", r=0.028, loc=(sx * 0.115, -0.186, 0.658), scale=(1.15, 0.35, 0.65), mat=m_blush)
        add_box(f"brow_{sx}", (0.062, 0.022, 0.016), (sx * 0.078, -0.200, 0.744), rot=(0, sx * 0.10, 0), bevel=0.005, mat=m_hair)
    add_sphere("hair_cap", r=0.230, loc=(0, 0.022, 0.728), scale=(1.03, 0.99, 0.86), segs=18, rings=12, mat=m_hair)
    # Wide-brimmed Cavalier Hat tilted jauntily + Sweeping Golden Feather Plume!
    add_loft("cav_hat", [
        ring_ellipse((0, 0, 0.815), 0.38, 0.35, 18, rot=(0.06, 0.14, 0), wave_amp=0.06, wave_freq=4),
        ring_ellipse((0, 0, 0.848), 0.37, 0.34, 18, rot=(0.06, 0.14, 0), wave_amp=0.06, wave_freq=4),
        ring_ellipse((0, 0, 0.865), 0.20, 0.19, 18, rot=(0.06, 0.14, 0)),
        ring_ellipse((0.02, 0, 1.000), 0.16, 0.16, 18, rot=(0.06, 0.14, 0)),
    ], mat=m_mag)
    add_ring("hat_band", (0.01, 0, 0.88), 0.202, 0.020, segs=18, rot=(0.06, 0.14, 0), mat=m_gold)
    add_ribbon("hat_feather", [(0.18, 0.0, 0.90), (0.34, 0.08, 1.04), (0.42, 0.18, 1.18)], [0.065, 0.085, 0.020], 0.020, mat=m_note, side_vec=(0, 1, 0))

    finalize_and_preview("bard", target_h=1.08, rim_color=(1.0, 0.35, 0.78))


def sculpt_cartomante():
    clear_scene()
    m_skin   = make_mat("skin",       0xF5CBB0, roughness=0.58, metallic=0.0)
    m_eye    = make_mat("eye_dark",   0x181028, roughness=0.14)
    m_iris   = make_mat("eye_vio",    0xC4B5FD, roughness=0.10, emission_hex=0x8B5CF6, emission_strength=2.0)
    m_catch  = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair   = make_mat("hair_lav",   0xA78BFA, roughness=0.50)
    m_violet = make_mat("tarot_vio",  0x5B21B6, roughness=0.48, metallic=0.16)
    m_mid    = make_mat("midnight",   0x1E1B4B, roughness=0.56, metallic=0.18)
    m_gold   = make_mat("fate_gold",  0xF59E0B, roughness=0.24, metallic=0.90)
    m_card   = make_mat("card_ivory", 0xFEF3C7, roughness=0.35)
    m_glow   = make_mat("arc_glow",   0xC4B5FD, roughness=0.10, emission_hex=0x8B5CF6, emission_strength=3.0)

    for sx in (-1, 1):
        add_sphere(f"shoe_{sx}", r=0.055, loc=(sx * 0.10, -0.048, 0.042), scale=(0.95, 1.25, 0.72), mat=m_mid)
    add_loft("gown", [
        ring_ellipse((0, 0, 0.045), 0.260, 0.235, 18),
        ring_ellipse((0, 0, 0.200), 0.215, 0.195, 18),
        ring_ellipse((0, 0, 0.360), 0.192, 0.175, 18),
        ring_ellipse((0, 0, 0.505), 0.158, 0.146, 18),
    ], mat=m_violet)
    add_ring("gown_hem", (0, 0, 0.055), 0.258, 0.016, segs=18, rot=(0, 0, 0), mat=m_gold)
    add_loft("belt", [ring_ellipse((0, 0, 0.285), 0.204, 0.186, 16), ring_ellipse((0, 0, 0.330), 0.204, 0.186, 16)], mat=m_gold)
    add_loft("mantle", [ring_ellipse((0, 0.01, 0.39), 0.238, 0.212, 18), ring_ellipse((0, 0, 0.49), 0.178, 0.162, 18), ring_ellipse((0, 0, 0.52), 0.145, 0.136, 18)], mat=m_mid)

    # Graceful Open Hands conducting a Floating Arc of 5 Glowing Tarot Cards cleanly in front!
    r_hand = Vector((-0.26, -0.18, 0.41))
    l_hand = Vector(( 0.26, -0.18, 0.41))
    add_tube("arm_R", [(-0.18, 0, 0.46), (-0.24, -0.09, 0.43), (-0.26, -0.16, 0.41)], [0.060, 0.058, 0.062], mat=m_violet, n=12)
    add_sphere("hand_R", r=0.050, loc=r_hand, mat=m_skin)
    add_tube("arm_L", [( 0.18, 0, 0.46), ( 0.24, -0.09, 0.43), ( 0.26, -0.16, 0.41)], [0.060, 0.058, 0.062], mat=m_violet, n=12)
    add_sphere("hand_L", r=0.050, loc=l_hand, mat=m_skin)

    for k in range(5):
        a = -0.88 + k * (1.76 / 4)
        cx = math.sin(a) * 0.40
        cy = -0.18 - math.cos(a) * 0.20
        cz = 0.38 + math.cos(a) * 0.10
        add_box(f"tcard_b_{k}", (0.095, 0.016, 0.148), (cx, cy, cz), rot=(0.12, 0, -a * 0.7), bevel=0.004, mat=m_gold, smooth=False)
        add_box(f"tcard_f_{k}", (0.072, 0.020, 0.120), (cx, cy, cz), rot=(0.12, 0, -a * 0.7), bevel=0.002, mat=m_glow if k % 2 == 0 else m_card, smooth=False)

    # Mystic Chibi Seer Face, Lavender Bob Hair & Crescent-Moon Witch Hat!
    add_sphere("head", r=0.218, loc=(0, 0, 0.690), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.026, loc=(0, -0.214, 0.664), scale=(1.05, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.196, 0.698), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.017, loc=(sx * 0.078, -0.209, 0.686), scale=(0.9, 0.4, 0.8), mat=m_iris)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.710), mat=m_catch)
        add_box(f"brow_{sx}", (0.062, 0.022, 0.016), (sx * 0.078, -0.200, 0.744), rot=(0, sx * 0.08, 0), bevel=0.005, mat=m_violet)
    add_sphere("hair_cap", r=0.230, loc=(0, 0.020, 0.728), scale=(1.03, 0.99, 0.86), segs=18, rings=12, mat=m_hair)
    for sx in (-1, 1):
        add_tube(f"lav_lock_{sx}", [(sx * 0.195, -0.04, 0.73), (sx * 0.205, -0.06, 0.58)], [0.052, 0.034], mat=m_hair, n=8)
    # Wide Crescent-Moon Witch Hat
    add_loft("what_brim", [
        ring_ellipse((0, 0, 0.815), 0.39, 0.37, 18, wave_amp=0.04, wave_freq=5),
        ring_ellipse((0, 0, 0.848), 0.38, 0.36, 18, wave_amp=0.04, wave_freq=5),
        ring_ellipse((0, 0, 0.865), 0.20, 0.19, 18),
    ], mat=m_violet)
    add_ring("what_band", (0, 0, 0.88), 0.204, 0.022, segs=18, rot=(0, 0, 0), mat=m_gold)
    add_crystal("what_moon", (0, -0.222, 0.91), scale=(0.045, 0.018, 0.062), mat=m_gold)
    add_loft("what_cone", [
        ring_ellipse(( 0.00, 0.00, 0.90), 0.195, 0.188, 16),
        ring_ellipse((-0.05, 0.03, 1.04), 0.128, 0.125, 16, rot=(0.12, -0.20, 0)),
        ring_ellipse((-0.14, 0.08, 1.15), 0.062, 0.062, 16, rot=(0.24, -0.42, 0)),
        ring_ellipse((-0.22, 0.14, 1.20), 0.012, 0.012, 16, rot=(0.35, -0.60, 0)),
    ], mat=m_violet)

    finalize_and_preview("cartomante", target_h=1.08, rim_color=(0.68, 0.38, 1.0))


def sculpt_invocador():
    clear_scene()
    m_skin  = make_mat("skin",       0xF2C6A0, roughness=0.60, metallic=0.0)
    m_eye   = make_mat("eye_dark",   0x101A16, roughness=0.14)
    m_iris  = make_mat("eye_ast",    0x34D399, roughness=0.10, emission_hex=0x10B981, emission_strength=2.0)
    m_catch = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_emr   = make_mat("sum_emr",    0x047857, roughness=0.54, metallic=0.12)
    m_slate = make_mat("sum_slate",  0x1E293B, roughness=0.52, metallic=0.28)
    m_gold  = make_mat("sum_gold",   0xF59E0B, roughness=0.25, metallic=0.88)
    m_ast   = make_mat("astral_glw", 0x34D399, roughness=0.10, emission_hex=0x10B981, emission_strength=3.0)

    for sx in (-1, 1):
        add_sphere(f"shoe_{sx}", r=0.056, loc=(sx * 0.10, -0.048, 0.042), scale=(0.95, 1.25, 0.72), mat=m_slate)
    add_loft("robe", [
        ring_ellipse((0, 0, 0.045), 0.252, 0.228, 18),
        ring_ellipse((0, 0, 0.200), 0.218, 0.196, 18),
        ring_ellipse((0, 0, 0.360), 0.196, 0.178, 18),
        ring_ellipse((0, 0, 0.505), 0.162, 0.148, 18),
    ], mat=m_emr)
    add_ring("robe_hem", (0, 0, 0.055), 0.250, 0.016, segs=18, rot=(0, 0, 0), mat=m_gold)
    add_loft("belt", [ring_ellipse((0, 0, 0.285), 0.208, 0.190, 16), ring_ellipse((0, 0, 0.335), 0.208, 0.190, 16)], mat=m_slate)
    add_box("buckle", (0.088, 0.040, 0.064), (0, -0.195, 0.310), bevel=0.010, mat=m_gold)
    add_loft("mantle", [ring_ellipse((0, 0.01, 0.39), 0.242, 0.215, 18), ring_ellipse((0, 0, 0.49), 0.180, 0.165, 18), ring_ellipse((0, 0, 0.52), 0.146, 0.138, 18)], mat=m_slate)

    # Arms + Summoning Staff + Gilded Grimoire
    r_hand = Vector((-0.278, -0.145, 0.375))
    l_hand = Vector(( 0.268, -0.165, 0.400))
    add_tube("arm_R", [(-0.182, 0, 0.46), (-0.248, -0.068, 0.41), (-0.270, -0.125, 0.38)], [0.064, 0.062, 0.066], mat=m_emr, n=12)
    add_sphere("hand_R", r=0.052, loc=r_hand, mat=m_skin)
    add_tube("arm_L", [( 0.182, 0, 0.46), ( 0.242, -0.075, 0.42), ( 0.260, -0.145, 0.40)], [0.064, 0.062, 0.066], mat=m_emr, n=12)
    add_sphere("hand_L", r=0.052, loc=l_hand, mat=m_skin)

    add_tube("sum_staff", [(-0.290, -0.148, 0.005), (-0.278, -0.145, 0.375), (-0.290, -0.148, 0.94)], [0.024, 0.024, 0.026], mat=m_slate, n=10)
    add_ring("sst_ring", (-0.290, -0.148, 1.05), 0.095, 0.016, segs=12, mat=m_gold)
    add_crystal("sst_gem", (-0.290, -0.148, 1.05), scale=(0.052, 0.052, 0.092), mat=m_ast)

    # Gilded Summoning Grimoire in left hand
    bc = l_hand + Vector((0.02, -0.04, 0.05))
    add_box("s_book", (0.14, 0.055, 0.18), bc, rot=(0.25, -0.25, 0.20), bevel=0.010, mat=m_gold)
    add_crystal("s_seal", bc + Vector((-0.005, -0.032, 0.005)), scale=(0.038, 0.016, 0.052), mat=m_ast)

    # Super Cute Floating Astral Wolf-Spirit Head in Golden Portal Ring behind left shoulder (+X, +Y)!
    wc = Vector((0.36, 0.14, 0.86))
    add_ring("wolf_portal", wc, 0.19, 0.016, segs=12, rot=(math.pi * 0.5, 0, -0.35), mat=m_gold)
    add_sphere("wolf_head", r=0.095, loc=wc + Vector((0, -0.02, 0)), scale=(0.95, 1.15, 0.95), mat=m_ast, smooth=False)
    add_sphere("wolf_snout", r=0.052, loc=wc + Vector((0, -0.11, -0.02)), scale=(0.85, 1.15, 0.75), mat=m_ast, smooth=False)
    for sx in (-1, 1):
        add_crystal(f"w_ear_{sx}", wc + Vector((sx * 0.062, 0.0, 0.11)), scale=(0.028, 0.022, 0.068), mat=m_ast)

    # Hooded Chibi Beast-Caller Head
    add_sphere("head", r=0.218, loc=(0, 0, 0.695), scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    add_sphere("nose", r=0.028, loc=(0, -0.214, 0.668), scale=(1.08, 0.85, 0.80), mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.196, 0.702), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.017, loc=(sx * 0.078, -0.209, 0.690), scale=(0.9, 0.4, 0.8), mat=m_iris)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.212, 0.714), mat=m_catch)
    add_chibi_hood("sum_hood", head_z=0.695, mat_hood=m_emr, mat_trim=m_gold)

    finalize_and_preview("invocador", target_h=1.08, rim_color=(0.20, 1.0, 0.70))


if __name__ == "__main__":
    for fn in (sculpt_sniper, sculpt_shinobi_ruptura, sculpt_bard, sculpt_cartomante, sculpt_invocador):
        fn()

