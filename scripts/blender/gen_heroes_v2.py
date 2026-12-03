"""
KazCampaign 3D Hero Sculptor v2 (Blender 5.3)
Gives ALL 29 Hero Classes completely distinct, iconic, unmistakable silhouettes,
headgear, outfits, stances and signature weapons — ZERO generic recolored clones!
All models face -Y in Blender (+Z in Three.js) with capes/packs/halos cleanly at +Y (BACK).
"""
import math
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from sculpt_utils import (
    clear_scene,
    mat,
    add_box,
    add_cylinder,
    add_cone,
    add_sphere,
    add_icosphere,
    add_torus,
    add_crystal_prism,
    add_blade,
    add_tube_path,
    add_lathe,
    add_cape,
    add_feather_wing,
    add_gear,
    add_shield,
    finalize_and_export,
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))


def _out(name):
    return os.path.join(OUT_DIR, f"{name}.glb")


def _base_hero(m_pri, m_sec, m_acc, m_skin, m_met, robe=False, armored=False, coat=False, stout=False, cape_m=None):
    """Builds tailored lower/upper hero body with distinct silhouette (robe, armored, coat, athletic)."""
    w = 1.14 if stout else (0.94 if robe else 1.0)
    if robe:
        add_lathe("robe_s", [(0.24 * w, 0.02), (0.20 * w, 0.22), (0.14 * w, 0.40)], sides=12, m=m_pri)
        add_torus("robe_h", major_r=0.24 * w, minor_r=0.018, loc=(0, 0, 0.03), m=m_acc)
        add_box("stole", size=(0.10, 0.035, 0.36), loc=(0, -0.19 * w, 0.22), rot=(0.14, 0, 0), m=m_acc, bevel=0.008)
    else:
        for sx in (-0.10 * w, 0.10 * w):
            add_box(f"boot_{sx}", size=(0.095 * w, 0.16, 0.08), loc=(sx, -0.02, 0.04), m=m_sec, bevel=0.016)
            add_cylinder(f"leg_{sx}", r1=0.052 * w, r2=0.065 * w, depth=0.28, verts=8, loc=(sx, 0, 0.20), m=m_met if armored else m_sec)
            if armored:
                add_sphere(f"knee_{sx}", r=0.062, segs=8, rings=6, loc=(sx, -0.05, 0.24), m=m_acc)
        if coat:
            add_lathe("coat_t", [(0.22 * w, 0.16), (0.16 * w, 0.38)], sides=10, m=m_pri)
    add_lathe("torso", [(0.13 * w, 0.36), (0.185 * w, 0.54), (0.165 * w, 0.66)], sides=10, m=m_pri)
    if armored:
        add_box("cuirass", size=(0.28 * w, 0.22, 0.24), loc=(0, -0.03, 0.53), m=m_met, bevel=0.028)
    add_cylinder("belt", r1=0.155 * w, r2=0.155 * w, depth=0.055, verts=10, loc=(0, 0, 0.37), m=m_sec)
    add_box("buckle", size=(0.07, 0.045, 0.065), loc=(0, -0.155 * w, 0.37), m=m_acc, bevel=0.008)
    for sx in (-1, 1):
        px = sx * (0.21 * w)
        if armored:
            add_sphere(f"pauld_{sx}", r=0.105, segs=10, rings=8, scale=(1.18, 1.0, 0.78), loc=(px, 0, 0.63), m=m_met)
            add_torus(f"ptrim_{sx}", major_r=0.10, minor_r=0.015, loc=(px, 0, 0.61), m=m_acc)
        else:
            add_sphere(f"sh_{sx}", r=0.08, segs=8, rings=6, loc=(px, 0, 0.62), m=m_sec)
        add_tube_path(
            f"arm_{sx}",
            [(px, 0, 0.60), (px + sx * 0.05, -0.08, 0.48), (px + sx * 0.04, -0.17, 0.42)],
            [0.048 * w, 0.042 * w, 0.040 * w],
            sides=7,
            m=m_met if armored else m_pri,
        )
        add_sphere(f"hand_{sx}", r=0.044, segs=7, rings=5, loc=(px + sx * 0.04, -0.18, 0.42), m=m_acc if armored else m_skin)
    if cape_m is not None:
        add_cape("cape", width_top=0.28 * w, width_bot=0.45 * w, height=0.52, loc=(0, 0.13, 0.63), m=cape_m)


def _face_eyes(hz, m_skin, m_eye, skin_head=True):
    if skin_head:
        add_sphere("head", r=0.115, segs=12, rings=8, loc=(0, 0, hz), m=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.020, segs=6, rings=4, loc=(sx * 0.044, -0.108, hz + 0.008), m=m_eye)


# ===========================================================================
# MARTIAL & MELEE HEROES (1-8)
# ===========================================================================

def build_warrior():
    """Blue/steel Plated Knight with plumed greathelm, broadsword & heater shield."""
    clear_scene()
    m_pri = mat("hw_pr", 0x1d4ed8, roughness=0.42, metallic=0.35)
    m_met = mat("hw_mt", 0x94a3b8, roughness=0.25, metallic=0.88)
    m_acc = mat("hw_ac", 0xf59e0b, roughness=0.24, metallic=0.90)
    m_red = mat("hw_rd", 0xdc2626, roughness=0.68)
    m_dk = mat("hw_dk", 0x1e293b, roughness=0.72)
    m_eye = mat("hw_ey", 0x38bdf8, roughness=0.12, emission=0x38bdf8, emission_strength=2.5)
    _base_hero(m_pri, m_dk, m_acc, m_dk, m_met, armored=True, cape_m=m_red)
    hz = 0.80
    add_cylinder("helm", r1=0.132, r2=0.125, depth=0.22, verts=10, loc=(0, 0, hz), m=m_met, bevel=0.015)
    add_sphere("htop", r=0.125, segs=10, rings=8, loc=(0, 0, hz + 0.09), m=m_met)
    add_box("visor", size=(0.15, 0.04, 0.035), loc=(0, -0.122, hz + 0.01), m=m_eye)
    add_box("plume", size=(0.045, 0.24, 0.13), loc=(0, 0.04, hz + 0.21), rot=(-0.22, 0, 0), m=m_red, bevel=0.015)
    add_cylinder("hilt", r1=0.022, r2=0.022, depth=0.18, verts=6, loc=(0.27, -0.20, 0.40), rot=(0.25, 0, 0), m=m_dk)
    add_box("guard", size=(0.20, 0.04, 0.04), loc=(0.27, -0.22, 0.48), rot=(0.25, 0, 0), m=m_acc, bevel=0.008)
    add_blade("sword", length=0.68, width=0.09, thickness=0.026, loc=(0.27, -0.23, 0.49), rot=(0.25, 0, 0), m=m_met)
    add_shield("hsh", style="heater", w=0.32, h=0.44, loc=(-0.27, -0.20, 0.44), rot=(0, 0, 0.35), m_body=m_pri, m_rim=m_acc, m_emblem=m_acc)
    finalize_and_export(_out("warrior"), target_height=1.08)


def build_paladin():
    """Radiant White & Gold Crusader with winged helm, halo, warhammer & tower shield."""
    clear_scene()
    m_w = mat("hp_w", 0xf8fafc, roughness=0.28, metallic=0.45)
    m_gd = mat("hp_gd", 0xfbbf24, roughness=0.20, metallic=0.92)
    m_gl = mat("hp_gl", 0xfef08a, roughness=0.10, emission=0xfde047, emission_strength=2.8)
    m_cp = mat("hp_cp", 0xfde68a, roughness=0.62)
    _base_hero(m_w, m_gd, m_gd, m_w, m_w, armored=True, cape_m=m_cp)
    hz = 0.80
    add_cylinder("helm", r1=0.132, r2=0.122, depth=0.22, verts=10, loc=(0, 0, hz), m=m_w, bevel=0.015)
    add_sphere("htop", r=0.125, segs=10, rings=8, loc=(0, 0, hz + 0.09), m=m_w)
    add_box("visor", size=(0.15, 0.04, 0.032), loc=(0, -0.122, hz + 0.01), m=m_gl)
    for sx in (-1, 1):
        add_tube_path(f"hw_{sx}", [(sx * 0.13, 0.02, hz + 0.04), (sx * 0.21, 0.10, hz + 0.14), (sx * 0.24, 0.18, hz + 0.22)], [0.028, 0.034, 0.008], sides=5, m=m_gd, squash=(0.35, 1.0))
    add_torus("halo", major_r=0.20, minor_r=0.018, loc=(0, 0.14, hz + 0.10), rot=(math.pi / 2, 0, 0), m=m_gl)
    add_cylinder("hshf", r1=0.026, r2=0.026, depth=0.78, verts=8, loc=(0.28, -0.20, 0.54), rot=(0.2, 0, 0), m=m_gd)
    add_box("hhead", size=(0.18, 0.30, 0.18), loc=(0.28, -0.28, 0.90), rot=(0.2, 0, 0), m=m_gd, bevel=0.025)
    add_box("hcore", size=(0.19, 0.09, 0.09), loc=(0.28, -0.28, 0.90), rot=(0.2, 0, 0), m=m_gl)
    add_shield("psh", style="tower", w=0.34, h=0.48, loc=(-0.29, -0.20, 0.44), rot=(0, 0, 0.32), m_body=m_w, m_rim=m_gd, m_emblem=m_gl)
    finalize_and_export(_out("paladin"), target_height=1.10)


