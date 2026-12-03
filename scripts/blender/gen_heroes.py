"""
Lote 2: Gera todas as 29 classes de heróis do KazCampaign usando Blender 5.3
no estilo Miniatura de RPG Estilizada (low-poly caprichado, proporções heroicas).
Saída: public/models/{avatarKey}.glb
"""
import math
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from blender_utils import (
    clear_scene,
    get_material,
    add_box,
    add_cylinder,
    add_cone,
    add_sphere,
    add_icosphere,
    add_torus,
    add_crystal_prism,
    add_cape,
    add_blade,
    add_horn,
    export_glb,
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))


def build_hero_base(
    primary,
    secondary,
    accent,
    skin=0xf1c29b,
    metal=0x94a3b8,
    glow=None,
    robe=False,
    armored=False,
    cape_col=None,
    headgear="helm",
    weapon="sword_shield",
    back_prop=None,
    eye_col=0x38bdf8,
):
    """
    Builds a stylized tabletop RPG miniature facing -Y (which exports to +Z in Three.js).
    Total height ~1.05 units, feet at Z=0.
    """
    clear_scene()

    m_pri = get_material("pri", primary, roughness=0.45 if armored else 0.72, metallic=0.55 if armored else 0.08)
    m_sec = get_material("sec", secondary, roughness=0.65, metallic=0.15)
    m_acc = get_material("acc", accent, roughness=0.28, metallic=0.85)
    m_skin = get_material("skin", skin, roughness=0.72)
    m_met = get_material("met", metal, roughness=0.25, metallic=0.88)
    m_dark = get_material("dark", 0x1e293b, roughness=0.78)
    m_wood = get_material("wood", 0x6b4226, roughness=0.8)
    m_glow = get_material("glow", glow or eye_col, roughness=0.15, emission=glow or eye_col, emission_strength=2.2)
    m_eye = get_material("eye", eye_col, roughness=0.15, emission=eye_col, emission_strength=2.0)

    # --- LEGS / ROBE SKIRT ---
    if robe:
        add_cylinder("robe_skirt", r1=0.24, r2=0.15, depth=0.38, verts=10, loc=(0, 0, 0.20), mat=m_pri, bevel=0.015, smooth=True)
        add_torus("robe_hem", major_r=0.24, minor_r=0.018, loc=(0, 0, 0.025), mat=m_acc)
        # Front tabard strip
        add_box("stole", size=(0.11, 0.04, 0.36), loc=(0, -0.19, 0.21), rot=(0.14, 0, 0), mat=m_acc, bevel=0.008)
    else:
        for sx in (-0.10, 0.10):
            add_box(f"boot_{sx}", size=(0.10, 0.17, 0.08), loc=(sx, -0.02, 0.04), mat=m_dark, bevel=0.018)
            add_cylinder(f"leg_{sx}", r1=0.055, r2=0.068, depth=0.28, verts=8, loc=(sx, 0.0, 0.20), mat=m_met if armored else m_sec, smooth=True)
            if armored:
                add_sphere(f"knee_{sx}", r=0.065, segs=8, rings=6, loc=(sx, -0.05, 0.24), mat=m_acc)

    # --- TORSO & BELT ---
    torso_w = 0.21 if armored else 0.17
    add_cylinder("torso", r1=torso_w * 0.78, r2=torso_w, depth=0.34, verts=10, loc=(0, 0, 0.50), mat=m_pri, bevel=0.015, smooth=True)
    # Chest armor / tabard detail
    add_box("chest_plate", size=(torso_w * 1.35, 0.22, 0.24), loc=(0, -0.04, 0.52), mat=m_sec if armored else m_pri, bevel=0.025)
    add_box("crest", size=(0.06, 0.04, 0.14), loc=(0, -0.15, 0.52), mat=m_acc, bevel=0.008)
    # Belt & buckle
    add_cylinder("belt", r1=torso_w * 0.86, r2=torso_w * 0.86, depth=0.06, verts=10, loc=(0, 0, 0.35), mat=m_dark, bevel=0.008)
    add_box("buckle", size=(0.08, 0.05, 0.07), loc=(0, -torso_w * 0.85, 0.35), mat=m_acc, bevel=0.01)

    # --- SHOULDERS / PAULDRONS ---
    for sx in (-1, 1):
        px = sx * (torso_w + 0.05)
        if armored:
            add_sphere(f"pauldron_{sx}", r=0.11, segs=10, rings=8, scale=(1.15, 1.0, 0.78), loc=(px, 0, 0.62), mat=m_met)
            add_torus(f"p_trim_{sx}", major_r=0.105, minor_r=0.016, loc=(px, 0, 0.60), mat=m_acc)
        else:
            add_sphere(f"shoulder_{sx}", r=0.082, segs=8, rings=6, scale=(1.1, 1.0, 0.85), loc=(px, 0, 0.61), mat=m_sec)

    # --- ARMS & HANDS ---
    # Left arm (sx=-1) slightly forward for shield/offhand; Right arm (sx=+1) forward for weapon
    add_cylinder("arm_l", r1=0.048, r2=0.058, depth=0.25, verts=8, loc=(-(torso_w + 0.06), -0.05, 0.48), rot=(0.35, 0.15, 0), mat=m_met if armored else m_pri)
    add_sphere("hand_l", r=0.052, segs=8, rings=6, loc=(-(torso_w + 0.08), -0.12, 0.38), mat=m_acc if armored else m_skin)

    add_cylinder("arm_r", r1=0.048, r2=0.058, depth=0.25, verts=8, loc=(torso_w + 0.06, -0.07, 0.49), rot=(0.55, -0.12, 0), mat=m_met if armored else m_pri)
    add_sphere("hand_r", r=0.052, segs=8, rings=6, loc=(torso_w + 0.08, -0.16, 0.40), mat=m_acc if armored else m_skin)

    # --- CAPE ---
    if cape_col is not None:
        m_cape = get_material("cape", cape_col, roughness=0.72)
        add_cape("cape", width_top=0.30, width_bot=0.46, height=0.52, loc=(0, 0.13, 0.62), mat=m_cape)

    # --- HEAD & HEADGEAR (Z ~ 0.78) ---
    hz = 0.79
    if headgear == "helm":
        add_cylinder("helm", r1=0.135, r2=0.125, depth=0.22, verts=10, loc=(0, 0, hz), mat=m_met, bevel=0.015)
        add_sphere("helm_top", r=0.128, segs=10, rings=8, loc=(0, 0, hz + 0.09), mat=m_met)
        add_box("visor", size=(0.16, 0.04, 0.038), loc=(0, -0.125, hz + 0.01), mat=m_eye, bevel=0.005)
        # Plume crest
        add_box("crest_m", size=(0.04, 0.22, 0.12), loc=(0, 0.04, hz + 0.20), rot=(-0.2, 0, 0), mat=m_acc, bevel=0.015)
    elif headgear == "winged_helm":
        add_cylinder("helm", r1=0.135, r2=0.125, depth=0.22, verts=10, loc=(0, 0, hz), mat=m_met, bevel=0.015)
        add_sphere("helm_top", r=0.128, segs=10, rings=8, loc=(0, 0, hz + 0.09), mat=m_met)
        add_box("visor", size=(0.15, 0.04, 0.035), loc=(0, -0.125, hz + 0.01), mat=m_eye, bevel=0.005)
        for sx in (-1, 1):
            add_box(f"hwing_{sx}", size=(0.03, 0.14, 0.18), loc=(sx * 0.14, 0.03, hz + 0.10), rot=(-0.3, sx * 0.35, 0), mat=m_acc, bevel=0.008)
        add_torus("halo", major_r=0.18, minor_r=0.016, loc=(0, 0.10, hz + 0.14), rot=(math.pi / 2, 0, 0), mat=m_glow)
    elif headgear == "horned_helm":
        add_sphere("head", r=0.125, segs=10, rings=8, loc=(0, 0, hz), mat=m_skin)
        add_sphere("cap", r=0.132, segs=10, rings=8, scale=(1, 1, 0.72), loc=(0, 0, hz + 0.06), mat=m_met)
        for sx in (-1, 1):
            add_horn(f"horn_{sx}", length=0.22, r_base=0.038, curve=0.08, loc=(sx * 0.11, 0, hz + 0.08), rot=(0, sx * -0.95, 0), mat=m_acc)
            add_sphere(f"eye_{sx}", r=0.022, segs=6, rings=4, loc=(sx * 0.045, -0.115, hz + 0.01), mat=m_eye)
    elif headgear == "hood":
        add_sphere("head_shadow", r=0.11, segs=10, rings=8, loc=(0, -0.01, hz), mat=m_dark)
        add_sphere("hood", r=0.148, segs=10, rings=8, scale=(1.02, 1.15, 1.05), loc=(0, 0.02, hz + 0.01), mat=m_pri)
        add_cone("hood_tip", r=0.11, depth=0.22, verts=7, loc=(0, 0.12, hz + 0.06), rot=(1.1, 0, 0), mat=m_pri)
        for sx in (-1, 1):
            add_sphere(f"eye_{sx}", r=0.022, segs=6, rings=4, loc=(sx * 0.045, -0.112, hz + 0.01), mat=m_eye)
    elif headgear == "wizard_hat":
        add_sphere("head", r=0.12, segs=10, rings=8, loc=(0, 0, hz), mat=m_skin)
        add_cylinder("brim", r1=0.26, r2=0.25, depth=0.028, verts=12, loc=(0, 0, hz + 0.10), mat=m_pri)
        add_torus("hat_band", major_r=0.14, minor_r=0.02, loc=(0, 0, hz + 0.12), mat=m_acc)
        add_cone("hat_cone", r=0.145, depth=0.34, verts=9, loc=(0, 0.03, hz + 0.28), rot=(-0.22, 0, 0), mat=m_pri)
        for sx in (-1, 1):
            add_sphere(f"eye_{sx}", r=0.02, segs=6, rings=4, loc=(sx * 0.045, -0.112, hz + 0.01), mat=m_eye)
    elif headgear == "crown":
        add_sphere("head", r=0.125, segs=10, rings=8, loc=(0, 0, hz), mat=m_skin)
        add_torus("crown_base", major_r=0.125, minor_r=0.02, loc=(0, 0, hz + 0.09), mat=m_acc)
        for i in range(5):
            a = (2 * math.pi * i) / 5.0
            add_cone(f"spire_{i}", r=0.025, depth=0.09, verts=4, loc=(math.cos(a) * 0.12, math.sin(a) * 0.12, hz + 0.14), mat=m_glow if i == 0 else m_acc)
        for sx in (-1, 1):
            add_sphere(f"eye_{sx}", r=0.02, segs=6, rings=4, loc=(sx * 0.045, -0.115, hz + 0.01), mat=m_eye)
    elif headgear == "antlers":
        add_sphere("head", r=0.125, segs=10, rings=8, loc=(0, 0, hz), mat=m_skin)
        add_sphere("hair", r=0.132, segs=10, rings=8, scale=(1, 1.05, 0.78), loc=(0, 0.01, hz + 0.04), mat=m_pri)
        for sx in (-1, 1):
            add_horn(f"antler_{sx}", length=0.28, r_base=0.028, curve=0.08, loc=(sx * 0.09, 0, hz + 0.10), rot=(0, sx * -0.55, 0), mat=m_wood)
            add_horn(f"antler_b_{sx}", length=0.14, r_base=0.018, curve=0.04, loc=(sx * 0.16, 0, hz + 0.22), rot=(0, sx * -0.1, 0), mat=m_wood)
            add_sphere(f"eye_{sx}", r=0.02, segs=6, rings=4, loc=(sx * 0.045, -0.115, hz + 0.01), mat=m_eye)
    elif headgear == "goggles":
        add_sphere("head", r=0.125, segs=10, rings=8, loc=(0, 0, hz), mat=m_skin)
        add_sphere("hair", r=0.132, segs=10, rings=8, scale=(1.02, 1.08, 0.8), loc=(0, 0.02, hz + 0.05), mat=m_sec)
        for sx in (-1, 1):
            add_cylinder(f"gog_{sx}", r1=0.042, r2=0.042, depth=0.03, verts=10, loc=(sx * 0.052, -0.12, hz + 0.02), rot=(math.pi / 2, 0, 0), mat=m_acc)
            add_sphere(f"lens_{sx}", r=0.03, segs=8, rings=6, loc=(sx * 0.052, -0.13, hz + 0.02), mat=m_glow)
    elif headgear == "tophat":
        add_sphere("head", r=0.12, segs=10, rings=8, loc=(0, 0, hz), mat=m_skin)
        add_cylinder("brim", r1=0.22, r2=0.22, depth=0.025, verts=12, loc=(0, 0, hz + 0.10), mat=m_dark)
        add_cylinder("cyl", r1=0.125, r2=0.14, depth=0.24, verts=12, loc=(0, 0, hz + 0.22), mat=m_dark, bevel=0.01)
        add_torus("band", major_r=0.132, minor_r=0.018, loc=(0, 0, hz + 0.13), mat=m_acc)
        for sx in (-1, 1):
            add_sphere(f"eye_{sx}", r=0.02, segs=6, rings=4, loc=(sx * 0.045, -0.112, hz + 0.01), mat=m_eye)
    elif headgear == "feather_hat":
        add_sphere("head", r=0.12, segs=10, rings=8, loc=(0, 0, hz), mat=m_skin)
        add_cylinder("brim", r1=0.23, r2=0.22, depth=0.025, verts=12, loc=(0, 0, hz + 0.09), rot=(0.1, -0.15, 0), mat=m_pri)
        add_sphere("cap", r=0.13, segs=10, rings=8, scale=(1, 1.05, 0.75), loc=(0, 0, hz + 0.12), mat=m_pri)
        add_box("feather", size=(0.035, 0.07, 0.28), loc=(0.14, 0.04, hz + 0.24), rot=(-0.3, -0.35, 0), mat=m_acc, bevel=0.01)
        for sx in (-1, 1):
            add_sphere(f"eye_{sx}", r=0.02, segs=6, rings=4, loc=(sx * 0.045, -0.112, hz + 0.01), mat=m_eye)
    elif headgear == "tribal_mask":
        add_box("mask", size=(0.22, 0.18, 0.25), loc=(0, -0.02, hz + 0.01), mat=m_wood, bevel=0.03)
        for sx in (-1, 1):
            add_sphere(f"eye_{sx}", r=0.028, segs=8, rings=6, loc=(sx * 0.055, -0.115, hz + 0.02), mat=m_glow)
            add_horn(f"t_horn_{sx}", length=0.18, r_base=0.028, curve=0.05, loc=(sx * 0.09, 0, hz + 0.12), rot=(0, sx * -0.5, 0), mat=m_acc)
        for i in range(-2, 3):
            add_box(f"fth_{i}", size=(0.035, 0.02, 0.16), loc=(i * 0.055, 0.05, hz + 0.19), rot=(0, -i * 0.18, 0), mat=m_pri, bevel=0.006)
    else:  # ninja_mask / visor
        add_sphere("head", r=0.125, segs=10, rings=8, loc=(0, 0, hz), mat=m_dark)
        add_torus("headband", major_r=0.128, minor_r=0.02, loc=(0, 0, hz + 0.04), mat=m_acc)
        add_box("visor", size=(0.16, 0.04, 0.04), loc=(0, -0.12, hz + 0.01), mat=m_glow, bevel=0.006)

    # --- WEAPONS ---
    wx = torso_w + 0.12
    lx = -(torso_w + 0.14)
    if weapon == "sword_shield":
        # Sword (right hand)
        add_cylinder("hilt", r1=0.022, r2=0.022, depth=0.16, verts=6, loc=(wx, -0.20, 0.40), rot=(0.25, 0, 0), mat=m_wood)
        add_box("guard", size=(0.18, 0.04, 0.04), loc=(wx, -0.22, 0.48), rot=(0.25, 0, 0), mat=m_acc, bevel=0.008)
        add_blade("blade", length=0.62, width=0.085, thickness=0.028, loc=(wx, -0.23, 0.49), rot=(0.25, 0, 0), mat=m_met)
        # Heater Shield (left hand)
        add_box("shield", size=(0.06, 0.30, 0.42), loc=(lx, -0.16, 0.44), rot=(0, 0, 0.35), mat=m_pri, bevel=0.02)
        add_box("shield_rim", size=(0.075, 0.12, 0.24), loc=(lx - 0.01, -0.18, 0.44), rot=(0, 0, 0.35), mat=m_acc, bevel=0.008)
    elif weapon == "hammer_shield":
        add_cylinder("shaft", r1=0.026, r2=0.026, depth=0.72, verts=8, loc=(wx, -0.20, 0.52), rot=(0.2, 0, 0), mat=m_wood)
        add_box("hammer_h", size=(0.16, 0.28, 0.16), loc=(wx, -0.28, 0.86), rot=(0.2, 0, 0), mat=m_acc, bevel=0.025)
        add_box("hammer_glow", size=(0.17, 0.08, 0.08), loc=(wx, -0.28, 0.86), rot=(0.2, 0, 0), mat=m_glow, bevel=0.01)
        add_box("shield", size=(0.06, 0.32, 0.46), loc=(lx, -0.16, 0.44), rot=(0, 0, 0.35), mat=m_acc, bevel=0.022)
        add_box("shield_core", size=(0.075, 0.14, 0.28), loc=(lx - 0.01, -0.18, 0.44), rot=(0, 0, 0.35), mat=m_glow, bevel=0.01)
    elif weapon == "greataxe":
        add_cylinder("shaft", r1=0.028, r2=0.028, depth=0.92, verts=8, loc=(wx, -0.20, 0.56), rot=(0.22, -0.1, 0), mat=m_wood)
        add_box("axe_l", size=(0.22, 0.035, 0.28), loc=(wx + 0.10, -0.28, 0.88), rot=(0.22, -0.1, 0), mat=m_met, bevel=0.012)
        add_box("axe_r", size=(0.22, 0.035, 0.28), loc=(wx - 0.10, -0.28, 0.88), rot=(0.22, -0.1, 0), mat=m_met, bevel=0.012)
        add_box("axe_hub", size=(0.09, 0.08, 0.12), loc=(wx, -0.28, 0.88), rot=(0.22, -0.1, 0), mat=m_acc, bevel=0.015)
    elif weapon == "greatsword":
        add_cylinder("hilt", r1=0.025, r2=0.025, depth=0.22, verts=6, loc=(wx, -0.20, 0.36), rot=(0.28, 0, 0), mat=m_dark)
        add_box("guard", size=(0.24, 0.05, 0.05), loc=(wx, -0.23, 0.47), rot=(0.28, 0, 0), mat=m_acc, bevel=0.01)
        add_blade("blade", length=0.84, width=0.115, thickness=0.032, loc=(wx, -0.24, 0.48), rot=(0.28, 0, 0), mat=m_glow if glow else m_met)
    elif weapon == "lance":
        add_cylinder("pole", r1=0.024, r2=0.024, depth=1.18, verts=8, loc=(wx, -0.20, 0.58), rot=(0.32, 0, 0), mat=m_wood)
        add_cone("tip", r=0.068, depth=0.32, verts=6, loc=(wx, -0.40, 1.18), rot=(0.32, 0, 0), mat=m_met)
        add_box("pennant", size=(0.02, 0.20, 0.14), loc=(wx, -0.24, 0.96), rot=(0.32, 0, 0), mat=m_acc, bevel=0.005)
    elif weapon == "scythe":
        add_cylinder("pole", r1=0.024, r2=0.024, depth=1.15, verts=8, loc=(wx, -0.20, 0.56), rot=(0.18, 0, 0), mat=m_dark)
        add_blade("sc_blade", length=0.56, width=0.10, thickness=0.025, loc=(wx, -0.28, 1.06), rot=(0.15, -1.35, 0.2), mat=m_glow)
    elif weapon == "bow":
        add_torus("bow_arc", major_r=0.34, minor_r=0.022, major_segs=14, loc=(lx, -0.18, 0.50), rot=(0, math.pi / 2, 0.2), mat=m_wood)
        add_cylinder("arrow", r1=0.012, r2=0.012, depth=0.48, verts=6, loc=(0.02, -0.24, 0.50), rot=(math.pi / 2, 0, 0), mat=m_acc)
        # Quiver on back
        add_cylinder("quiver", r1=0.065, r2=0.055, depth=0.36, verts=8, loc=(0.08, 0.16, 0.54), rot=(0.15, 0.35, 0), mat=m_wood)
    elif weapon == "rifle":
        add_box("stock", size=(0.06, 0.26, 0.09), loc=(wx - 0.04, -0.14, 0.44), mat=m_wood, bevel=0.012)
        add_cylinder("barrel", r1=0.026, r2=0.022, depth=0.72, verts=8, loc=(wx - 0.04, -0.48, 0.47), rot=(math.pi / 2, 0, 0), mat=m_met)
        add_cylinder("scope", r1=0.025, r2=0.025, depth=0.22, verts=8, loc=(wx - 0.04, -0.32, 0.53), rot=(math.pi / 2, 0, 0), mat=m_glow)
    elif weapon == "cannon":
        add_cylinder("cannon_body", r1=0.10, r2=0.075, depth=0.58, verts=10, loc=(wx - 0.02, -0.34, 0.45), rot=(math.pi / 2, 0, 0), mat=m_dark, bevel=0.015)
        add_torus("cannon_rim", major_r=0.095, minor_r=0.022, loc=(wx - 0.02, -0.62, 0.45), rot=(math.pi / 2, 0, 0), mat=m_acc)
        add_sphere("muzzle_glow", r=0.06, segs=8, rings=6, loc=(wx - 0.02, -0.62, 0.45), mat=m_glow)
    elif weapon == "dual_daggers":
        add_blade("dag_r", length=0.36, width=0.055, thickness=0.02, loc=(wx, -0.22, 0.40), rot=(0.85, 0.2, 0), mat=m_glow)
        add_blade("dag_l", length=0.36, width=0.055, thickness=0.02, loc=(lx, -0.22, 0.40), rot=(0.85, -0.2, 0), mat=m_glow)
    elif weapon == "staff":
        add_cylinder("staff", r1=0.024, r2=0.022, depth=1.12, verts=8, loc=(wx, -0.18, 0.56), rot=(0.12, 0, 0), mat=m_wood)
        add_torus("staff_ring", major_r=0.085, minor_r=0.018, loc=(wx, -0.24, 1.12), rot=(math.pi / 2, 0, 0), mat=m_acc)
        add_crystal_prism("staff_gem", r=0.055, h=0.22, sides=6, tip_h=0.08, loc=(wx, -0.24, 1.03), mat=m_glow)
    elif weapon == "grimoire":
        add_box("book_l", size=(0.14, 0.03, 0.20), loc=(lx + 0.02, -0.24, 0.48), rot=(0.3, 0.4, 0), mat=m_acc, bevel=0.008)
        add_box("book_r", size=(0.14, 0.03, 0.20), loc=(lx - 0.08, -0.24, 0.48), rot=(0.3, -0.4, 0), mat=m_acc, bevel=0.008)
        add_sphere("summon_orb", r=0.09, segs=10, rings=8, loc=(wx, -0.24, 0.58), mat=m_glow)
        add_torus("orb_ring", major_r=0.14, minor_r=0.014, loc=(wx, -0.24, 0.58), rot=(0.5, 0.4, 0), mat=m_acc)
    elif weapon == "lute":
        add_sphere("lute_body", r=0.14, segs=10, rings=8, scale=(1.0, 0.45, 1.25), loc=(0.04, -0.22, 0.44), rot=(0, 0.5, 0), mat=m_wood)
        add_box("lute_neck", size=(0.05, 0.03, 0.36), loc=(0.22, -0.22, 0.62), rot=(0, -0.7, 0), mat=m_acc, bevel=0.006)
    elif weapon == "cards":
        for i in range(-2, 3):
            add_box(f"card_{i}", size=(0.08, 0.014, 0.13), loc=(wx + i * 0.055, -0.26, 0.52 + abs(i) * -0.02), rot=(0, i * 0.25, 0), mat=m_glow if i % 2 == 0 else m_acc, bevel=0.004)
    elif weapon == "flask":
        add_sphere("flask_b", r=0.09, segs=10, rings=8, loc=(wx, -0.22, 0.48), mat=m_glow)
        add_cylinder("flask_n", r1=0.032, r2=0.036, depth=0.08, verts=8, loc=(wx, -0.22, 0.58), mat=m_acc)
        # Potion pack on back
        add_box("pack", size=(0.24, 0.14, 0.26), loc=(0, 0.16, 0.50), mat=m_wood, bevel=0.02)
    elif weapon == "wrench":
        add_cylinder("shaft", r1=0.026, r2=0.026, depth=0.68, verts=8, loc=(wx, -0.18, 0.50), rot=(0.2, 0, 0), mat=m_met)
        add_torus("gear_head", major_r=0.11, minor_r=0.032, major_segs=10, loc=(wx, -0.26, 0.84), rot=(math.pi / 2, 0, 0), mat=m_acc)
        add_sphere("gear_core", r=0.055, segs=8, rings=6, loc=(wx, -0.26, 0.84), mat=m_glow)
    elif weapon == "totem":
        add_cylinder("totem_pole", r1=0.055, r2=0.048, depth=0.95, verts=8, loc=(wx, -0.18, 0.48), mat=m_wood)
        add_box("totem_wings", size=(0.26, 0.05, 0.10), loc=(wx, -0.18, 0.82), mat=m_acc, bevel=0.01)
        add_crystal_prism("totem_top", r=0.06, h=0.22, sides=6, tip_h=0.08, loc=(wx, -0.18, 0.92), mat=m_glow)

    # --- BACK PROP (Rune rings, chrono ring, orbital spheres, gear) ---
    if back_prop == "rune_ring":
        add_torus("back_ring", major_r=0.30, minor_r=0.02, major_segs=16, loc=(0, 0.16, 0.66), rot=(math.pi / 2, 0, 0), mat=m_glow)
    elif back_prop == "omni_orbs":
        cols = [0xf97316, 0x38bdf8, 0x34d399, 0xa855f7]
        for idx, c in enumerate(cols):
            a = (math.pi * idx) / 3.0 - math.pi * 0.15
            mc = get_material(f"orb_{idx}", c, roughness=0.15, emission=c, emission_strength=2.2)
            add_sphere(f"omni_{idx}", r=0.055, segs=8, rings=6, loc=(math.cos(a) * 0.34, 0.12, 0.72 + math.sin(a) * 0.24), mat=mc)
    elif back_prop == "gear":
        add_torus("back_gear", major_r=0.20, minor_r=0.035, major_segs=12, loc=(0, 0.17, 0.56), rot=(math.pi / 2, 0, 0), mat=m_acc)


