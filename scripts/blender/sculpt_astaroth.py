"""
Redesigned Imposing Boss Sculpt: Astaroth, Soberano do Abismo (astaroth_boss.glb)
Built 100% from scratch in Blender 5.3 with a commanding Demon-King Sovereign silhouette:
- Towering obsidian-indigo & burnished sovereign-gold faceted plate armor
- Exposed pulsing Abyssal Singularity Chest Core caged by dark-gold ribs
- Royal 5-spire Sovereign Crown + 4 sweeping demonic horns + blazing crimson-violet tri-eyes
- Colossal 4-winged Demon-Lord wings (2 towering upper wings + 2 lower blade-wings) with glowing abyssal membranes
- Two floating armored "Braços Cardinais" (spectral abyssal claws) emerging from rifts behind his shoulders
- Right hand: Colossal Split-Blade "Lâmina do Cataclismo" greatsword with gold crossguard & blazing energy core
- Left hand: Commanding sovereign grasp channeling a floating Abyssal Singularity Orb
- Sweeping royal crimson-lined obsidian war-mantle & grounded obsidian rift vortex base
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from chibi_sculpt_utils import (
    MODELS_DIR,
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
)

OUT_GLB = os.path.join(MODELS_DIR, "astaroth_boss.glb")
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\3151d50f-6b9a-4e8f-86c9-08df17789699\scratch"


def add_cone(name, r1, r2, height, loc, rot=(0, 0, 0), segs=6, mat=None, smooth=False):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=height)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=smooth)


def add_curved_horn(name, pts, rads, mat):
    return add_tube(name, pts, rads, mat=mat, n=8, smooth=False)


def add_claw_hand(name, wrist, forward_dir, scale, mat_armor, mat_claw, mat_glow):
    """Sculpts a menacing 4-fingered armored demonic claw."""
    w = Vector(wrist)
    f = Vector(forward_dir).normalized()
    up = Vector((0, 0, 1))
    rt = f.cross(up)
    if rt.length < 1e-4:
        rt = Vector((1, 0, 0))
    else:
        rt.normalize()
    up = rt.cross(f).normalized()

    # Armored palm
    add_sphere(f"{name}_palm", r=0.075 * scale, loc=w + f * (0.06 * scale), scale=(1.1, 1.0, 0.72), segs=10, rings=8, mat=mat_armor, smooth=False)
    add_crystal(f"{name}_core", w + f * (0.06 * scale) - up * (0.03 * scale), scale=(0.028 * scale, 0.028 * scale, 0.036 * scale), mat=mat_glow)

    # 3 long curved claws + thumb
    for i, ang in enumerate((-0.42, 0.0, 0.42)):
        side_v = rt * math.sin(ang) + f * math.cos(ang)
        p0 = w + f * (0.09 * scale) + rt * (ang * 0.11 * scale)
        p1 = p0 + side_v * (0.11 * scale) + up * (0.04 * scale)
        p2 = p1 + side_v * (0.09 * scale) - up * (0.06 * scale)
        add_tube(f"{name}_claw_{i}", [p0, p1, p2], [0.020 * scale, 0.015 * scale, 0.004 * scale], mat=mat_claw, n=6, smooth=False)

    # Opposing thumb claw
    t0 = w + f * (0.05 * scale) - rt * (0.07 * scale) - up * (0.02 * scale)
    t1 = t0 + (f * 0.7 - rt * 0.6) * (0.09 * scale) - up * (0.02 * scale)
    t2 = t1 + (f * 0.5 + rt * 0.4) * (0.06 * scale)
    add_tube(f"{name}_thumb", [t0, t1, t2], [0.018 * scale, 0.013 * scale, 0.004 * scale], mat=mat_claw, n=6, smooth=False)


def build_astaroth():
    clear_scene()

    # Rich Sovereign Boss Palette: Obsidian Plate + Burnished Royal Gold + Crimson-Plum Mantle + Blazing Violet/Crimson Abyss
    m_obs     = make_mat("ast_obsidian", 0x131022, roughness=0.34, metallic=0.74)
    m_plate   = make_mat("ast_plate",    0x241D3D, roughness=0.38, metallic=0.68)
    m_gold    = make_mat("ast_gold",     0xD99B26, roughness=0.24, metallic=0.92)
    m_gold_dk = make_mat("ast_gold_dk",  0x8C5E14, roughness=0.32, metallic=0.86)
    m_cloak   = make_mat("ast_cloak",    0x1B0C29, roughness=0.68, metallic=0.10)
    m_lining  = make_mat("ast_crimson",  0x7F1D3A, roughness=0.55, metallic=0.14)
    m_horn    = make_mat("ast_horn",     0x1E162B, roughness=0.40, metallic=0.35)
    m_violet  = make_mat("ast_violet",   0xA855F7, roughness=0.10, metallic=0.10, emission_hex=0x9333EA, emission_strength=3.4)
    m_magenta = make_mat("ast_magenta",  0xFB7185, roughness=0.08, metallic=0.08, emission_hex=0xF43F5E, emission_strength=3.8)
    m_rift    = make_mat("ast_rift",     0x6D28D9, roughness=0.16, metallic=0.12, emission_hex=0x7C3AED, emission_strength=2.2)

    # =========================================================================
    # 1. ABYSSAL RIFT BASE & POWERFUL ARMORED LEGS (WIDE SOVEREIGN STANCE)
    # =========================================================================
    # Cracked obsidian vortex ring at feet (low profile so it anchors him imposingly)
    add_loft("rift_base", [
        ring_ellipse((0, 0, 0.00), 0.56, 0.52, 16, wave_amp=0.08, wave_freq=6),
        ring_ellipse((0, 0, 0.06), 0.44, 0.40, 16, wave_amp=0.06, wave_freq=6),
    ], mat=m_obs, smooth=False)
    for k in range(6):
        a = k * math.pi / 3.0 + 0.25
        add_crystal(
            f"base_shard_{k}",
            (math.cos(a) * 0.46, math.sin(a) * 0.42, 0.09),
            scale=(0.036, 0.036, 0.11 + (k % 2) * 0.05),
            rot=(math.sin(a) * 0.22, -math.cos(a) * 0.22, a),
            mat=m_violet if k % 2 == 0 else m_obs,
        )

    for sx in (-1, 1):
        lx = sx * 0.195
        # Spiked Sabaton armored boots
        add_box(f"sabaton_{sx}", (0.145, 0.24, 0.11), (lx, -0.055, 0.075), bevel=0.018, mat=m_obs, smooth=False)
        add_cone(f"toe_spike_{sx}", 0.032, 0.0, 0.10, (lx, -0.20, 0.065), rot=(math.pi * 0.52, 0, 0), segs=5, mat=m_gold)
        # Flared faceted greaves + gold shin ridge
        add_loft(f"greave_{sx}", [
            ring_ellipse((lx, -0.01, 0.11), 0.088, 0.096, 10),
            ring_ellipse((lx * 1.04, 0.0, 0.34), 0.108, 0.115, 10),
        ], mat=m_plate, smooth=False)
        add_box(f"shin_ridge_{sx}", (0.036, 0.045, 0.24), (lx, -0.102, 0.24), bevel=0.008, mat=m_gold, smooth=False)
        # Sharp horned knee-guard
        add_crystal(f"knee_{sx}", (lx, -0.118, 0.38), scale=(0.058, 0.042, 0.095), mat=m_gold)
        # Heavy armored thighs
        add_loft(f"thigh_{sx}", [
            ring_ellipse((lx * 1.02, 0.0, 0.36), 0.102, 0.106, 10),
            ring_ellipse((lx * 0.88, 0.0, 0.58), 0.116, 0.118, 10),
        ], mat=m_obs, smooth=False)

    # =========================================================================
    # 2. SOVEREIGN CUIRASS, PULSING ABYSSAL CORE & ROYAL TASSETS
    # =========================================================================
    # Waist + Royal Tasset Armor Skirt + Front Crimson-Gold Tabard
    add_loft("waist", [
        ring_ellipse((0, 0, 0.54), 0.215, 0.185, 12),
        ring_ellipse((0, 0, 0.68), 0.235, 0.198, 12),
    ], mat=m_obs, smooth=False)
    add_box("belt_buckle", (0.14, 0.065, 0.11), (0, -0.205, 0.62), bevel=0.014, mat=m_gold, smooth=False)
    add_crystal("belt_gem", (0, -0.242, 0.62), scale=(0.032, 0.022, 0.048), mat=m_magenta)
    # Front sovereign banner tabard
    add_ribbon("front_tabard", [(0, -0.20, 0.58), (0, -0.22, 0.38), (0, -0.23, 0.18)], [0.16, 0.19, 0.12], 0.022, mat=m_lining, smooth=False)
    add_ribbon("front_tabard_trim", [(0, -0.212, 0.56), (0, -0.232, 0.38), (0, -0.242, 0.21)], [0.04, 0.04, 0.02], 0.012, mat=m_gold, smooth=False)
    # Armored side tasset plates with gold trim
    for sx in (-1, 1):
        add_box(f"tasset_{sx}", (0.12, 0.22, 0.24), (sx * 0.26, 0.0, 0.48), rot=(0, sx * -0.22, 0), bevel=0.016, mat=m_plate, smooth=False)
        add_box(f"tasset_tr_{sx}", (0.128, 0.228, 0.032), (sx * 0.275, 0.0, 0.38), rot=(0, sx * -0.22, 0), bevel=0.006, mat=m_gold, smooth=False)

    # Broad V-Tapered Sovereign Torso / Cuirass
    add_loft("cuirass", [
        ring_ellipse((0, 0, 0.66), 0.228, 0.192, 12),
        ring_ellipse((0, 0, 0.88), 0.310, 0.235, 12),
        ring_ellipse((0, 0, 1.06), 0.345, 0.245, 12),
        ring_ellipse((0, 0, 1.15), 0.245, 0.190, 12),
    ], mat=m_obs, smooth=False)

    # Exposed Pulsing Abyssal Singularity Core in chest + Gold Ribcage Frame!
    add_sphere("chest_core", r=0.088, loc=(0, -0.222, 0.92), scale=(1.0, 0.65, 1.15), segs=12, rings=10, mat=m_magenta, smooth=False)
    add_ring("chest_core_ring", (0, -0.238, 0.92), 0.112, 0.018, segs=12, mat=m_gold)
    for sx in (-1, 1):
        for rz, ang in ((0.84, 0.22), (0.94, 0.0), (1.03, -0.22)):
            add_box(f"rib_{sx}_{int(rz*100)}", (0.14, 0.042, 0.026), (sx * 0.16, -0.215, rz), rot=(0, sx * ang, sx * 0.25), bevel=0.006, mat=m_gold, smooth=False)

    # High Cathedral Armored Collar framing his head
    add_loft("gorget", [
        ring_ellipse((0, 0.02, 1.10), 0.235, 0.205, 12),
        ring_ellipse((0, 0.06, 1.26), 0.275, 0.225, 12),
    ], mat=m_plate, cap_end=False, smooth=False)
    for sx in (-1, 1):
        add_cone(f"collar_spire_{sx}", 0.040, 0.0, 0.22, (sx * 0.22, 0.10, 1.32), rot=(-0.22, sx * 0.28, 0), segs=5, mat=m_gold)

    # =========================================================================
    # 3. TOWERING CATHEDRAL PAULDRONS (MULTI-TIERED OBSIDIAN & GOLD)
    # =========================================================================
    for sx in (-1, 1):
        px = sx * 0.38
        # Lower pauldron tier
        add_box(f"pauld_lo_{sx}", (0.24, 0.26, 0.16), (px, 0.0, 1.04), rot=(0, sx * -0.24, 0), bevel=0.022, mat=m_plate, smooth=False)
        # Upper spiked cathedral tier
        add_box(f"pauld_hi_{sx}", (0.26, 0.24, 0.15), (px * 1.04, 0.0, 1.15), rot=(0, sx * -0.35, 0), bevel=0.022, mat=m_obs, smooth=False)
        add_box(f"pauld_gold_{sx}", (0.275, 0.255, 0.036), (px * 1.05, 0.0, 1.18), rot=(0, sx * -0.35, 0), bevel=0.008, mat=m_gold, smooth=False)
        # Towering outer pauldron spikes + violet rift crystal
        add_cone(f"pauld_spk1_{sx}", 0.048, 0.0, 0.28, (sx * 0.50, 0.0, 1.26), rot=(0, sx * 0.42, 0), segs=5, mat=m_gold)
        add_cone(f"pauld_spk2_{sx}", 0.038, 0.0, 0.20, (sx * 0.44, 0.08, 1.24), rot=(-0.25, sx * 0.30, 0), segs=5, mat=m_obs)
        add_crystal(f"pauld_gem_{sx}", (sx * 0.41, -0.12, 1.12), scale=(0.035, 0.026, 0.065), mat=m_violet)

    # =========================================================================
    # 4. CROWNED SOVEREIGN DEMON-KING HELM & 4 SWEEPING HORNS
    # =========================================================================
    # Faceted angular abyssal helm
    add_sphere("helm_head", r=0.165, loc=(0, -0.01, 1.26), scale=(0.94, 1.06, 1.12), segs=12, rings=10, mat=m_obs, smooth=False)
    add_box("helm_jaw", (0.18, 0.18, 0.12), (0, -0.055, 1.17), bevel=0.022, mat=m_plate, smooth=False)
    add_box("helm_crest", (0.045, 0.24, 0.10), (0, 0.01, 1.41), bevel=0.010, mat=m_gold, smooth=False)
    # Blazing Crimson-Violet Tri-Slit Demonic Eyes
    for sx in (-1, 1):
        add_box(f"eye_slit_{sx}", (0.068, 0.028, 0.022), (sx * 0.060, -0.168, 1.265), rot=(0, sx * -0.25, 0), bevel=0.004, mat=m_magenta, smooth=False)
    add_crystal("third_eye", (0, -0.172, 1.325), scale=(0.018, 0.016, 0.034), mat=m_violet)

    # Royal 5-Spire Sovereign Crown of the Abyss!
    add_loft("crown_band", [
        ring_ellipse((0, -0.01, 1.355), 0.175, 0.185, 14),
        ring_ellipse((0, -0.01, 1.395), 0.182, 0.192, 14),
    ], mat=m_gold, cap_start=False, cap_end=False, smooth=False)
    for k, (ang, h_sp) in enumerate([(-0.95, 0.15), (-0.48, 0.19), (0.0, 0.26), (0.48, 0.19), (0.95, 0.15)]):
        cx = math.sin(ang) * 0.175
        cy = -math.cos(ang) * 0.185 - 0.01
        add_cone(f"crown_spire_{k}", 0.026, 0.0, h_sp, (cx, cy, 1.39 + h_sp * 0.45), rot=(-0.18 * math.cos(ang), 0.18 * math.sin(ang), 0), segs=4, mat=m_gold)

    # 4 Colossal Sweeping Sovereign Horns (2 huge outer curved horns + 2 inner upward horns)
    for sx in (-1, 1):
        add_curved_horn(
            f"horn_outer_{sx}",
            [
                (sx * 0.14, 0.01, 1.34),
                (sx * 0.28, 0.05, 1.44),
                (sx * 0.39, 0.02, 1.59),
                (sx * 0.34, -0.08, 1.76),
            ],
            [0.052, 0.042, 0.028, 0.008],
            mat=m_horn,
        )
        # Gold horn rings
        add_ring(f"horn_ring_{sx}", (sx * 0.28, 0.05, 1.44), 0.046, 0.010, segs=10, rot=(0.4, sx * 0.6, 0), mat=m_gold)
        # Secondary inner jagged horns
        add_curved_horn(
            f"horn_inner_{sx}",
            [
                (sx * 0.10, 0.05, 1.38),
                (sx * 0.17, 0.11, 1.52),
                (sx * 0.15, 0.14, 1.66),
            ],
            [0.032, 0.022, 0.006],
            mat=m_violet,
        )

    # =========================================================================
    # 5. COLOSSAL 4-WINGED DEMON-LORD WINGS (IMPOSING BOSS SILHOUETTE!)
    # =========================================================================
    for sx in (-1, 1):
        # Upper Towering Wing Spar (Obsidian + Gold joints)
        w0 = (sx * 0.14, 0.21, 1.05)
        w1 = (sx * 0.48, 0.34, 1.48)
        w2 = (sx * 0.88, 0.30, 1.64)
        w3 = (sx * 1.06, 0.16, 1.36)
        add_tube(f"wing_spar_up_{sx}", [w0, w1, w2, w3], [0.042, 0.036, 0.026, 0.010], mat=m_obs, n=6, smooth=False)
        add_sphere(f"wing_joint_{sx}", r=0.050, loc=w1, segs=8, rings=6, mat=m_gold, smooth=False)
        add_cone(f"wing_claw_{sx}", 0.032, 0.0, 0.18, (sx * 0.48, 0.32, 1.58), rot=(0.2, sx * 0.25, 0), segs=5, mat=m_gold)

        # Secondary wing fingers & glowing violet-rift membranes
        fingers = [
            (w1, (sx * 0.72, 0.32, 1.04)),
            (w2, (sx * 0.92, 0.24, 1.06)),
            (w2, (sx * 1.04, 0.16, 1.24)),
        ]
        for fi, (fa, fb) in enumerate(fingers):
            add_tube(f"wing_fin_{sx}_{fi}", [fa, fb], [0.020, 0.007], mat=m_obs, n=5, smooth=False)

        # Sculpted glowing energy wing membrane ribbons fanning cleanly between spars
        add_ribbon(
            f"wing_mem_a_{sx}",
            [(sx * 0.18, 0.23, 0.98), (sx * 0.50, 0.34, 1.26), (sx * 0.78, 0.30, 1.34)],
            [0.24, 0.36, 0.22], 0.016, mat=m_rift, smooth=False,
        )
        add_ribbon(
            f"wing_mem_b_{sx}",
            [(sx * 0.56, 0.33, 1.38), (sx * 0.82, 0.28, 1.44), (sx * 1.00, 0.18, 1.26)],
            [0.26, 0.30, 0.12], 0.014, mat=m_violet, smooth=False,
        )

        # Lower Jagged Blade-Wings framing his waist!
        lw0 = (sx * 0.14, 0.20, 0.78)
        lw1 = (sx * 0.46, 0.32, 0.66)
        lw2 = (sx * 0.68, 0.24, 0.42)
        add_tube(f"wing_spar_lo_{sx}", [lw0, lw1, lw2], [0.030, 0.024, 0.008], mat=m_gold_dk, n=6, smooth=False)
        add_ribbon(
            f"wing_mem_lo_{sx}",
            [(sx * 0.18, 0.22, 0.74), (sx * 0.44, 0.31, 0.60), (sx * 0.64, 0.24, 0.44)],
            [0.14, 0.20, 0.08], 0.012, mat=m_lining, smooth=False,
        )

    # Sweeping Royal Obsidian & Crimson War-Mantle
    add_ribbon("cape_outer", [(0, 0.22, 1.08), (0, 0.32, 0.68), (0, 0.40, 0.28), (0, 0.44, 0.08)], [0.42, 0.54, 0.62, 0.52], 0.026, mat=m_cloak, smooth=False)
    add_ribbon("cape_inner", [(0, 0.205, 1.05), (0, 0.305, 0.68), (0, 0.385, 0.30), (0, 0.425, 0.12)], [0.36, 0.46, 0.54, 0.44], 0.014, mat=m_lining, smooth=False)

    # =========================================================================
    # 6. ARMS, COLOSSAL "LÂMINA DO CATACLISMO" GREATSWORD & SINGULARITY ORB
    # =========================================================================
    # Right Arm (holding Colossal Split-Blade Abyssal Greatsword)
    r_hand = Vector((-0.44, -0.22, 0.76))
    add_tube("arm_R", [(-0.32, 0.0, 1.00), (-0.42, -0.08, 0.86), (-0.44, -0.19, 0.77)], [0.095, 0.084, 0.074], mat=m_plate, n=8, smooth=False)
    add_sphere("gaunt_R", r=0.078, loc=r_hand, segs=10, rings=8, mat=m_gold, smooth=False)

    # Colossal "Lâmina do Cataclismo" (Split Obsidian-Gold Greatsword with Blazing Violet Core!)
    sd = Vector((-0.24, -0.42, 0.88)).normalized()
    ref = Vector((1, 0, 0))
    s_side = sd.cross(ref).normalized()
    s_fwd = s_side.cross(sd).normalized()
    # Long two-handed hilt & spiked pommel
    add_tube("sw_hilt", [r_hand - sd * 0.28, r_hand + sd * 0.16], [0.028, 0.032], mat=m_obs, n=8, smooth=False)
    add_crystal("sw_pommel", r_hand - sd * 0.32, scale=(0.048, 0.048, 0.072), mat=m_gold)
    # Massive horned sovereign crossguard
    add_tube("sw_guard", [r_hand + sd * 0.18 - s_side * 0.26, r_hand + sd * 0.18 + s_side * 0.26], [0.034, 0.034], mat=m_gold, n=8, smooth=False)
    add_crystal("sw_guard_core", r_hand + sd * 0.19, scale=(0.055, 0.055, 0.068), mat=m_magenta)
    # Split-prong twin obsidian outer blades flanking a blazing violet energy core!
    for side_s in (-1, 1):
        p_base = r_hand + sd * 0.22 + s_side * (side_s * 0.068)
        p_mid  = r_hand + sd * 0.92 + s_side * (side_s * 0.056)
        p_tip  = r_hand + sd * 1.38 + s_side * (side_s * 0.012)
        add_tube(f"sw_prong_{side_s}", [p_base, p_mid, p_tip], [0.042, 0.034, 0.008], mat=m_obs, n=4, smooth=False)
    # Blazing energy core blade running between the split obsidian prongs
    add_tube("sw_core_blade", [r_hand + sd * 0.22, r_hand + sd * 0.98, r_hand + sd * 1.48], [0.048, 0.038, 0.006], mat=m_violet, n=4, smooth=False)

    # Left Arm (raised sovereign command pose channeling an Abyssal Singularity Orb!)
    l_hand = Vector((0.46, -0.26, 0.94))
    add_tube("arm_L", [(0.32, 0.0, 1.00), (0.42, -0.10, 0.94), (0.45, -0.22, 0.94)], [0.095, 0.084, 0.074], mat=m_plate, n=8, smooth=False)
    add_claw_hand("hand_L", l_hand, (0.2, -0.9, 0.25), scale=1.05, mat_armor=m_gold, mat_claw=m_obs, mat_glow=m_magenta)
    # Floating Abyssal Singularity Orb above his left claw
    orb_c = l_hand + Vector((0.06, -0.16, 0.16))
    add_sphere("singularity_orb", r=0.095, loc=orb_c, segs=14, rings=10, mat=m_magenta, smooth=False)
    add_ring("singularity_ring", orb_c, 0.145, 0.014, segs=16, rot=(0.65, 0.45, 0.0), mat=m_violet)

    # =========================================================================
    # 7. SIGNATURE BOSS FEATURE: FLOATING "BRAÇOS CARDINAIS" (ABYSSAL CLAWS!)
    # =========================================================================
    for sx in (-1, 1):
        rift_loc = (sx * 0.56, -0.06, 0.72)
        add_ring(f"cardinal_rift_{sx}", rift_loc, 0.13, 0.016, segs=12, rot=(0.2, sx * 0.75, 0), mat=m_violet)
        add_claw_hand(
            f"cardinal_claw_{sx}",
            (sx * 0.60, -0.14, 0.72),
            (sx * 0.35, -0.92, -0.08),
            scale=1.25,
            mat_armor=m_obs,
            mat_claw=m_gold,
            mat_glow=m_magenta,
        )

    # =========================================================================
    # NORMALIZE TO BOSS SCALE (target_h = 1.65) & EXPORT GLB + PREVIEWS
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
            mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    sc = 1.65 / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * sc, (o.location.y - cy) * sc, (o.location.z - mn.z) * sc))
        o.scale = o.scale * sc
    bpy.context.view_layer.update()

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=False,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
    )
    tri_count = sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons)
    print(f"[BOSS GLB] astaroth_boss.glb ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    # Render front-3/4 and back previews for visual verification
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 800
    scene.render.resolution_y = 720
    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.012, 0.032, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-2.4, -4.0, 3.6), 340, (1.0, 0.94, 0.90), (0.85, 0.0, -0.48))
    add_light("rim", "AREA", (2.8, 2.8, 3.2), 280, (0.72, 0.30, 1.0), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.4, -2.6, 1.6), 120, (0.95, 0.78, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 45
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    for tag, cam_loc in [
        ("front34", Vector((0.95, -3.55, 1.35))),
        ("back",    Vector((0.95,  3.55, 1.45))),
    ]:
        cam.location = cam_loc
        cam.rotation_euler = (Vector((0, 0, 0.80)) - cam_loc).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(PREVIEW_DIR, f"preview_astaroth_{tag}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build_astaroth()