def build_berserker():
    """Muscular bare-chested/fur-mantled Viking Berserker with horned skullcap & double-bitted greataxe."""
    clear_scene()
    m_sk = mat("hb_sk", 0xe2ad84, roughness=0.70)
    m_rd = mat("hb_rd", 0x7f1d1d, roughness=0.68)
    m_fr = mat("hb_fr", 0x573418, roughness=0.88)
    m_ir = mat("hb_ir", 0x64748b, roughness=0.32, metallic=0.86)
    m_bn = mat("hb_bn", 0xfef3c7, roughness=0.45)
    m_ey = mat("hb_ey", 0xef4444, roughness=0.14, emission=0xef4444, emission_strength=2.6)
    _base_hero(m_sk, m_fr, m_ir, m_sk, m_ir, stout=True, cape_m=m_fr)
    add_box("strap", size=(0.34, 0.24, 0.07), loc=(0, 0, 0.54), rot=(0, 0.65, 0), m=m_fr, bevel=0.015)
    add_torus("fur_mantle", major_r=0.22, minor_r=0.065, loc=(0, 0, 0.66), m=m_fr)
    hz = 0.81
    _face_eyes(hz, m_sk, m_ey)
    add_box("beard", size=(0.14, 0.08, 0.14), loc=(0, -0.10, hz - 0.09), m=m_rd, bevel=0.02)
    add_sphere("cap", r=0.128, segs=10, rings=8, scale=(1, 1, 0.72), loc=(0, 0, hz + 0.06), m=m_ir)
    for sx in (-1, 1):
        add_tube_path(f"horn_{sx}", [(sx * 0.11, 0, hz + 0.07), (sx * 0.24, -0.02, hz + 0.15), (sx * 0.22, -0.05, hz + 0.27)], [0.036, 0.024, 0.006], sides=6, m=m_bn)
    add_cylinder("shaft", r1=0.028, r2=0.028, depth=0.98, verts=8, loc=(0.31, -0.20, 0.58), rot=(0.22, 0, 0), m=m_fr)
    add_box("ax_l", size=(0.26, 0.035, 0.30), loc=(0.42, -0.30, 0.92), rot=(0.22, 0, 0), m=m_ir, bevel=0.012)
    add_box("ax_r", size=(0.26, 0.035, 0.30), loc=(0.20, -0.30, 0.92), rot=(0.22, 0, 0), m=m_ir, bevel=0.012)
    finalize_and_export(_out("berserker"), target_height=1.10)


def build_lancer():
    """Agile Azure Dragoon with dragon-finned swept helmet & long pennant jousting lance."""
    clear_scene()
    m_az = mat("hl_az", 0x0369a1, roughness=0.35, metallic=0.55)
    m_sl = mat("hl_sl", 0xcbd5e1, roughness=0.22, metallic=0.92)
    m_cy = mat("hl_cy", 0x38bdf8, roughness=0.14, emission=0x0ea5e9, emission_strength=2.5)
    m_dk = mat("hl_dk", 0x0f172a, roughness=0.68)
    _base_hero(m_az, m_dk, m_cy, m_dk, m_sl, armored=True, cape_m=m_az)
    hz = 0.80
    # Swept Dragoon dragon-helm
    add_sphere("helm", r=0.125, segs=10, rings=8, scale=(0.95, 1.25, 1.0), loc=(0, 0.02, hz), m=m_az)
    add_box("visor", size=(0.14, 0.04, 0.035), loc=(0, -0.12, hz + 0.01), m=m_cy)
    add_blade("dcrest", length=0.32, width=0.08, thickness=0.025, loc=(0, 0.08, hz + 0.08), rot=(-0.65, 0, 0), m=m_sl)
    # Very long silver jousting lance with conical handguard & azure pennant
    add_cylinder("lpole", r1=0.026, r2=0.020, depth=1.35, verts=8, loc=(0.28, -0.22, 0.66), rot=(0.35, 0, 0), m=m_sl)
    add_cone("lguard", r=0.10, depth=0.18, verts=10, loc=(0.28, -0.20, 0.56), rot=(0.35, 0, 0), m=m_az)
    add_cone("ltip", r=0.068, depth=0.36, verts=6, loc=(0.28, -0.48, 1.32), rot=(0.35, 0, 0), m=m_cy)
    add_box("pennant", size=(0.02, 0.28, 0.14), loc=(0.28, -0.26, 1.05), rot=(0.35, 0, 0), m=m_cy, bevel=0.004)
    finalize_and_export(_out("lancer"), target_height=1.18)


def build_cavaleiro():
    """TRUE MOUNTED KNIGHT ON AN ARMORED WARHORSE! Completely unique silhouette!"""
    clear_scene()
    m_horse = mat("hc_hs", 0x573418, roughness=0.68)
    m_mane = mat("hc_mn", 0x1c1917, roughness=0.82)
    m_bard = mat("hc_bd", 0x991b1b, roughness=0.45, metallic=0.35)
    m_steel = mat("hc_st", 0xe2e8f0, roughness=0.22, metallic=0.92)
    m_gold = mat("hc_gd", 0xf59e0b, roughness=0.22, metallic=0.90)
    m_glow = mat("hc_gl", 0xfbbf24, roughness=0.12, emission=0xf59e0b, emission_strength=2.6)

    # --- ARMORED WARHORSE ---
    add_tube_path("h_body", [(0, -0.28, 0.48), (0, 0.04, 0.46), (0, 0.34, 0.46)], [0.18, 0.17, 0.16], sides=10, m=m_horse)
    # Red barding caparison cloth draped over horse's front & flanks
    add_box("bard_f", size=(0.36, 0.30, 0.24), loc=(0, -0.22, 0.38), m=m_bard, bevel=0.03)
    add_box("bard_r", size=(0.36, 0.32, 0.24), loc=(0, 0.24, 0.38), m=m_bard, bevel=0.03)
    # 4 horse legs with hooves
    for sx in (-1, 1):
        add_tube_path(f"hfl_{sx}", [(sx * 0.12, -0.24, 0.42), (sx * 0.12, -0.28, 0.22), (sx * 0.12, -0.26, 0.03)], [0.05, 0.036, 0.038], sides=7, m=m_horse)
        add_tube_path(f"hbl_{sx}", [(sx * 0.12, 0.30, 0.42), (sx * 0.12, 0.36, 0.22), (sx * 0.12, 0.32, 0.03)], [0.058, 0.038, 0.038], sides=7, m=m_horse)
    # Arched warhorse neck, steel chanfron head-armor & flowing tail
    add_tube_path("h_neck", [(0, -0.26, 0.50), (0, -0.38, 0.68), (0, -0.44, 0.80)], [0.11, 0.09, 0.075], sides=8, m=m_horse)
    add_box("h_head", size=(0.13, 0.28, 0.13), loc=(0, -0.54, 0.78), rot=(0.45, 0, 0), m=m_steel, bevel=0.025)
    for sx in (-0.05, 0.05):
        add_cone(f"hear_{sx}", r=0.022, depth=0.09, verts=4, loc=(sx, -0.44, 0.89), m=m_horse)
    add_tube_path("h_tail", [(0, 0.38, 0.48), (0, 0.54, 0.34), (0, 0.58, 0.16)], [0.045, 0.05, 0.02], sides=7, m=m_mane)

    # --- MOUNTED KNIGHT RIDER (seated at Z=0.62) ---
    add_lathe("r_torso", [(0.12, 0.60), (0.165, 0.76), (0.15, 0.88)], sides=10, m=m_steel)
    add_box("r_tabard", size=(0.18, 0.20, 0.22), loc=(0, -0.02, 0.76), m=m_bard, bevel=0.02)
    add_cylinder("r_helm", r1=0.11, r2=0.10, depth=0.19, verts=10, loc=(0, 0, 0.99), m=m_steel, bevel=0.012)
    add_box("r_visor", size=(0.13, 0.04, 0.03), loc=(0, -0.105, 1.00), m=m_glow)
    add_box("r_plume", size=(0.04, 0.20, 0.12), loc=(0, 0.05, 1.14), rot=(-0.25, 0, 0), m=m_bard, bevel=0.012)
    add_cape("r_cape", width_top=0.24, width_bot=0.38, height=0.42, loc=(0, 0.12, 0.86), m=m_bard)
    # Couched Royal Jousting Lance & Shield
    add_cylinder("lance", r1=0.024, r2=0.016, depth=1.18, verts=8, loc=(0.22, -0.34, 0.76), rot=(1.32, 0, 0), m=m_gold)
    add_cone("ltip", r=0.06, depth=0.28, verts=6, loc=(0.22, -0.96, 0.90), rot=(1.32, 0, 0), m=m_glow)
    add_shield("rsh", style="heater", w=0.24, h=0.34, loc=(-0.22, -0.16, 0.74), rot=(0, 0, 0.35), m_body=m_bard, m_rim=m_gold, m_emblem=m_gold)

    finalize_and_export(_out("cavaleiro"), target_height=1.20, max_width_ratio=1.65)