HERO_CONFIGS = {
    "warrior":          dict(primary=0x1d4ed8, secondary=0x334155, accent=0xf59e0b, metal=0x94a3b8, armored=True,  cape_col=0xdc2626, headgear="helm",        weapon="sword_shield",  eye_col=0x38bdf8),
    "paladin":          dict(primary=0xf1f5f9, secondary=0xe2e8f0, accent=0xfbbf24, metal=0xf8fafc, armored=True,  cape_col=0xfef08a, headgear="winged_helm", weapon="hammer_shield", glow=0xfef08a, eye_col=0xfde047),
    "berserker":        dict(primary=0x7f1d1d, secondary=0x451a03, accent=0xd97706, metal=0x64748b, armored=True,  cape_col=0x573418, headgear="horned_helm", weapon="greataxe",      eye_col=0xef4444),
    "lancer":           dict(primary=0x0369a1, secondary=0x1e293b, accent=0x38bdf8, metal=0xcbd5e1, armored=True,  cape_col=0x0284c7, headgear="helm",        weapon="lance",         eye_col=0x38bdf8),
    "cavaleiro":        dict(primary=0x991b1b, secondary=0x1e293b, accent=0xf59e0b, metal=0xe2e8f0, armored=True,  cape_col=0xb91c1c, headgear="winged_helm", weapon="lance",         glow=0xf59e0b, eye_col=0xfbbf24),
    "arcane_knight":    dict(primary=0x312e81, secondary=0x1e1b4b, accent=0x38bdf8, metal=0x475569, armored=True,  cape_col=0x4338ca, headgear="helm",        weapon="greatsword",    glow=0x38bdf8, eye_col=0x38bdf8, back_prop="rune_ring"),
    "void_executioner": dict(primary=0x1e1b4b, secondary=0x090d1a, accent=0xa855f7, metal=0x1f2937, armored=True,  cape_col=0x3b0764, headgear="hood",        weapon="greatsword",    glow=0xc084fc, eye_col=0xc084fc),
    "ceifador":         dict(primary=0x18181b, secondary=0x450a0a, accent=0xef4444, metal=0x3f3f46, robe=True,     cape_col=0x7f1d1d, headgear="hood",        weapon="scythe",        glow=0xf87171, eye_col=0xef4444),
    "archer":           dict(primary=0x15803d, secondary=0x573418, accent=0xd97706, metal=0x94a3b8, cape_col=0x166534, headgear="hood",        weapon="bow",           eye_col=0x4ade80),
    "sniper":           dict(primary=0x1e293b, secondary=0x0f766e, accent=0x2dd4bf, metal=0x475569, cape_col=0x0f172a, headgear="goggles",     weapon="rifle",         glow=0x2dd4bf, eye_col=0x2dd4bf),
    "canhoneiro":       dict(primary=0x9a3412, secondary=0x451a03, accent=0xf59e0b, metal=0x78716c, armored=True,  headgear="goggles",     weapon="cannon",        glow=0xf97316, eye_col=0xfb923c),
    "assassin":         dict(primary=0x1f2937, secondary=0x581c87, accent=0x94a3b8, metal=0xcbd5e1, cape_col=0x3b0764, headgear="ninja_mask",  weapon="dual_daggers",  glow=0x22c55e, eye_col=0xa855f7),
    "shinobi_ruptura":  dict(primary=0x090d1a, secondary=0x1e293b, accent=0xec4899, metal=0x06b6d4, cape_col=0x0f172a, headgear="ninja_mask",  weapon="dual_daggers",  glow=0x06b6d4, eye_col=0xec4899, back_prop="rune_ring"),
    "mage":             dict(primary=0x1d4ed8, secondary=0x1e3a8a, accent=0xf59e0b, robe=True,      cape_col=0x1e40af, headgear="wizard_hat",  weapon="staff",         glow=0x38bdf8, eye_col=0x38bdf8),
    "ice_mage":         dict(primary=0x0284c7, secondary=0xe0f2fe, accent=0x7dd3fc, robe=True,      cape_col=0xbae6fd, headgear="crown",       weapon="staff",         glow=0x7dd3fc, eye_col=0x38bdf8),
    "electric_mage":    dict(primary=0x312e81, secondary=0x1e1b4b, accent=0xfacc15, robe=True,      cape_col=0x4338ca, headgear="crown",       weapon="staff",         glow=0xfacc15, eye_col=0xfde047, back_prop="rune_ring"),
    "wind_mage":        dict(primary=0x059669, secondary=0xd1fae5, accent=0x34d399, robe=True,      cape_col=0x6ee7b7, headgear="crown",       weapon="staff",         glow=0x34d399, eye_col=0x34d399),
    "rune_mage":        dict(primary=0x5b21b6, secondary=0x2e1065, accent=0xfbbf24, robe=True,      cape_col=0x4c1d95, headgear="crown",       weapon="staff",         glow=0xc084fc, eye_col=0xe879f9, back_prop="rune_ring"),
    "omnimage":         dict(primary=0xf8fafc, secondary=0x4c1d95, accent=0xfbbf24, robe=True,      cape_col=0x6d28d9, headgear="crown",       weapon="staff",         glow=0xfef08a, eye_col=0x38bdf8, back_prop="omni_orbs"),
    "cleric":           dict(primary=0xf8fafc, secondary=0xe2e8f0, accent=0xf59e0b, robe=True,      cape_col=0xfef3c7, headgear="hood",        weapon="staff",         glow=0xfde047, eye_col=0xfbbf24),
    "druid":            dict(primary=0x166534, secondary=0x573418, accent=0x4ade80, robe=True,      cape_col=0x14532d, headgear="antlers",     weapon="staff",         glow=0x4ade80, eye_col=0x86efac),
    "xama":             dict(primary=0x0f766e, secondary=0x78350f, accent=0x2dd4bf, robe=True,      headgear="tribal_mask", weapon="totem",         glow=0x2dd4bf, eye_col=0x5eead4),
    "necromancer":      dict(primary=0x18181b, secondary=0x064e3b, accent=0x34d399, robe=True,      cape_col=0x09090b, headgear="crown",       weapon="staff",         glow=0x10b981, eye_col=0x34d399),
    "invocador":        dict(primary=0x6d28d9, secondary=0x3b0764, accent=0xf59e0b, robe=True,      cape_col=0x4c1d95, headgear="crown",       weapon="grimoire",      glow=0xc084fc, eye_col=0xe879f9),
    "bard":             dict(primary=0xbe123c, secondary=0xfef3c7, accent=0xf59e0b, cape_col=0x9f1239, headgear="feather_hat", weapon="lute",          eye_col=0xfbbf24),
    "cartomante":       dict(primary=0x581c87, secondary=0x9f1239, accent=0xfbbf24, cape_col=0x3b0764, headgear="tophat",      weapon="cards",         glow=0xf472b6, eye_col=0xfbbf24),
    "alquimista":       dict(primary=0x047857, secondary=0x78350f, accent=0xf59e0b, cape_col=0x065f46, headgear="goggles",     weapon="flask",         glow=0x4ade80, eye_col=0x4ade80),
    "artifice":         dict(primary=0x9a3412, secondary=0x334155, accent=0xd97706, metal=0xb45309, armored=True,  headgear="goggles",     weapon="wrench",        glow=0x38bdf8, eye_col=0x38bdf8, back_prop="gear"),
    "dancarina_tempo":  dict(primary=0x0e7490, secondary=0xfef3c7, accent=0xfbbf24, robe=True,      cape_col=0x06b6d4, headgear="crown",       weapon="dual_daggers",  glow=0x22d3ee, eye_col=0x22d3ee, back_prop="rune_ring"),
}


def main():
    print(f"=== Generating Lote 2: {len(HERO_CONFIGS)} Hero Miniatures ===")
    for key, cfg in HERO_CONFIGS.items():
        build_hero_base(**cfg)
        export_glb(os.path.join(OUT_DIR, f"{key}.glb"))
    print("=== Lote 2 Complete! ===")


if __name__ == "__main__":
    main()