def build_arcane_knight():
    """Indigo/Cyan Spellblade with open circlet-visor, Blade of Light greatsword & floating arcane rune-shield."""
    clear_scene()
    m_ind = mat("hak_in", 0x312e81, roughness=0.36, metallic=0.58)
    m_sl = mat("hak_sl", 0x94a3b8, roughness=0.24, metallic=0.88)
    m_cy = mat("hak_cy", 0x38bdf8, roughness=0.10, emission=0x0ea5e9, emission_strength=2.8)
    m_sk = mat("hak_sk", 0xf1c29b, roughness=0.70)
    _base_hero(m_ind, m_ind, m_cy, m_sk, m_sl, armored=True, cape_m=m_ind)
    hz = 0.80
    _face_eyes(hz, m_sk, m_cy)
    add_torus("circlet", major_r=0.12, minor_r=0.018, loc=(0, 0, hz + 0.06), m=m_cy)
    add_sphere("hair", r=0.122, segs=10, rings=8, scale=(1.02, 1.12, 0.82), loc=(0, 0.02, hz + 0.04), m=m_ind)
    add_torus("back_rune", major_r=0.30, minor_r=0.018, major_segs=18, loc=(0, 0.16, 0.68), rot=(math.pi / 2, 0, 0), m=m_cy)
    # Floating luminous rune-hex shield on left + Blade of Light greatsword on right
    add_cylinder("rshield", r1=0.20, r2=0.20, depth=0.02, verts=6, loc=(-0.30, -0.24, 0.48), rot=(math.pi / 2, 0, 0.35), m=m_cy)
    add_cylinder("hilt", r1=0.022, r2=0.022, depth=0.20, verts=6, loc=(0.28, -0.20, 0.38), rot=(0.28, 0, 0), m=m_sl)
    add_box("guard", size=(0.24, 0.045, 0.045), loc=(0.28, -0.23, 0.48), rot=(0.28, 0, 0), m=m_sl, bevel=0.008)
    add_blade("l_blade", length=0.84, width=0.115, thickness=0.028, loc=(0.28, -0.24, 0.49), rot=(0.28, 0, 0), m=m_cy)
    finalize_and_export(_out("arcane_knight"), target_height=1.10)


def build_void_executioner():
    """TRUE SAMURAI DO VAZIO! Layered dark-purple o-yoroi armor, crescent Kabuto helm, oni mask & curved void Katana!"""
    clear_scene()
    m_lac = mat("hve_lc", 0x1e1038, roughness=0.28, metallic=0.68)
    m_dk = mat("hve_dk", 0x090612, roughness=0.58)
    m_gd = mat("hve_gd", 0xd97706, roughness=0.24, metallic=0.90)
    m_vd = mat("hve_vd", 0xc084fc, roughness=0.10, emission=0xa855f7, emission_strength=2.8)
    _base_hero(m_lac, m_dk, m_gd, m_dk, m_lac, armored=False, coat=True, cape_m=m_dk)
    # Layered square Samurai Sode shoulder plates (distinct from round knight pauldrons!)
    for sx in (-1, 1):
        add_box(f"sode_{sx}", size=(0.055, 0.22, 0.22), loc=(sx * 0.25, 0, 0.58), rot=(0, sx * -0.25, 0), m=m_lac, bevel=0.012)
        add_box(f"sode_t_{sx}", size=(0.065, 0.23, 0.04), loc=(sx * 0.25, 0, 0.66), rot=(0, sx * -0.25, 0), m=m_gd)
    # Iconic Samurai Kabuto Helmet with flared shikoro neck-guard & Golden Crescent Maedate Crest!
    hz = 0.80
    add_sphere("kabuto_d", r=0.135, segs=12, rings=8, scale=(1.05, 1.05, 0.85), loc=(0, 0, hz + 0.05), m=m_lac)
    add_lathe("shikoro", [(0.19, hz - 0.05), (0.14, hz + 0.04)], sides=10, m=m_lac)
    add_box("menpo", size=(0.15, 0.08, 0.09), loc=(0, -0.09, hz - 0.03), m=m_dk, bevel=0.018)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.022, segs=6, rings=4, loc=(sx * 0.045, -0.115, hz + 0.01), m=m_vd)
        # V-shaped Golden Crescent Kabuto Crest!
        add_blade(f"cres_{sx}", length=0.28, width=0.048, thickness=0.016, loc=(0, -0.125, hz + 0.11), rot=(0.15, sx * -0.68, 0), m=m_gd)
    # Long Curved Glowing Void Katana / Nodachi
    add_cylinder("tsuka", r1=0.020, r2=0.020, depth=0.26, verts=6, loc=(0.27, -0.20, 0.40), rot=(0.32, 0, 0), m=m_dk)
    add_cylinder("tsuba", r1=0.065, r2=0.065, depth=0.02, verts=10, loc=(0.27, -0.24, 0.52), rot=(0.32, 0, 0), m=m_gd)
    add_blade("katana", length=0.92, width=0.065, thickness=0.020, loc=(0.27, -0.24, 0.53), rot=(0.32, 0, 0), m=m_vd, curve_y=-0.12)
    finalize_and_export(_out("void_executioner"), target_height=1.12)


def build_ceifador():
    """Tattered Crimson/Black Grim Reaper with pale skull-mask, hooded cowl & blood-scythe."""
    clear_scene()
    m_blk = mat("hcf_bk", 0x111115, roughness=0.78)
    m_red = mat("hcf_rd", 0x7f1d1d, roughness=0.65)
    m_bn = mat("hcf_bn", 0xf1f5f9, roughness=0.50)
    m_gl = mat("hcf_gl", 0xef4444, roughness=0.10, emission=0xff2222, emission_strength=2.8)
    _base_hero(m_blk, m_red, m_gl, m_bn, m_blk, robe=True, cape_m=m_red)
    hz = 0.80
    add_sphere("hood", r=0.155, segs=10, rings=8, scale=(1.02, 1.22, 1.12), loc=(0, 0.03, hz + 0.02), m=m_blk)
    add_sphere("skull_m", r=0.108, segs=10, rings=8, loc=(0, -0.04, hz), m=m_bn)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.024, segs=6, rings=4, loc=(sx * 0.042, -0.135, hz + 0.01), m=m_gl)
    # Blood-red curved Soul Scythe
    add_cylinder("spole", r1=0.024, r2=0.024, depth=1.22, verts=8, loc=(0.27, -0.20, 0.60), rot=(0.18, 0, 0), m=m_blk)
    add_blade("scythe", length=0.64, width=0.11, thickness=0.025, loc=(0.27, -0.30, 1.14), rot=(0.15, -1.38, 0.2), m=m_gl, curve_y=-0.18)
    finalize_and_export(_out("ceifador"), target_height=1.14)


# ===========================================================================
# RANGED & STEALTH HEROES (9-13)
# ===========================================================================

def build_archer():
    """Forest-green hooded Ranger with wooden longbow, nocked emerald arrow & back quiver."""
    clear_scene()
    m_gr = mat("har_gr", 0x15803d, roughness=0.72)
    m_lt = mat("har_lt", 0x573418, roughness=0.80)
    m_gd = mat("har_gd", 0xd97706, roughness=0.30, metallic=0.75)
    m_sk = mat("har_sk", 0xf1c29b, roughness=0.70)
    m_gl = mat("har_gl", 0x4ade80, roughness=0.14, emission=0x22c55e, emission_strength=2.5)
    _base_hero(m_gr, m_lt, m_gd, m_sk, m_lt, coat=True, cape_m=m_gr)
    hz = 0.80
    _face_eyes(hz, m_sk, m_gl)
    add_sphere("hood", r=0.14, segs=10, rings=8, scale=(1.02, 1.15, 1.05), loc=(0, 0.03, hz + 0.02), m=m_gr)
    add_cone("htip", r=0.09, depth=0.20, verts=6, loc=(0, 0.14, hz + 0.05), rot=(-1.1, 0, 0), m=m_gr)
    add_tube_path("longbow", [(-0.26, -0.18, 0.86), (-0.34, -0.26, 0.66), (-0.32, -0.22, 0.48), (-0.34, -0.26, 0.30), (-0.26, -0.18, 0.14)], 0.020, sides=6, m=m_lt)
    add_cylinder("arrow", r1=0.012, r2=0.012, depth=0.50, verts=6, loc=(-0.10, -0.28, 0.48), rot=(math.pi / 2, 0, 0.25), m=m_gl)
    add_cylinder("quiver", r1=0.062, r2=0.052, depth=0.38, verts=8, loc=(0.08, 0.17, 0.56), rot=(0.15, 0.35, 0), m=m_lt)
    finalize_and_export(_out("archer"), target_height=1.08)


def build_sniper():
    """Dark teal tactical Marksman in long trenchcoat, wide cap + glowing scope monocle & precision rifle."""
    clear_scene()
    m_ct = mat("hsn_ct", 0x1e293b, roughness=0.68)
    m_tl = mat("hsn_tl", 0x0f766e, roughness=0.58)
    m_mt = mat("hsn_mt", 0x475569, roughness=0.28, metallic=0.88)
    m_sk = mat("hsn_sk", 0xf1c29b, roughness=0.70)
    m_gl = mat("hsn_gl", 0x2dd4bf, roughness=0.10, emission=0x14b8a6, emission_strength=2.8)
    _base_hero(m_ct, m_tl, m_gl, m_sk, m_mt, coat=True, cape_m=m_ct)
    hz = 0.80
    _face_eyes(hz, m_sk, m_gl)
    # Tactical peaked cap + glowing targeting monocle
    add_cylinder("cap", r1=0.128, r2=0.120, depth=0.10, verts=10, loc=(0, 0, hz + 0.09), m=m_tl)
    add_box("bill", size=(0.18, 0.14, 0.025), loc=(0, -0.12, hz + 0.06), m=m_ct, bevel=0.006)
    add_cylinder("monocle", r1=0.042, r2=0.042, depth=0.035, verts=10, loc=(0.048, -0.12, hz + 0.01), rot=(math.pi / 2, 0, 0), m=m_gl)
    # Long precision scoped sniper rifle!
    add_box("stock", size=(0.055, 0.28, 0.095), loc=(0.20, -0.14, 0.44), m=m_ct, bevel=0.012)
    add_cylinder("barrel", r1=0.024, r2=0.020, depth=0.84, verts=8, loc=(0.20, -0.54, 0.47), rot=(math.pi / 2, 0, 0), m=m_mt)
    add_cylinder("scope", r1=0.028, r2=0.028, depth=0.28, verts=8, loc=(0.20, -0.34, 0.54), rot=(math.pi / 2, 0, 0), m=m_gl)
    finalize_and_export(_out("sniper"), target_height=1.08)


def build_canhoneiro():
    """Stocky Demolitionist with blast goggles, POWDER KEG ON BACK & huge brass hand-cannon!"""
    clear_scene()
    m_ct = mat("hcn_ct", 0x9a3412, roughness=0.68)
    m_lt = mat("hcn_lt", 0x451a03, roughness=0.82)
    m_ir = mat("hcn_ir", 0x292524, roughness=0.32, metallic=0.88)
    m_gd = mat("hcn_gd", 0xf59e0b, roughness=0.25, metallic=0.88)
    m_sk = mat("hcn_sk", 0xe5b28a, roughness=0.70)
    m_gl = mat("hcn_gl", 0xf97316, roughness=0.12, emission=0xff5500, emission_strength=3.0)
    _base_hero(m_ct, m_lt, m_gd, m_sk, m_ir, armored=True, stout=True)
    hz = 0.80
    add_sphere("head", r=0.12, segs=10, rings=8, loc=(0, 0, hz), m=m_sk)
    add_torus("bandana", major_r=0.125, minor_r=0.025, loc=(0, 0, hz + 0.06), m=m_ct)
    for sx in (-1, 1):
        add_cylinder(f"gog_{sx}", r1=0.042, r2=0.042, depth=0.035, verts=10, loc=(sx * 0.052, -0.115, hz + 0.02), rot=(math.pi / 2, 0, 0), m=m_gd)
        add_sphere(f"lns_{sx}", r=0.030, segs=8, rings=6, loc=(sx * 0.052, -0.13, hz + 0.02), m=m_gl)
    # Wooden Black-Powder Keg strapped on back!
    add_cylinder("keg", r1=0.14, r2=0.14, depth=0.34, verts=10, loc=(0, 0.22, 0.56), m=m_lt, bevel=0.015)
    add_torus("keg_b1", major_r=0.145, minor_r=0.014, loc=(0, 0.22, 0.65), m=m_ir)
    add_torus("keg_b2", major_r=0.145, minor_r=0.014, loc=(0, 0.22, 0.47), m=m_ir)
    # Huge Brass Hand-Cannon cradled in front!
    add_cylinder("cannon", r1=0.115, r2=0.082, depth=0.66, verts=12, loc=(0.24, -0.38, 0.46), rot=(math.pi / 2, 0, 0), m=m_ir, bevel=0.018)
    add_torus("crim", major_r=0.112, minor_r=0.024, loc=(0.24, -0.70, 0.46), rot=(math.pi / 2, 0, 0), m=m_gd)
    add_sphere("cglow", r=0.072, segs=8, rings=6, loc=(0.24, -0.70, 0.46), m=m_gl)
    finalize_and_export(_out("canhoneiro"), target_height=1.08)


def build_assassin():
    """Sleek dark-violet Shadow Assassin with ninja mask, billowing scarf & dual poison daggers."""
    clear_scene()
    m_dk = mat("has_dk", 0x18181b, roughness=0.68)
    m_pp = mat("has_pp", 0x581c87, roughness=0.58)
    m_ps = mat("has_ps", 0x22c55e, roughness=0.12, emission=0x16a34a, emission_strength=2.6)
    m_ey = mat("has_ey", 0xc084fc, roughness=0.12, emission=0xa855f7, emission_strength=2.6)
    _base_hero(m_dk, m_pp, m_pp, m_dk, m_dk, cape_m=m_pp)
    hz = 0.80
    add_sphere("nmask", r=0.122, segs=10, rings=8, loc=(0, 0, hz), m=m_dk)
    add_torus("scarf_n", major_r=0.13, minor_r=0.036, loc=(0, 0, hz - 0.08), m=m_pp)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.022, segs=6, rings=4, loc=(sx * 0.044, -0.115, hz + 0.01), m=m_ey)
        add_blade(f"dag_{sx}", length=0.44, width=0.06, thickness=0.018, loc=(sx * 0.25, -0.22, 0.42), rot=(0.95, sx * 0.22, 0), m=m_ps, curve_y=-0.06)
    finalize_and_export(_out("assassin"), target_height=1.06)


def build_shinobi_ruptura():
    """Cyber-Shinobi with glowing digital visor, neon pixel scarf & twin cyan/magenta glitch tanto blades."""
    clear_scene()
    m_ob = mat("hsr_ob", 0x090d1a, roughness=0.28, metallic=0.78)
    m_cy = mat("hsr_cy", 0x06b6d4, roughness=0.10, emission=0x06b6d4, emission_strength=2.8)
    m_mg = mat("hsr_mg", 0xec4899, roughness=0.10, emission=0xec4899, emission_strength=2.8)
    _base_hero(m_ob, m_ob, m_cy, m_ob, m_ob)
    hz = 0.80
    add_sphere("head", r=0.122, segs=10, rings=8, loc=(0, 0, hz), m=m_ob)
    add_box("visor", size=(0.17, 0.04, 0.042), loc=(0, -0.118, hz + 0.01), m=m_mg)
    add_torus("hband", major_r=0.126, minor_r=0.018, loc=(0, 0, hz + 0.05), m=m_cy)
    # Floating pixel-glitch scarf trailing behind (+Y)
    for i in range(5):
        add_box(f"px_{i}", size=(0.10, 0.11, 0.035), loc=(i * 0.03, 0.16 + i * 0.10, 0.72 - i * 0.04), m=m_cy if i % 2 == 0 else m_mg)
    add_blade("t_r", length=0.52, width=0.06, thickness=0.02, loc=(0.25, -0.22, 0.42), rot=(0.85, 0.2, 0), m=m_cy)
    add_blade("t_l", length=0.52, width=0.06, thickness=0.02, loc=(-0.25, -0.22, 0.42), rot=(0.85, -0.2, 0), m=m_mg)
    finalize_and_export(_out("shinobi_ruptura"), target_height=1.08)


# ===========================================================================
# ALL 6 MAGES — EVERY SINGLE MAGE HAS A COMPLETELY UNIQUE DESIGN! (14-19)
# ===========================================================================

def build_mage():
    """Mago de Fogo: Classic Crimson Pyromage with TILTED WIDE-BRIM WIZARD HAT & Blazing Fireball Staff!"""
    clear_scene()
    m_rb = mat("hm_rb", 0x991b1b, roughness=0.68)
    m_or = mat("hm_or", 0xea580c, roughness=0.55)
    m_gd = mat("hm_gd", 0xf59e0b, roughness=0.26, metallic=0.88)
    m_sk = mat("hm_sk", 0xf1c29b, roughness=0.70)
    m_wd = mat("hm_wd", 0x573418, roughness=0.82)
    m_fr = mat("hm_fr", 0xff6b00, roughness=0.10, emission=0xff5500, emission_strength=3.0)
    _base_hero(m_rb, m_or, m_gd, m_sk, m_gd, robe=True, cape_m=m_or)
    hz = 0.80
    _face_eyes(hz, m_sk, m_fr)
    # Iconic wide-brimmed wizard hat (ONLY Fire Mage wears the classic wizard hat!)
    add_cylinder("brim", r1=0.28, r2=0.26, depth=0.028, verts=14, loc=(0, 0, hz + 0.09), rot=(0.10, -0.06, 0), m=m_rb)
    add_torus("hband", major_r=0.14, minor_r=0.022, loc=(0, 0, hz + 0.11), m=m_gd)
    add_tube_path("hcone", [(0, 0, hz + 0.10), (0.02, 0.03, hz + 0.28), (0.06, 0.12, hz + 0.44)], [0.14, 0.08, 0.012], sides=10, m=m_rb)
    # Gnarled Fire-Brazier Staff topped with blazing 3D fireball
    add_cylinder("staff", r1=0.024, r2=0.022, depth=1.10, verts=8, loc=(0.25, -0.19, 0.55), m=m_wd)
    add_torus("ring", major_r=0.095, minor_r=0.018, loc=(0.25, -0.19, 1.12), rot=(math.pi / 2, 0, 0), m=m_gd)
    add_icosphere("fireball", r=0.09, subdiv=1, loc=(0.25, -0.19, 1.14), m=m_fr, jitter=0.2, seed=4)
    finalize_and_export(_out("mage"), target_height=1.14)


def build_ice_mage():
    """Mago de Gelo: Frost-White Fur-Lined Mantle, JAGGED ICE TIARA CROWN (NO wizard hat!) & Icicle Scepter!"""
    clear_scene()
    m_ice = mat("him_ic", 0x0284c7, roughness=0.38, metallic=0.22)
    m_fur = mat("him_fr", 0xf0f9ff, roughness=0.82)
    m_cr = mat("him_cr", 0x7dd3fc, roughness=0.10, emission=0x38bdf8, emission_strength=2.6)
    m_sk = mat("him_sk", 0xe0f2fe, roughness=0.65)
    _base_hero(m_ice, m_fur, m_cr, m_sk, m_cr, robe=True, cape_m=m_fur)
    # Thick snowy fur shoulder collar
    add_torus("fur_col", major_r=0.21, minor_r=0.055, loc=(0, 0, 0.65), m=m_fur)
    hz = 0.80
    _face_eyes(hz, m_sk, m_cr)
    add_sphere("hair", r=0.122, segs=10, rings=8, scale=(1.02, 1.12, 0.90), loc=(0, 0.02, hz + 0.02), m=m_fur)
    # Jagged Crystalline Ice Crown (5 crystal spires)
    for i in range(-2, 3):
        add_crystal_prism(f"icr_{i}", r=0.025, h=0.16 - abs(i) * 0.025, sides=4, tip_h=0.06, loc=(i * 0.048, -0.06 + abs(i) * 0.02, hz + 0.09), rot=(0, -i * 0.2, 0), m=m_cr)
    # Floating frost crystal shards flanking shoulders
    for sx in (-1, 1):
        add_crystal_prism(f"fsh_{sx}", r=0.042, h=0.22, sides=5, tip_h=0.08, loc=(sx * 0.34, 0.08, 0.72), m=m_cr)
    # Crystal Icicle Scepter
    add_cylinder("scep", r1=0.022, r2=0.020, depth=1.08, verts=6, loc=(0.25, -0.19, 0.54), m=m_fur)
    add_crystal_prism("itop", r=0.075, h=0.30, sides=6, tip_h=0.12, loc=(0.25, -0.19, 1.04), m=m_cr)
    finalize_and_export(_out("ice_mage"), target_height=1.14)


def build_electric_mage():
    """Mago Elétrico: Storm-Coat, TWIN BRASS TESLA COIL BACKPACK, Spiky Storm Circlet & Lightning Fork Staff!"""
    clear_scene()
    m_nv = mat("hem_nv", 0x1e1b4b, roughness=0.52)
    m_br = mat("hem_br", 0xd97706, roughness=0.24, metallic=0.90)
    m_lt = mat("hem_lt", 0xfacc15, roughness=0.10, emission=0xfde047, emission_strength=3.0)
    m_sk = mat("hem_sk", 0xf1c29b, roughness=0.70)
    _base_hero(m_nv, m_br, m_lt, m_sk, m_br, coat=True, cape_m=m_nv)
    hz = 0.80
    _face_eyes(hz, m_sk, m_lt)
    # Swept spiky lightning-hair & brass storm visor-circlet
    for i in range(-2, 3):
        add_cone(f"hair_{i}", r=0.042, depth=0.18, verts=5, loc=(i * 0.04, 0.04, hz + 0.11), rot=(-0.4, -i * 0.3, 0), m=m_lt)
    # Twin Brass Tesla Coils mounted on back (+Y)!
    for sx in (-0.13, 0.13):
        add_cylinder(f"tc_{sx}", r1=0.045, r2=0.045, depth=0.32, verts=8, loc=(sx, 0.19, 0.66), m=m_br)
        for rz in (0.62, 0.70, 0.78):
            add_torus(f"tcr_{sx}_{rz}", major_r=0.068, minor_r=0.012, loc=(sx, 0.19, rz), m=m_lt)
        add_sphere(f"tcb_{sx}", r=0.055, segs=8, rings=6, loc=(sx, 0.19, 0.86), m=m_lt)
    # Forked Lightning Storm Rod
    add_cylinder("rod", r1=0.024, r2=0.022, depth=1.06, verts=8, loc=(0.25, -0.19, 0.54), m=m_br)
    add_tube_path("bolt", [(0.25, -0.19, 1.04), (0.33, -0.19, 1.15), (0.18, -0.19, 1.24), (0.28, -0.19, 1.36)], [0.028, 0.022, 0.018, 0.006], sides=4, m=m_lt, smooth=False)
    finalize_and_export(_out("electric_mage"), target_height=1.16)


def build_wind_mage():
    """Mago de Vento: Airy Emerald/White Nomad Silks hovering on a SWIRLING WIND VORTEX + Feathered Headband + Zephyr Harp-Staff!"""
    clear_scene()
    m_em = mat("hwm_em", 0x059669, roughness=0.58)
    m_wh = mat("hwm_wh", 0xecfdf5, roughness=0.52)
    m_gl = mat("hwm_gl", 0x34d399, roughness=0.12, emission=0x10b981, emission_strength=2.6)
    m_sk = mat("hwm_sk", 0xf1c29b, roughness=0.70)
    # Swirling Wind Vortex cushion under feet!
    for i, (rr, zz) in enumerate([(0.30, 0.05), (0.24, 0.14), (0.18, 0.23)]):
        add_torus(f"vort_{i}", major_r=rr, minor_r=0.022, major_segs=18, loc=(0, 0, zz), rot=(0.15, i * 0.2, 0), m=m_gl if i % 2 == 0 else m_wh)
    _base_hero(m_em, m_wh, m_gl, m_sk, m_wh, robe=True, cape_m=m_wh)
    hz = 0.80
    _face_eyes(hz, m_sk, m_gl)
    # Sky-nomad turban + tall swept green wing-feathers!
    add_torus("turban", major_r=0.125, minor_r=0.042, loc=(0, 0, hz + 0.06), m=m_wh)
    for sx in (-1, 1):
        add_blade(f"wfea_{sx}", length=0.22, width=0.055, thickness=0.015, loc=(sx * 0.12, 0.02, hz + 0.08), rot=(0.35, sx * -0.55, 0), m=m_gl)
    # Curved Zephyr Crescent Wind-Staff
    add_cylinder("wstaff", r1=0.022, r2=0.022, depth=1.08, verts=8, loc=(0.25, -0.19, 0.56), m=m_wh)
    add_torus("wloop", major_r=0.13, minor_r=0.022, loc=(0.25, -0.19, 1.16), rot=(math.pi / 2, 0, 0), m=m_gl)
    finalize_and_export(_out("wind_mage"), target_height=1.14)


def build_rune_mage():
    """Mago Rúnico: Deep Violet/Gold Geometric Scholar with ORBITING STONE RUNE TABLETS & Rune-Cube Staff!"""
    clear_scene()
    m_pp = mat("hrm_pp", 0x4c1d95, roughness=0.58)
    m_gd = mat("hrm_gd", 0xfbbf24, roughness=0.24, metallic=0.90)
    m_gl = mat("hrm_gl", 0xe879f9, roughness=0.10, emission=0xc084fc, emission_strength=2.8)
    m_st = mat("hrm_st", 0x334155, roughness=0.65)
    m_sk = mat("hrm_sk", 0xf1c29b, roughness=0.70)
    _base_hero(m_pp, m_gd, m_gd, m_sk, m_gd, robe=True, cape_m=m_pp)
    # Tall angular arcane scholar collar
    add_lathe("scollar", [(0.16, 0.65), (0.25, 0.86)], sides=6, m=m_gd, cap_top=False)
    hz = 0.80
    _face_eyes(hz, m_sk, m_gl)
    add_box("scholar_cap", size=(0.24, 0.24, 0.03), loc=(0, 0, hz + 0.13), rot=(0, 0, math.pi / 4), m=m_pp, bevel=0.008)
    # 4 floating stone rune-tablets orbiting waist/shoulders
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + 0.4
        add_box(f"rtab_{i}", size=(0.09, 0.025, 0.15), loc=(math.cos(a) * 0.36, math.sin(a) * 0.36, 0.56 + (i % 2) * 0.14), rot=(0, 0, a + math.pi / 2), m=m_st, bevel=0.006)
        add_box(f"rgly_{i}", size=(0.04, 0.035, 0.08), loc=(math.cos(a) * 0.36, math.sin(a) * 0.36, 0.56 + (i % 2) * 0.14), rot=(0, 0, a + math.pi / 2), m=m_gl)
    # Geometric Floating-Cube Rune Staff
    add_cylinder("staff", r1=0.022, r2=0.022, depth=1.04, verts=6, loc=(0.26, -0.19, 0.52), m=m_gd)
    add_box("rcube", size=(0.13, 0.13, 0.13), loc=(0.26, -0.19, 1.14), rot=(0.6, 0.7, 0.3), m=m_gl, bevel=0.01)
    finalize_and_export(_out("rune_mage"), target_height=1.14)


def build_omnimage():
    """Omnimago: Celestial White/Gold Archmage crowned with Sunburst & 4 DISTINCT ELEMENTAL ORBS arcing behind!"""
    clear_scene()
    m_wh = mat("hom_wh", 0xf8fafc, roughness=0.35, metallic=0.25)
    m_pp = mat("hom_pp", 0x5b21b6, roughness=0.50)
    m_gd = mat("hom_gd", 0xfbbf24, roughness=0.20, metallic=0.92)
    m_sk = mat("hom_sk", 0xf1c29b, roughness=0.70)
    m_gl = mat("hom_gl", 0xfef08a, roughness=0.10, emission=0xfde047, emission_strength=3.0)
    _base_hero(m_wh, m_pp, m_gd, m_sk, m_gd, robe=True, cape_m=m_pp)
    hz = 0.80
    _face_eyes(hz, m_sk, m_gl)
    # Celestial Sunburst Halo Crown
    add_torus("ocrown", major_r=0.13, minor_r=0.02, loc=(0, 0, hz + 0.09), m=m_gd)
    for i in range(6):
        a = (2 * math.pi * i) / 6.0
        add_cone(f"ray_{i}", r=0.022, depth=0.14, verts=4, loc=(math.cos(a) * 0.13, math.sin(a) * 0.13, hz + 0.17), m=m_gd)
    # 4 Elemental Orbs (Fire, Ice, Wind, Lightning) in a grand arc BEHIND shoulders (+Y = +0.16)
    elem_cols = [0xf97316, 0x38bdf8, 0x34d399, 0xfacc15]
    for i, col in enumerate(elem_cols):
        ang = -1.1 + i * (2.2 / 3.0)
        mc = mat(f"hom_e_{i}", col, roughness=0.10, emission=col, emission_strength=3.0)
        add_sphere(f"eorb_{i}", r=0.068, segs=10, rings=8, loc=(math.sin(ang) * 0.42, 0.16, 0.72 + math.cos(ang) * 0.36), m=mc)
    add_torus("oarc", major_r=0.42, minor_r=0.015, loc=(0, 0.16, 0.72), rot=(math.pi / 2, 0, 0), m=m_gd)
    # Twin-Crystal Omnistaff
    add_cylinder("staff", r1=0.024, r2=0.024, depth=1.18, verts=8, loc=(0.26, -0.19, 0.59), m=m_gd)
    add_crystal_prism("topc", r=0.065, h=0.26, sides=6, tip_h=0.10, loc=(0.26, -0.19, 1.12), m=m_gl)
    finalize_and_export(_out("omnimage"), target_height=1.18)


# ===========================================================================
# SUPPORT, NATURE, SPIRIT, SUMMON & SPECIALIST HEROES (20-29)
# ===========================================================================

def build_cleric():
    """Curandeiro: Sacred White/Gold Healer with CLERICAL MITRE/VEIL, Winged Sun-Cross Staff & Holy Chalice!"""
    clear_scene()
    m_wh = mat("hcl_wh", 0xf8fafc, roughness=0.58)
    m_gd = mat("hcl_gd", 0xf59e0b, roughness=0.22, metallic=0.90)
    m_gl = mat("hcl_gl", 0xfde047, roughness=0.10, emission=0xfef08a, emission_strength=2.8)
    m_sk = mat("hcl_sk", 0xf1c29b, roughness=0.70)
    _base_hero(m_wh, m_gd, m_gd, m_sk, m_gd, robe=True, cape_m=m_wh)
    hz = 0.80
    _face_eyes(hz, m_sk, m_gl)
    # Clerical Veil + Gold-trimmed Mitre (distinct from wizard hat!)
    add_sphere("veil", r=0.135, segs=10, rings=8, scale=(1.05, 1.12, 1.0), loc=(0, 0.03, hz + 0.02), m=m_wh)
    add_box("mitre", size=(0.15, 0.10, 0.20), loc=(0, 0.01, hz + 0.18), m=m_wh, bevel=0.025)
    add_box("mcross", size=(0.04, 0.11, 0.12), loc=(0, 0.01, hz + 0.18), m=m_gd, bevel=0.005)
    # Holy Chalice glowing in left hand + Winged Sun-Cross Staff in right
    add_lathe("chalice", [(0.05, 0.42), (0.02, 0.48), (0.075, 0.56)], sides=10, loc=(-0.24, -0.22, 0), m=m_gd)
    add_sphere("heal_l", r=0.055, segs=8, rings=6, loc=(-0.24, -0.22, 0.58), m=m_gl)
    add_cylinder("staff", r1=0.022, r2=0.022, depth=1.10, verts=8, loc=(0.25, -0.19, 0.55), m=m_gd)
    add_box("cross_h", size=(0.24, 0.035, 0.045), loc=(0.25, -0.19, 1.06), m=m_gd, bevel=0.008)
    add_sphere("sun_g", r=0.065, segs=10, rings=8, loc=(0.25, -0.19, 1.06), m=m_gl)
    finalize_and_export(_out("cleric"), target_height=1.14)


def build_druid():
    """Druída: Mossy Leaf-Cloak Guardian with BRANCHING STAG ANTLERS & Living Tree-Branch Staff!"""
    clear_scene()
    m_gr = mat("hdr_gr", 0x166534, roughness=0.78)
    m_bk = mat("hdr_bk", 0x573418, roughness=0.88)
    m_lf = mat("hdr_lf", 0x4ade80, roughness=0.35, emission=0x22c55e, emission_strength=1.5)
    m_sk = mat("hdr_sk", 0xf1c29b, roughness=0.70)
    _base_hero(m_gr, m_bk, m_lf, m_sk, m_bk, robe=True, cape_m=m_gr)
    hz = 0.80
    _face_eyes(hz, m_sk, m_lf)
    add_torus("leaf_cr", major_r=0.125, minor_r=0.028, loc=(0, 0, hz + 0.08), m=m_lf)
    # Branching Stag Antlers!
    for sx in (-1, 1):
        add_tube_path(f"ant_{sx}", [(sx * 0.08, 0, hz + 0.10), (sx * 0.18, 0.02, hz + 0.24), (sx * 0.26, 0.04, hz + 0.36)], [0.026, 0.018, 0.006], sides=6, m=m_bk)
        add_tube_path(f"antb_{sx}", [(sx * 0.16, 0.02, hz + 0.21), (sx * 0.12, -0.04, hz + 0.32)], [0.016, 0.005], sides=5, m=m_bk)
    # Gnarled Living Tree Staff with glowing leaf-orb
    add_tube_path("tstaff", [(0.25, -0.19, 0.04), (0.27, -0.20, 0.56), (0.24, -0.22, 1.06), (0.32, -0.22, 1.20)], [0.028, 0.025, 0.024, 0.014], sides=7, m=m_bk)
    add_icosphere("leaf_orb", r=0.10, subdiv=1, loc=(0.28, -0.22, 1.15), m=m_lf, jitter=0.2, seed=7)
    finalize_and_export(_out("druid"), target_height=1.16)


def build_xama():
    """Xamã: Tribal Turquoise Spirit-Walker with LARGE CARVED TIKI MASK, Feathered Headdress & Spirit Totem Pole!"""
    clear_scene()
    m_tl = mat("hxm_tl", 0x0f766e, roughness=0.68)
    m_wd = mat("hxm_wd", 0x78350f, roughness=0.82)
    m_or = mat("hxm_or", 0xf97316, roughness=0.55)
    m_gl = mat("hxm_gl", 0x2dd4bf, roughness=0.10, emission=0x2dd4bf, emission_strength=2.8)
    m_sk = mat("hxm_sk", 0xd69e7e, roughness=0.72)
    _base_hero(m_tl, m_wd, m_or, m_sk, m_wd, robe=True, stout=True)
    hz = 0.81
    # Large Carved Wooden Tribal Tiki Spirit Mask + Colorful Feather Headdress!
    add_box("tiki_m", size=(0.24, 0.18, 0.28), loc=(0, -0.03, hz + 0.02), m=m_wd, bevel=0.03)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, segs=8, rings=6, loc=(sx * 0.06, -0.125, hz + 0.04), m=m_gl)
    for i in range(-3, 4):
        add_box(f"fth_{i}", size=(0.04, 0.025, 0.22 - abs(i) * 0.02), loc=(i * 0.055, 0.04, hz + 0.22), rot=(0, -i * 0.22, 0), m=m_or if i % 2 == 0 else m_gl, bevel=0.008)
    # Tall Carved Spirit Totem Pole in right hand!
    add_cylinder("tpole", r1=0.055, r2=0.050, depth=1.08, verts=8, loc=(0.30, -0.20, 0.54), m=m_wd)
    add_box("twings", size=(0.32, 0.05, 0.11), loc=(0.30, -0.20, 0.90), m=m_or, bevel=0.012)
    add_crystal_prism("tgem", r=0.068, h=0.24, sides=6, tip_h=0.09, loc=(0.30, -0.20, 1.02), m=m_gl)
    finalize_and_export(_out("xama"), target_height=1.14)


def build_necromancer():
    """Necromante: Macabre Black/Emerald Lich Robe, Bone Ribcage Pauldrons, Bone Crown & Skull-Topped Staff!"""
    clear_scene()
    m_bk = mat("hnc_bk", 0x111115, roughness=0.72)
    m_em = mat("hnc_em", 0x064e3b, roughness=0.62)
    m_bn = mat("hnc_bn", 0xe2e8f0, roughness=0.52)
    m_gl = mat("hnc_gl", 0x10b981, roughness=0.10, emission=0x34d399, emission_strength=3.0)
    _base_hero(m_bk, m_em, m_bn, m_bn, m_bn, robe=True, cape_m=m_em)
    # Sculpted Bone Ribcage on Chest
    for rz in (0.48, 0.54, 0.60):
        add_box(f"rib_{rz}", size=(0.24, 0.04, 0.025), loc=(0, -0.17, rz), m=m_bn, bevel=0.006)
    hz = 0.80
    add_sphere("skull", r=0.115, segs=10, rings=8, loc=(0, 0, hz), m=m_bn)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.026, segs=6, rings=4, loc=(sx * 0.045, -0.108, hz + 0.01), m=m_gl)
    # Jagged Bone Crown
    for i in range(6):
        a = (2 * math.pi * i) / 6.0
        add_cone(f"bcr_{i}", r=0.024, depth=0.14, verts=4, loc=(math.cos(a) * 0.11, math.sin(a) * 0.11, hz + 0.14), m=m_bn)
    # Skull-topped Bone Staff + floating emerald ghost-skull over left hand!
    add_cylinder("staff", r1=0.022, r2=0.022, depth=1.10, verts=7, loc=(0.25, -0.19, 0.55), m=m_bn)
    add_sphere("st_sk", r=0.085, segs=10, rings=8, loc=(0.25, -0.19, 1.14), m=m_bn)
    add_sphere("st_ey", r=0.065, segs=8, rings=6, loc=(0.25, -0.22, 1.14), m=m_gl)
    add_sphere("ghost_sk", r=0.075, segs=10, rings=8, loc=(-0.28, -0.22, 0.62), m=m_gl)
    finalize_and_export(_out("necromancer"), target_height=1.14)


def build_invocador():
    """Invocador: Royal Purple/Gold Conjurer with CRESCENT DIADEM, Open Floating Grimoire & Summoning Portal!"""
    clear_scene()
    m_pp = mat("hiv_pp", 0x6d28d9, roughness=0.55)
    m_dk = mat("hiv_dk", 0x2e1065, roughness=0.65)
    m_gd = mat("hiv_gd", 0xf59e0b, roughness=0.22, metallic=0.90)
    m_gl = mat("hiv_gl", 0xe879f9, roughness=0.10, emission=0xc084fc, emission_strength=3.0)
    m_sk = mat("hiv_sk", 0xf1c29b, roughness=0.70)
    _base_hero(m_pp, m_dk, m_gd, m_sk, m_gd, robe=True, cape_m=m_dk)
    hz = 0.80
    _face_eyes(hz, m_sk, m_gl)
    add_sphere("hair", r=0.122, segs=10, rings=8, scale=(1.02, 1.1, 0.85), loc=(0, 0.02, hz + 0.03), m=m_dk)
    # Crescent-Moon Horned Diadem
    for sx in (-1, 1):
        add_tube_path(f"diad_{sx}", [(0, -0.11, hz + 0.09), (sx * 0.11, -0.08, hz + 0.15), (sx * 0.14, -0.04, hz + 0.26)], [0.022, 0.018, 0.005], sides=6, m=m_gd)
    # Open Floating Grimoire (left) + Glowing Miniature Summoning Portal Ring (right)!
    add_box("bk_l", size=(0.14, 0.025, 0.21), loc=(-0.20, -0.26, 0.50), rot=(0.35, 0.4, 0), m=m_gd, bevel=0.006)
    add_box("bk_r", size=(0.14, 0.025, 0.21), loc=(-0.31, -0.26, 0.50), rot=(0.35, -0.4, 0), m=m_gd, bevel=0.006)
    add_torus("portal_r", major_r=0.15, minor_r=0.022, major_segs=18, loc=(0.30, -0.26, 0.62), rot=(math.pi / 2, 0, -0.3), m=m_gd)
    add_sphere("portal_c", r=0.11, segs=10, rings=8, scale=(1, 0.25, 1), loc=(0.30, -0.26, 0.62), rot=(0, 0, -0.3), m=m_gl)
    finalize_and_export(_out("invocador"), target_height=1.12)


def build_bard():
    """Bardo: Flamboyant Crimson/Cream Doublet, JAUNTY FEATHERED CAVALIER HAT & Wooden Lute!"""
    clear_scene()
    m_cr = mat("hbd_cr", 0xbe123c, roughness=0.58)
    m_cm = mat("hbd_cm", 0xfef3c7, roughness=0.65)
    m_gd = mat("hbd_gd", 0xf59e0b, roughness=0.24, metallic=0.88)
    m_wd = mat("hbd_wd", 0x92400e, roughness=0.70)
    m_sk = mat("hbd_sk", 0xf1c29b, roughness=0.70)
    m_gl = mat("hbd_gl", 0xfbbf24, roughness=0.12, emission=0xf59e0b, emission_strength=2.6)
    _base_hero(m_cr, m_cm, m_gd, m_sk, m_gd, coat=True, cape_m=m_cr)
    hz = 0.80
    _face_eyes(hz, m_sk, m_gl)
    # Jaunty Tilted Feathered Cavalier Hat!
    add_cylinder("brim", r1=0.25, r2=0.24, depth=0.024, verts=14, loc=(0, 0, hz + 0.09), rot=(0.12, -0.22, 0), m=m_cr)
    add_sphere("crown", r=0.13, segs=10, rings=8, scale=(1, 1.05, 0.72), loc=(0, 0, hz + 0.13), m=m_cr)
    add_blade("feather", length=0.34, width=0.075, thickness=0.018, loc=(0.14, 0.02, hz + 0.14), rot=(-0.25, -0.45, 0), m=m_cm, curve_y=0.08)
    # Sculpted Wooden Lute held across chest + floating golden musical note!
    add_sphere("lute_b", r=0.16, segs=12, rings=8, scale=(1.0, 0.45, 1.25), loc=(0.02, -0.22, 0.44), rot=(0, 0.55, 0), m=m_wd)
    add_box("lute_n", size=(0.055, 0.032, 0.42), loc=(0.24, -0.22, 0.64), rot=(0, -0.78, 0), m=m_gd, bevel=0.006)
    add_sphere("note_b", r=0.05, segs=8, rings=6, loc=(-0.24, -0.20, 0.90), m=m_gl)
    add_cylinder("note_s", r1=0.014, r2=0.014, depth=0.18, verts=6, loc=(-0.20, -0.20, 0.99), m=m_gl)
    finalize_and_export(_out("bard"), target_height=1.12)


def build_cartomante():
    """Cartomante: Stylish Burgundy/Violet Tailcoat, TALL MAGICIAN TOP HAT & 5 Floating Glowing Tarot Cards!"""
    clear_scene()
    m_pp = mat("hct_pp", 0x581c87, roughness=0.58)
    m_rg = mat("hct_rg", 0x9f1239, roughness=0.58)
    m_dk = mat("hct_dk", 0x111827, roughness=0.50)
    m_gd = mat("hct_gd", 0xfbbf24, roughness=0.22, metallic=0.90)
    m_gl = mat("hct_gl", 0xf472b6, roughness=0.10, emission=0xec4899, emission_strength=2.8)
    m_sk = mat("hct_sk", 0xf1c29b, roughness=0.70)
    _base_hero(m_pp, m_dk, m_gd, m_sk, m_gd, coat=True, cape_m=m_rg)
    hz = 0.80
    _face_eyes(hz, m_sk, m_gd)
    # Tall Magician's Top Hat with gold ribbon & glowing ace card tucked in band!
    add_cylinder("brim", r1=0.23, r2=0.23, depth=0.024, verts=14, loc=(0, 0, hz + 0.09), m=m_dk)
    add_cylinder("cyl", r1=0.125, r2=0.145, depth=0.28, verts=14, loc=(0, 0, hz + 0.24), m=m_dk, bevel=0.01)
    add_torus("band", major_r=0.132, minor_r=0.018, loc=(0, 0, hz + 0.13), m=m_rg)
    add_box("hat_card", size=(0.06, 0.014, 0.10), loc=(0.11, -0.08, hz + 0.17), rot=(0, -0.25, 0.3), m=m_gl)
    # Fan of 5 Glowing Floating Tarot Cards hovering in an arc in front!
    for i in range(-2, 3):
        ang = i * 0.32
        add_box(f"card_{i}", size=(0.09, 0.015, 0.15),
                loc=(math.sin(ang) * 0.34, -0.34 + abs(i) * 0.03, 0.56 - abs(i) * 0.03),
                rot=(0.1, -ang, 0), m=m_gl if i % 2 == 0 else m_gd, bevel=0.004)
    finalize_and_export(_out("cartomante"), target_height=1.14)


def build_alquimista():
    """Alquimista: Emerald Apothecary Coat, Brass Goggles, BACKPACK OF COLORFUL POTION VIALS & Bubbling Flask!"""
    clear_scene()
    m_em = mat("hal_em", 0x047857, roughness=0.65)
    m_lt = mat("hal_lt", 0x78350f, roughness=0.80)
    m_gd = mat("hal_gd", 0xf59e0b, roughness=0.26, metallic=0.86)
    m_sk = mat("hal_sk", 0xf1c29b, roughness=0.70)
    m_gn = mat("hal_gn", 0x4ade80, roughness=0.10, emission=0x22c55e, emission_strength=2.8)
    m_bl = mat("hal_bl", 0x38bdf8, roughness=0.10, emission=0x0ea5e9, emission_strength=2.6)
    m_pk = mat("hal_pk", 0xf472b6, roughness=0.10, emission=0xec4899, emission_strength=2.6)
    _base_hero(m_em, m_lt, m_gd, m_sk, m_gd, coat=True)
    hz = 0.80
    add_sphere("head", r=0.12, segs=10, rings=8, loc=(0, 0, hz), m=m_sk)
    add_box("mask", size=(0.14, 0.08, 0.08), loc=(0, -0.10, hz - 0.04), m=m_lt, bevel=0.018)
    for sx in (-1, 1):
        add_cylinder(f"gog_{sx}", r1=0.045, r2=0.045, depth=0.035, verts=10, loc=(sx * 0.052, -0.115, hz + 0.025), rot=(math.pi / 2, 0, 0), m=m_gd)
        add_sphere(f"lns_{sx}", r=0.032, segs=8, rings=6, loc=(sx * 0.052, -0.13, hz + 0.025), m=m_gn)
    # Apothecary Backpack stuffed with 3 colorful glowing glass potion vials!
    add_box("pack", size=(0.28, 0.16, 0.28), loc=(0, 0.20, 0.54), m=m_lt, bevel=0.02)
    for idx, (vx, vm) in enumerate([(-0.08, m_gn), (0.0, m_bl), (0.08, m_pk)]):
        add_cylinder(f"vial_{idx}", r1=0.036, r2=0.036, depth=0.18, verts=8, loc=(vx, 0.22, 0.74), m=vm)
    # Bubbling Round Alchemical Potion Flask held aloft in right hand
    add_sphere("flask_b", r=0.10, segs=12, rings=8, loc=(0.27, -0.22, 0.50), m=m_gn)
    add_cylinder("flask_n", r1=0.034, r2=0.038, depth=0.09, verts=8, loc=(0.27, -0.22, 0.61), m=m_gd)
    finalize_and_export(_out("alquimista"), target_height=1.08)


def build_artifice():
    """Artífice: Steampunk Copper Exosuit, Brass Welding Helmet, SPINNING GEAR PACK & Plasma Wrench!"""
    clear_scene()
    m_cp = mat("hat_cp", 0x9a3412, roughness=0.30, metallic=0.85)
    m_bz = mat("hat_bz", 0xd97706, roughness=0.25, metallic=0.88)
    m_st = mat("hat_st", 0x334155, roughness=0.35, metallic=0.85)
    m_gl = mat("hat_gl", 0x38bdf8, roughness=0.10, emission=0x0ea5e9, emission_strength=3.0)
    _base_hero(m_cp, m_st, m_bz, m_st, m_bz, armored=True, stout=True)
    hz = 0.81
    add_sphere("whelm", r=0.135, segs=12, rings=8, loc=(0, 0, hz), m=m_bz)
    add_box("wvisor", size=(0.17, 0.06, 0.07), loc=(0, -0.125, hz + 0.01), m=m_gl, bevel=0.01)
    # Interlocking Steampunk Gear Backpack on back (+Y)
    add_gear("bgear1", r_outer=0.22, thickness=0.035, teeth=10, loc=(0, 0.20, 0.60), rot=(math.pi / 2, 0, 0), m=m_bz)
    add_gear("bgear2", r_outer=0.13, thickness=0.035, teeth=8, loc=(0.18, 0.22, 0.78), rot=(math.pi / 2, 0, 0), m=m_st)
    # Oversized Plasma-Core Engineer Wrench
    add_cylinder("wsh", r1=0.030, r2=0.030, depth=0.76, verts=8, loc=(0.30, -0.20, 0.54), rot=(0.2, 0, 0), m=m_st)
    add_gear("whead", r_outer=0.15, thickness=0.045, teeth=8, loc=(0.30, -0.28, 0.92), rot=(math.pi / 2 + 0.2, 0, 0), m=m_bz)
    add_sphere("wcore", r=0.075, segs=10, rings=8, loc=(0.30, -0.28, 0.92), m=m_gl)
    finalize_and_export(_out("artifice"), target_height=1.10)


def build_dancarina_tempo():
    """Dançarina do Tempo: Graceful Swirling Cyan/Gold Silks, Hourglass Tiara, Dual Crescent Chakrams & Clock-Ring Halo!"""
    clear_scene()
    m_tl = mat("hdt_tl", 0x0e7490, roughness=0.42, metallic=0.25)
    m_cm = mat("hdt_cm", 0xfef3c7, roughness=0.52)
    m_gd = mat("hdt_gd", 0xfbbf24, roughness=0.20, metallic=0.92)
    m_gl = mat("hdt_gl", 0x22d3ee, roughness=0.10, emission=0x06b6d4, emission_strength=3.0)
    m_sk = mat("hdt_sk", 0xf1c29b, roughness=0.70)
    _base_hero(m_tl, m_cm, m_gd, m_sk, m_gd, robe=True, cape_m=m_cm)
    # Flowing spiral dancer ribbon circling around waist
    r_pts = [(math.cos(i * 0.65) * 0.30, math.sin(i * 0.65) * 0.30, 0.24 + i * 0.06) for i in range(9)]
    add_tube_path("ribbon", r_pts, 0.022, sides=6, m=m_gl, squash=(1.0, 0.35))
    hz = 0.80
    _face_eyes(hz, m_sk, m_gl)
    add_sphere("hair", r=0.122, segs=10, rings=8, scale=(1.0, 1.15, 0.95), loc=(0, 0.03, hz + 0.02), m=m_tl)
    # Golden Hourglass Tiara + Delicate Clock-Ring Halo behind (+Y)
    add_torus("tiara", major_r=0.125, minor_r=0.016, loc=(0, 0, hz + 0.08), m=m_gd)
    add_cone("hgt", r=0.035, depth=0.06, verts=6, loc=(0, -0.12, hz + 0.14), rot=(math.pi, 0, 0), m=m_gl)
    add_cone("hgb", r=0.035, depth=0.06, verts=6, loc=(0, -0.12, hz + 0.08), m=m_gl)
    add_torus("clock_h", major_r=0.34, minor_r=0.018, major_segs=24, loc=(0, 0.17, 0.78), rot=(math.pi / 2, 0, 0), m=m_gd)
    # Dual Glowing Crescent Clock-Chakrams in both hands!
    for sx in (-1, 1):
        add_torus(f"chak_{sx}", major_r=0.15, minor_r=0.022, major_segs=16, loc=(sx * 0.30, -0.22, 0.44), rot=(0.4, sx * 0.4, 0), m=m_gl)
    finalize_and_export(_out("dancarina_tempo"), target_height=1.12)


def main():
    print("=== Generating ALL 29 Unique Hero Classes (v2) ===")
    build_warrior()
    build_paladin()
    build_berserker()
    build_lancer()
    build_cavaleiro()
    build_arcane_knight()
    build_void_executioner()
    build_ceifador()
    build_archer()
    build_sniper()
    build_canhoneiro()
    build_assassin()
    build_shinobi_ruptura()
    build_mage()
    build_ice_mage()
    build_electric_mage()
    build_wind_mage()
    build_rune_mage()
    build_omnimage()
    build_cleric()
    build_druid()
    build_xama()
    build_necromancer()
    build_invocador()
    build_bard()
    build_cartomante()
    build_alquimista()
    build_artifice()
    build_dancarina_tempo()
    print("=== All 29 Unique Hero Classes Complete! ===")


if __name__ == "__main__":
    main()
