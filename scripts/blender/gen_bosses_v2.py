"""
KazCampaign 3D Boss & Mini-Boss Sculptor v2 (Blender 5.3)
Every single one of the 17 Bosses & Mini-Bosses (+ Cataclysm Avatar) has its own
100% unique, custom-sculpted silhouette — ZERO generic shared templates!
All models face -Y in Blender (+Z in Three.js) with wings/halos/capes cleanly at +Y (BACK).
"""
import math
import os
import sys
from mathutils import Vector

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
    add_bat_wing,
    add_feather_wing,
    add_razor_wing,
    add_gear,
    add_shield,
    add_drake_head,
    finalize_and_export,
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))


def _out(name):
    return os.path.join(OUT_DIR, f"{name}.glb")


# 1. MINI A1 — Devorador das Profundezas (Giant Floating Chasm-Maw Horror)
def build_devourer_boss():
    clear_scene()
    m_flesh = mat("dev_fl", 0x240b42, roughness=0.42, metallic=0.12)
    m_dark = mat("dev_dk", 0x0b0518, roughness=0.65)
    m_mag = mat("dev_mg", 0xec4899, roughness=0.14, emission=0xdb2777, emission_strength=2.6)
    m_purp = mat("dev_pp", 0xc084fc, roughness=0.12, emission=0xa855f7, emission_strength=2.6)
    m_tooth = mat("dev_th", 0xf8fafc, roughness=0.30)

    # Massive bulbous floating abyssal horror body
    add_icosphere("body", r=0.46, subdiv=2, scale=(1.08, 1.0, 0.96), loc=(0, 0.04, 0.72), m=m_flesh, jitter=0.08, seed=3, smooth=True)
    # Huge gaping circular Abyssal Chasm-Maw on front (-Y)
    add_torus("maw_lip", major_r=0.30, minor_r=0.075, major_segs=18, loc=(0, -0.34, 0.72), rot=(math.pi / 2, 0, 0), m=m_dark)
    add_sphere("gullet", r=0.25, segs=12, rings=8, scale=(1, 0.5, 1), loc=(0, -0.32, 0.72), m=m_mag)
    # 12 wicked fangs ringing the maw
    for i in range(12):
        a = (2 * math.pi * i) / 12.0
        add_cone(f"tooth_{i}", r=0.032, depth=0.16, verts=4,
                 loc=(math.cos(a) * 0.27, -0.40, 0.72 + math.sin(a) * 0.27),
                 rot=(1.5 + math.sin(a) * 0.35, -math.cos(a) * 0.35, 0), m=m_tooth)
    # 6 eerie eyes arching across its upper brow
    for i in range(6):
        a = -0.95 + (i / 5.0) * 1.90
        add_sphere(f"eye_{i}", r=0.045 if i in (2, 3) else 0.034, segs=8, rings=6,
                   loc=(math.sin(a) * 0.34, -0.28 + abs(a) * 0.10, 1.06 - abs(a) * 0.08), m=m_purp)
    # Fractured void crystal spines along its back crown
    for i in range(-2, 3):
        add_crystal_prism(f"sp_{i}", r=0.065, h=0.36 - abs(i) * 0.05, sides=5, tip_h=0.12,
                          loc=(i * 0.14, 0.22, 0.98 - abs(i) * 0.06), rot=(0.45, -i * 0.25, 0), m=m_purp)
    # 6 writhing kraken tentacles supporting/dangling underneath
    for i in range(6):
        a = (2 * math.pi * i) / 6.0 + 0.3
        p0 = (math.cos(a) * 0.26, math.sin(a) * 0.26, 0.48)
        p1 = (math.cos(a) * 0.48, math.sin(a) * 0.44, 0.24)
        p2 = (math.cos(a + 0.3) * 0.56, math.sin(a + 0.3) * 0.52, 0.04)
        add_tube_path(f"tent_{i}", [p0, p1, p2], [0.085, 0.055, 0.018], sides=8, m=m_flesh)
        add_sphere(f"tip_{i}", r=0.035, segs=6, rings=4, loc=p2, m=m_mag)

    finalize_and_export(_out("devourer_boss"), target_height=1.46, max_width_ratio=1.45)


# 2. BOSS A1 — Astaroth, Soberano do Abismo (Towering Horned Demon Lord)
def build_astaroth_boss():
    clear_scene()
    m_arm = mat("ast_arm", 0x26080a, roughness=0.30, metallic=0.82)
    m_skin = mat("ast_sk", 0x7f1d1d, roughness=0.58)
    m_gold = mat("ast_gd", 0xf59e0b, roughness=0.24, metallic=0.90)
    m_fire = mat("ast_fr", 0xff5500, roughness=0.12, emission=0xff4500, emission_strength=3.0)
    m_mem = mat("ast_mm", 0x450a0a, roughness=0.50, emission=0x991b1b, emission_strength=0.6)

    # Digitigrade armored demon legs with cloven sabatons
    for sx in (-0.18, 0.18):
        add_tube_path(f"leg_{sx}", [(sx, 0.02, 0.54), (sx * 1.15, -0.08, 0.32), (sx * 1.05, 0.06, 0.16), (sx, -0.04, 0.04)],
                      [0.10, 0.08, 0.068, 0.075], sides=8, m=m_arm)
        add_box(f"hoof_{sx}", size=(0.14, 0.22, 0.08), loc=(sx, -0.06, 0.04), m=m_gold, bevel=0.018)
    # Massive demonic breastplate with blazing hellfire sigil core
    add_lathe("torso", [(0.18, 0.50), (0.30, 0.78), (0.26, 0.94)], sides=10, m=m_arm)
    add_box("chest_ribs", size=(0.38, 0.28, 0.28), loc=(0, -0.08, 0.76), m=m_skin, bevel=0.04)
    add_crystal_prism("hell_core", r=0.085, h=0.22, sides=6, tip_h=0.08, loc=(0, -0.22, 0.66), rot=(-0.2, 0, 0), m=m_fire)
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.17, segs=10, rings=8, scale=(1.2, 1.0, 0.85), loc=(sx * 0.34, 0, 0.90), m=m_arm)
        add_cone(f"psp_{sx}", r=0.055, depth=0.26, verts=5, loc=(sx * 0.42, 0, 1.05), rot=(0, sx * -0.55, 0), m=m_gold)
        add_tube_path(f"arm_{sx}", [(sx * 0.34, 0, 0.86), (sx * 0.42, -0.14, 0.68), (sx * 0.38, -0.26, 0.58)], [0.08, 0.065, 0.06], sides=8, m=m_skin)

    # Crowned Demon Skull Head + Huge Sweeping Ram-Demon Horns
    hz = 1.12
    add_sphere("skull", r=0.16, segs=12, rings=8, scale=(0.95, 1.12, 1.05), loc=(0, -0.02, hz), m=m_skin)
    add_torus("crown_b", major_r=0.155, minor_r=0.025, loc=(0, -0.02, hz + 0.13), m=m_gold)
    for i in range(5):
        a = (2 * math.pi * i) / 5.0
        add_cone(f"csp_{i}", r=0.032, depth=0.16, verts=4, loc=(math.cos(a) * 0.15, -0.02 + math.sin(a) * 0.15, hz + 0.22), m=m_gold)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.034, segs=6, rings=4, loc=(sx * 0.06, -0.17, hz + 0.02), m=m_fire)
        add_tube_path(
            f"dhorn_{sx}",
            [(sx * 0.13, 0.0, hz + 0.08), (sx * 0.34, 0.12, hz + 0.26), (sx * 0.46, 0.06, hz + 0.46), (sx * 0.36, -0.06, hz + 0.56)],
            [0.055, 0.042, 0.024, 0.006],
            sides=8,
            m=m_arm,
        )

    # Colossal Tattered Demon Bat Wings cleanly BEHIND back (+Y)
    add_bat_wing("aw_l", side=-1, span=1.22, height=0.96, loc=(-0.10, 0.20, 0.88), bone_m=m_arm, mem_m=m_mem, sweep_back=0.44)
    add_bat_wing("aw_r", side=1,  span=1.22, height=0.96, loc=(0.10,  0.20, 0.88), bone_m=m_arm, mem_m=m_mem, sweep_back=0.44)

    # Flaming Hellfire Greatsword in right hand
    add_cylinder("hilt", r1=0.034, r2=0.034, depth=0.30, verts=8, loc=(0.40, -0.28, 0.48), rot=(0.25, 0, 0), m=m_arm)
    add_box("guard", size=(0.36, 0.07, 0.07), loc=(0.40, -0.32, 0.62), rot=(0.25, 0, 0), m=m_gold, bevel=0.012)
    add_blade("blade", length=1.18, width=0.17, thickness=0.042, loc=(0.40, -0.34, 0.64), rot=(0.25, 0, 0), m=m_fire)

    finalize_and_export(_out("astaroth_boss"), target_height=1.54, max_width_ratio=1.65)


# 3. MINI A2 — Arauto dos Espectros (Floating Skeletal Grim-Reaper Wraith)
def build_spectral_harbinger_boss():
    clear_scene()
    m_shroud = mat("shb_sh", 0x062c22, roughness=0.72)
    m_bone = mat("shb_bn", 0xd1fae5, roughness=0.48)
    m_glow = mat("shb_gl", 0x10b981, roughness=0.10, emission=0x34d399, emission_strength=3.0)
    m_iron = mat("shb_ir", 0x18181b, roughness=0.38, metallic=0.82)

    # Swirling ghostly vortex base + tattered hovering cloak (NO legs!)
    add_torus("wisp_b", major_r=0.38, minor_r=0.04, loc=(0, 0, 0.08), m=m_glow)
    add_tube_path("ghost_tail", [(0, 0.16, 0.10), (-0.08, 0.08, 0.36), (0, 0, 0.68)], [0.04, 0.24, 0.26], sides=10, m=m_shroud)
    # Exposed glowing emerald ribcage inside open cloak!
    add_sphere("soul_core", r=0.14, segs=10, rings=8, loc=(0, -0.06, 0.78), m=m_glow)
    for i, rz in enumerate((0.68, 0.76, 0.84)):
        add_torus(f"rib_{i}", major_r=0.18 + i * 0.015, minor_r=0.018, major_segs=14, loc=(0, -0.04, rz), m=m_bone)
    # Hooded pale skull with blazing emerald eyes
    add_sphere("hood", r=0.22, segs=12, rings=8, scale=(1.05, 1.25, 1.15), loc=(0, 0.04, 1.06), m=m_shroud)
    add_sphere("skull", r=0.14, segs=10, rings=8, scale=(0.92, 1.05, 1.08), loc=(0, -0.05, 1.04), m=m_bone)
    add_box("jaw", size=(0.11, 0.10, 0.07), loc=(0, -0.09, 0.93), m=m_bone, bevel=0.012)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, segs=6, rings=4, loc=(sx * 0.05, -0.17, 1.06), m=m_glow)
        add_tube_path(f"arm_{sx}", [(sx * 0.26, 0, 0.90), (sx * 0.36, -0.14, 0.72), (sx * 0.32, -0.28, 0.66)], [0.055, 0.042, 0.036], sides=7, m=m_shroud)
    # Floating soul lantern dangling from left hand
    add_cylinder("chain", r1=0.012, r2=0.012, depth=0.24, verts=6, loc=(-0.34, -0.30, 0.54), m=m_iron)
    add_box("lantern", size=(0.12, 0.12, 0.18), loc=(-0.34, -0.30, 0.38), m=m_iron, bevel=0.015)
    add_sphere("lant_g", r=0.065, segs=8, rings=6, loc=(-0.34, -0.30, 0.38), m=m_glow)
    # Giant curved Crescent Soul Scythe
    add_cylinder("spole", r1=0.030, r2=0.028, depth=1.55, verts=8, loc=(0.35, -0.28, 0.76), rot=(0.16, 0, 0), m=m_iron)
    add_blade("sblade", length=0.86, width=0.16, thickness=0.03, loc=(0.35, -0.40, 1.44), rot=(0.12, -1.42, 0.2), m=m_glow, curve_y=-0.26)

    finalize_and_export(_out("spectral_harbinger_boss"), target_height=1.50, max_width_ratio=1.55)


# 4. BOSS A2 — Vulcanus, Titã das Forjas (Colossal Living Furnace Titan)
def build_forge_titan_boss():
    clear_scene()
    m_iron = mat("ft_ir", 0x26211e, roughness=0.38, metallic=0.88)
    m_brz = mat("ft_bz", 0x9a3412, roughness=0.30, metallic=0.85)
    m_lava = mat("ft_lv", 0xff6b00, roughness=0.12, emission=0xff5500, emission_strength=3.2)
    m_hot = mat("ft_ht", 0xfef08a, roughness=0.10, emission=0xfacc15, emission_strength=3.4)

    # Massive pillar-forge legs
    for sx in (-0.24, 0.24):
        add_box(f"leg_{sx}", size=(0.24, 0.26, 0.46), loc=(sx, 0, 0.23), m=m_iron, bevel=0.03)
        add_box(f"knee_{sx}", size=(0.16, 0.06, 0.14), loc=(sx, -0.14, 0.32), m=m_brz, bevel=0.015)
    # Barrel-chested Living Blast-Furnace Torso with OPEN glowing magma grate!
    add_cylinder("furnace", r1=0.38, r2=0.44, depth=0.64, verts=12, loc=(0, 0, 0.76), m=m_iron, bevel=0.035)
    add_sphere("molten_belly", r=0.28, segs=12, rings=8, scale=(1.0, 0.6, 1.0), loc=(0, -0.26, 0.74), m=m_lava)
    for gx in (-0.15, -0.05, 0.05, 0.15):
        add_box(f"grate_{gx}", size=(0.035, 0.08, 0.36), loc=(gx, -0.40, 0.74), m=m_iron, bevel=0.008)
    # Anvil-shaped horned forge head
    add_box("head", size=(0.30, 0.28, 0.24), loc=(0, -0.06, 1.20), m=m_brz, bevel=0.03)
    add_box("anvil_top", size=(0.44, 0.24, 0.09), loc=(0, -0.06, 1.34), m=m_iron, bevel=0.015)
    add_box("visor", size=(0.24, 0.05, 0.065), loc=(0, -0.20, 1.21), m=m_hot)
    # Twin roaring chimney smokestacks on shoulders
    for sx in (-1, 1):
        add_cylinder(f"chim_{sx}", r1=0.085, r2=0.105, depth=0.44, verts=8, loc=(sx * 0.30, 0.22, 1.24), rot=(0.2, sx * -0.2, 0), m=m_iron)
        add_cone(f"ember_{sx}", r=0.095, depth=0.24, verts=6, loc=(sx * 0.34, 0.28, 1.52), m=m_lava)
        add_sphere(f"sh_{sx}", r=0.20, segs=10, rings=8, loc=(sx * 0.48, 0, 0.96), m=m_brz)
        add_box(f"arm_{sx}", size=(0.18, 0.18, 0.46), loc=(sx * 0.52, -0.10, 0.66), rot=(0.25, 0, 0), m=m_iron, bevel=0.03)
    # Left hand: heavy glowing slag-pincer claw
    for cz in (-0.08, 0.08):
        add_box(f"claw_{cz}", size=(0.10, 0.26, 0.06), loc=(-0.52, -0.28, 0.44 + cz), m=m_brz, bevel=0.012)
    # Right hand: Gigantic incandescent Forge Titan Hammer
    add_cylinder("hshaft", r1=0.045, r2=0.045, depth=1.22, verts=8, loc=(0.54, -0.24, 0.72), rot=(0.20, 0, 0), m=m_iron)
    add_box("hhead", size=(0.34, 0.52, 0.32), loc=(0.54, -0.36, 1.28), rot=(0.20, 0, 0), m=m_iron, bevel=0.04)
    add_box("hface", size=(0.36, 0.16, 0.24), loc=(0.54, -0.56, 1.32), rot=(0.20, 0, 0), m=m_hot, bevel=0.025)

    finalize_and_export(_out("forge_titan_boss"), target_height=1.54, max_width_ratio=1.55)


# 5. MINI A3 — Arquimago das Runas (Levitating Rune-Archmage + 4 Orbiting Obelisks)
def build_rune_master_boss():
    clear_scene()
    m_robe = mat("rm_rb", 0x1e1b4b, roughness=0.58)
    m_gold = mat("rm_gd", 0xfbbf24, roughness=0.24, metallic=0.90)
    m_rune = mat("rm_rn", 0x38bdf8, roughness=0.10, emission=0x0ea5e9, emission_strength=3.0)
    m_stone = mat("rm_st", 0x334155, roughness=0.68)

    # Glowing floor rune magic circle
    add_torus("floor_c1", major_r=0.56, minor_r=0.022, major_segs=24, loc=(0, 0, 0.03), m=m_rune)
    add_torus("floor_c2", major_r=0.38, minor_r=0.016, major_segs=6, loc=(0, 0, 0.035), m=m_gold)
    # Levitating tall archmage body (feet floating cleanly off floor!)
    add_lathe("robe", [(0.12, 0.22), (0.30, 0.50), (0.18, 0.80), (0.24, 1.02)], sides=10, m=m_robe)
    add_box("stole", size=(0.14, 0.05, 0.65), loc=(0, -0.25, 0.58), rot=(0.12, 0, 0), m=m_gold, bevel=0.01)
    # Tall ornate faceted Arcane Mitre Crown
    add_sphere("head", r=0.13, segs=10, rings=8, loc=(0, 0, 1.14), m=m_stone)
    add_box("visor", size=(0.16, 0.04, 0.04), loc=(0, -0.12, 1.15), m=m_rune)
    add_crystal_prism("mitre", r=0.16, h=0.44, sides=6, tip_h=0.22, loc=(0, 0.01, 1.22), m=m_gold)
    add_torus("halo", major_r=0.36, minor_r=0.022, major_segs=18, loc=(0, 0.18, 1.18), rot=(math.pi / 2, 0, 0), m=m_rune)
    # 4 Orbiting Floating Rune-Obelisk Monoliths around him!
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + math.pi / 4.0
        ox, oy = math.cos(a) * 0.52, math.sin(a) * 0.52
        add_crystal_prism(f"ob_{i}", r=0.08, h=0.46, sides=4, tip_h=0.14, loc=(ox, oy, 0.56 + (i % 2) * 0.16), m=m_stone)
        add_sphere(f"obg_{i}", r=0.055, segs=8, rings=6, loc=(ox, oy, 0.78 + (i % 2) * 0.16), m=m_rune)
    # Colossal Crystalline Rune Staff
    add_cylinder("staff", r1=0.030, r2=0.026, depth=1.38, verts=8, loc=(0.32, -0.24, 0.80), m=m_gold)
    add_crystal_prism("sg", r=0.10, h=0.34, sides=6, tip_h=0.12, loc=(0.32, -0.24, 1.44), m=m_rune)

    finalize_and_export(_out("rune_master_boss"), target_height=1.50, max_width_ratio=1.55)


# 6. BOSS A4 — Valgar, o Carniceiro Imortal (Hulking Asymmetric Blood Butcher Juggernaut)
def build_valgar_butcher_boss():
    clear_scene()
    m_skin = mat("vb_sk", 0x5c2c2c, roughness=0.68)
    m_blood = mat("vb_bl", 0x991b1b, roughness=0.25, emission=0x7f1d1d, emission_strength=0.6)
    m_iron = mat("vb_ir", 0x27272a, roughness=0.35, metallic=0.88)
    m_bone = mat("vb_bn", 0xf1f5f9, roughness=0.55)
    m_glow = mat("vb_gl", 0xef4444, roughness=0.12, emission=0xff1111, emission_strength=3.0)

    for sx in (-0.22, 0.22):
        add_cylinder(f"leg_{sx}", r1=0.12, r2=0.14, depth=0.44, verts=8, loc=(sx, 0, 0.22), m=m_iron)
    # Huge hunched asymmetric brute torso + blood-soaked butcher apron
    add_sphere("gut", r=0.38, segs=12, rings=10, scale=(1.15, 0.95, 1.15), loc=(0, -0.02, 0.72), m=m_skin)
    add_box("apron", size=(0.44, 0.08, 0.62), loc=(0, -0.34, 0.48), m=m_blood, bevel=0.02)
    # Spiked Iron Executioner Hood/Mask
    add_cylinder("ehelm", r1=0.17, r2=0.16, depth=0.28, verts=8, loc=(0, -0.08, 1.16), m=m_iron, bevel=0.02)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, segs=6, rings=4, loc=(sx * 0.065, -0.24, 1.18), m=m_glow)
    # Asymmetric massive spiked pauldron on left + trophy skulls on right!
    add_sphere("pauld_l", r=0.24, segs=10, rings=8, loc=(-0.44, 0, 0.98), m=m_iron)
    for sp in (-0.1, 0.0, 0.1):
        add_cone(f"sp_{sp}", r=0.04, depth=0.22, verts=4, loc=(-0.56, sp, 1.14), rot=(0, 0.65, 0), m=m_iron)
    for sk_i, (skx, sky, skz) in enumerate([(0.38, -0.06, 1.06), (0.44, 0.10, 1.02)]):
        add_sphere(f"skull_{sk_i}", r=0.09, segs=8, rings=6, loc=(skx, sky, skz), m=m_bone)
    # Arms
    add_tube_path("arm_r", [(0.42, 0, 0.94), (0.52, -0.14, 0.72), (0.46, -0.28, 0.60)], [0.11, 0.09, 0.08], sides=8, m=m_skin)
    add_tube_path("arm_l", [(-0.44, 0, 0.94), (-0.52, -0.12, 0.72), (-0.46, -0.26, 0.56)], [0.11, 0.09, 0.08], sides=8, m=m_skin)
    # Colossal Jagged Serrated Blood Cleaver in right hand!
    add_cylinder("chilt", r1=0.038, r2=0.038, depth=0.34, verts=8, loc=(0.48, -0.30, 0.52), rot=(0.2, 0, 0), m=m_iron)
    add_box("cleaver", size=(0.38, 0.055, 0.96), loc=(0.56, -0.42, 1.08), rot=(0.2, 0, 0), m=m_iron, bevel=0.015)
    add_box("cl_edge", size=(0.07, 0.06, 0.94), loc=(0.37, -0.42, 1.08), rot=(0.2, 0, 0), m=m_glow, bevel=0.008)
    # Massive Butcher Meat-Hook in left hand!
    add_tube_path("hook", [(-0.46, -0.26, 0.56), (-0.48, -0.36, 0.34), (-0.48, -0.48, 0.22), (-0.48, -0.56, 0.36)], [0.04, 0.036, 0.028, 0.008], sides=6, m=m_iron)

    finalize_and_export(_out("valgar_butcher_boss"), target_height=1.52, max_width_ratio=1.55)


# 7. BOSS A3 — A Quimera Ancestral (TRUE 3-Headed Lion + Goat + Serpent-Tail + Wings!)
def build_venom_chimera_boss():
    clear_scene()
    m_lion = mat("q_ln", 0x92400e, roughness=0.68)
    m_mane = mat("q_mn", 0x451a03, roughness=0.82)
    m_goat = mat("q_gt", 0x475569, roughness=0.65)
    m_horn = mat("q_hn", 0xe2e8f0, roughness=0.40)
    m_snake = mat("q_sn", 0x15803d, roughness=0.38)
    m_venom = mat("q_vn", 0x84cc16, roughness=0.12, emission=0x4ade80, emission_strength=2.8)
    m_mem = mat("q_mm", 0x3b0764, roughness=0.45, emission=0x6b21a8, emission_strength=0.65)

    # Muscular quadrupedal lion body
    add_tube_path("body", [(0, -0.34, 0.52), (0, 0.04, 0.48), (0, 0.40, 0.46)], [0.24, 0.22, 0.20], sides=10, m=m_lion)
    for sx in (-1, 1):
        add_tube_path(f"fl_{sx}", [(sx * 0.20, -0.28, 0.48), (sx * 0.22, -0.32, 0.24), (sx * 0.21, -0.36, 0.04)], [0.09, 0.07, 0.068], sides=8, m=m_lion)
        add_tube_path(f"bl_{sx}", [(sx * 0.19, 0.36, 0.44), (sx * 0.22, 0.46, 0.22), (sx * 0.20, 0.40, 0.04)], [0.10, 0.075, 0.068], sides=8, m=m_lion)

    # HEAD 1 (Front-Left): Roaring Lion Head with Radial Mane
    lx, ly, lz = -0.14, -0.58, 0.68
    add_tube_path("l_neck", [(-0.08, -0.32, 0.56), (lx, ly + 0.10, lz)], [0.14, 0.12], sides=8, m=m_lion)
    add_icosphere("l_mane", r=0.24, subdiv=2, scale=(1.1, 0.78, 1.12), loc=(lx, ly + 0.06, lz), m=m_mane, jitter=0.20, seed=5)
    add_sphere("l_head", r=0.15, segs=10, rings=8, loc=(lx, ly - 0.06, lz), m=m_lion)
    add_box("l_snout", size=(0.12, 0.16, 0.10), loc=(lx, ly - 0.19, lz - 0.02), m=m_lion, bevel=0.02)
    for sx in (-1, 1):
        add_sphere(f"le_{sx}", r=0.028, segs=6, rings=4, loc=(lx + sx * 0.065, ly - 0.16, lz + 0.04), m=m_venom)

    # HEAD 2 (Front-Right / Upper Back): Horned Arcane Goat Head!
    gx, gy, gz = 0.22, -0.34, 0.94
    add_tube_path("g_neck", [(0.10, -0.10, 0.62), (0.18, -0.22, 0.80), (gx, gy + 0.06, gz)], [0.11, 0.095, 0.085], sides=8, m=m_goat)
    add_box("g_head", size=(0.15, 0.26, 0.15), loc=(gx, gy - 0.06, gz), rot=(0.25, 0, 0), m=m_goat, bevel=0.03)
    add_cone("g_beard", r=0.04, depth=0.12, verts=5, loc=(gx, gy - 0.14, gz - 0.12), rot=(math.pi, 0, 0), m=m_horn)
    for sx in (-1, 1):
        add_sphere(f"ge_{sx}", r=0.026, segs=6, rings=4, loc=(gx + sx * 0.07, gy - 0.12, gz + 0.03), m=m_venom)
        add_tube_path(f"ghorn_{sx}", [(gx + sx * 0.06, gy + 0.02, gz + 0.07), (gx + sx * 0.16, gy + 0.16, gz + 0.18), (gx + sx * 0.18, gy + 0.28, gz + 0.12)],
                      [0.035, 0.024, 0.006], sides=6, m=m_horn)

    # HEAD 3 (Rear Tail): Rearing Fanged Venomous Serpent Tail!
    add_tube_path(
        "s_tail",
        [(0, 0.44, 0.48), (0.04, 0.72, 0.56), (0.0, 0.82, 0.88), (0.0, 0.68, 1.12)],
        [0.10, 0.085, 0.075, 0.065],
        sides=8,
        m=m_snake,
    )
    add_box("s_head", size=(0.16, 0.24, 0.12), loc=(0, 0.56, 1.16), m=m_snake, bevel=0.025)
    for sx in (-1, 1):
        add_sphere(f"se_{sx}", r=0.028, segs=6, rings=4, loc=(sx * 0.06, 0.46, 1.19), m=m_venom)
        add_cone(f"sf_{sx}", r=0.016, depth=0.09, verts=4, loc=(sx * 0.045, 0.44, 1.09), rot=(math.pi, 0, 0), m=m_venom)

    # Tattered Poison Bat Wings behind shoulders
    add_bat_wing("qw_l", side=-1, span=1.08, height=0.78, loc=(-0.14, 0.04, 0.64), bone_m=m_goat, mem_m=m_mem, sweep_back=0.42)
    add_bat_wing("qw_r", side=1,  span=1.08, height=0.78, loc=(0.14,  0.04, 0.64), bone_m=m_goat, mem_m=m_mem, sweep_back=0.42)

    finalize_and_export(_out("venom_chimera_boss"), target_height=1.48, max_width_ratio=1.65)


# 8, 9, 10. BOSS A3 Split Forms — Quimera Leão, Quimera Serpente, Quimera Cabra!
def build_quimera_split_bosses():
    # 8. quimera_leao — Majestic roaring Golden-Venom Lion with full spiky radial mane
    clear_scene()
    m_fur = mat("ql_fr", 0xb45309, roughness=0.68)
    m_mane = mat("ql_mn", 0x78350f, roughness=0.82)
    m_glow = mat("ql_gl", 0x4ade80, roughness=0.12, emission=0x22c55e, emission_strength=2.8)
    add_tube_path("body", [(0, -0.32, 0.46), (0, 0.04, 0.42), (0, 0.36, 0.40)], [0.22, 0.19, 0.17], sides=10, m=m_fur)
    for sx in (-1, 1):
        add_tube_path(f"fl_{sx}", [(sx * 0.16, -0.26, 0.42), (sx * 0.17, -0.28, 0.20), (sx * 0.17, -0.32, 0.04)], [0.08, 0.06, 0.06], sides=8, m=m_fur)
        add_tube_path(f"bl_{sx}", [(sx * 0.16, 0.32, 0.40), (sx * 0.18, 0.40, 0.20), (sx * 0.16, 0.34, 0.04)], [0.085, 0.06, 0.058], sides=8, m=m_fur)
    add_icosphere("mane", r=0.28, subdiv=2, scale=(1.12, 0.78, 1.15), loc=(0, -0.38, 0.56), m=m_mane, jitter=0.22, seed=11)
    add_sphere("head", r=0.17, segs=10, rings=8, loc=(0, -0.50, 0.58), m=m_fur)
    add_box("muzzle", size=(0.14, 0.16, 0.11), loc=(0, -0.64, 0.54), m=m_fur, bevel=0.025)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.030, segs=6, rings=4, loc=(sx * 0.075, -0.60, 0.62), m=m_glow)
        add_sphere(f"ear_{sx}", r=0.045, segs=8, rings=6, loc=(sx * 0.13, -0.44, 0.72), m=m_fur)
    add_tube_path("tail", [(0, 0.38, 0.42), (0.06, 0.66, 0.34), (0.0, 0.86, 0.48)], [0.04, 0.03, 0.025], sides=6, m=m_fur)
    add_sphere("tuft", r=0.075, segs=8, rings=6, loc=(0, 0.90, 0.50), m=m_mane)
    finalize_and_export(_out("quimera_leao"), target_height=1.12, max_width_ratio=1.55)

    # 9. quimera_serpente — Giant rearing Hooded Venomous Cobra
    clear_scene()
    m_sc = mat("qs_sc", 0x15803d, roughness=0.35, metallic=0.18)
    m_bl = mat("qs_bl", 0x14532d, roughness=0.45)
    m_vn = mat("qs_vn", 0x84cc16, roughness=0.12, emission=0x4ade80, emission_strength=2.8)
    # Coiled base + tall S-rearing neck
    add_torus("coil_1", major_r=0.32, minor_r=0.10, major_segs=18, loc=(0, 0.04, 0.10), m=m_sc)
    add_torus("coil_2", major_r=0.22, minor_r=0.085, major_segs=16, loc=(0, 0.06, 0.24), m=m_bl)
    add_tube_path("neck", [(0, 0.16, 0.26), (0, 0.10, 0.56), (0, -0.02, 0.86), (0, -0.14, 1.04)], [0.11, 0.095, 0.088, 0.082], sides=10, m=m_sc)
    # Iconic flared Cobra Hood!
    add_sphere("cobra_hood", r=0.28, segs=12, rings=10, scale=(1.15, 0.28, 1.18), loc=(0, -0.06, 0.94), m=m_bl)
    add_sphere("hood_mark", r=0.22, segs=10, rings=8, scale=(1.0, 0.30, 1.0), loc=(0, -0.09, 0.94), m=m_vn)
    add_box("head", size=(0.19, 0.30, 0.13), loc=(0, -0.24, 1.08), m=m_sc, bevel=0.03)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, segs=6, rings=4, loc=(sx * 0.08, -0.34, 1.12), m=m_vn)
        add_cone(f"fang_{sx}", r=0.02, depth=0.11, verts=4, loc=(sx * 0.055, -0.37, 0.99), rot=(math.pi, 0, 0), m=m_vn)
    finalize_and_export(_out("quimera_serpente"), target_height=1.20)

    # 10. quimera_cabra — Arcane Spiral-Horned Mountain Ram/Goat
    clear_scene()
    m_wool = mat("qc_wl", 0x64748b, roughness=0.82)
    m_dark = mat("qc_dk", 0x1e293b, roughness=0.62)
    m_horn = mat("qc_hn", 0xe2e8f0, roughness=0.35)
    m_glow = mat("qc_gl", 0xc084fc, roughness=0.12, emission=0xa855f7, emission_strength=2.8)
    add_tube_path("body", [(0, -0.28, 0.46), (0, 0.02, 0.44), (0, 0.30, 0.43)], [0.18, 0.19, 0.16], sides=10, m=m_wool)
    for sx in (-1, 1):
        add_tube_path(f"fl_{sx}", [(sx * 0.13, -0.22, 0.42), (sx * 0.13, -0.22, 0.04)], [0.055, 0.042], sides=7, m=m_dark)
        add_tube_path(f"bl_{sx}", [(sx * 0.13, 0.26, 0.42), (sx * 0.14, 0.30, 0.04)], [0.06, 0.042], sides=7, m=m_dark)
    add_tube_path("neck", [(0, -0.26, 0.48), (0, -0.38, 0.68)], [0.12, 0.095], sides=8, m=m_wool)
    add_box("head", size=(0.17, 0.28, 0.16), loc=(0, -0.48, 0.72), rot=(0.25, 0, 0), m=m_dark, bevel=0.03)
    add_cone("beard", r=0.045, depth=0.14, verts=5, loc=(0, -0.56, 0.56), rot=(math.pi, 0, 0), m=m_horn)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.028, segs=6, rings=4, loc=(sx * 0.075, -0.52, 0.76), m=m_glow)
        # Huge spiraling mountain ram horns!
        add_tube_path(
            f"rhorn_{sx}",
            [(sx * 0.07, -0.40, 0.80), (sx * 0.22, -0.30, 0.96), (sx * 0.30, -0.14, 0.86), (sx * 0.28, -0.22, 0.68), (sx * 0.34, -0.34, 0.72)],
            [0.055, 0.046, 0.036, 0.024, 0.008],
            sides=7,
            m=m_horn,
        )
    finalize_and_export(_out("quimera_cabra"), target_height=1.12, max_width_ratio=1.55)


# 11. BOSS A4 — Leviatã do Vazio Primordial (Colossal Abyssal Sea-Dragon / Kraken Leviathan)
def build_void_leviathan_boss():
    clear_scene()
    m_scale = mat("vl_sc", 0x0f172a, roughness=0.25, metallic=0.45)
    m_deep = mat("vl_dp", 0x1e1b4b, roughness=0.35, metallic=0.30)
    m_bio = mat("vl_bi", 0x38bdf8, roughness=0.12, emission=0x0ea5e9, emission_strength=2.8)
    m_void = mat("vl_vd", 0xa855f7, roughness=0.14, emission=0x9333ea, emission_strength=2.4)

    # Swirling abyssal whirlpool ring base
    add_cylinder("pool", r1=0.62, r2=0.58, depth=0.06, verts=24, loc=(0, 0, 0.03), m=m_deep)
    add_torus("whirl", major_r=0.58, minor_r=0.04, major_segs=24, loc=(0, 0, 0.06), m=m_bio)
    # Towering S-curved armored Sea-Leviathan torso/neck
    pts = [(0, 0.14, 0.08), (0, 0.20, 0.38), (0, 0.10, 0.72), (0, -0.08, 1.04), (0, -0.22, 1.28)]
    rads = [0.26, 0.24, 0.21, 0.18, 0.15]
    add_tube_path("lev_body", pts, rads, sides=12, m=m_scale)
    # Bioluminescent dorsal crest fins along back (+Y)
    for idx, (_, py, pz) in enumerate(pts[1:]):
        add_box(f"dfin_{idx}", size=(0.04, 0.24, 0.24), loc=(0, py + 0.22, pz), rot=(0.35, 0, 0), m=m_bio, bevel=0.008)
    # Wide horned Leviathan Sea-Dragon Head with whisker-barbels
    add_drake_head("lev_h", loc=(0, -0.34, 1.32), scale=1.22, m_main=m_scale, m_sec=m_deep, m_acc=m_void, m_glow=m_bio, jaw_open=0.32)
    for sx in (-1, 1):
        add_tube_path(f"barb_{sx}", [(sx * 0.14, -0.56, 1.26), (sx * 0.34, -0.64, 1.14), (sx * 0.42, -0.56, 0.96)], [0.025, 0.016, 0.006], sides=6, m=m_bio)
    # Sweeping translucent aquatic fin-wings behind neck
    add_bat_wing("lw_l", side=-1, span=1.18, height=0.82, loc=(-0.12, 0.14, 0.94), bone_m=m_deep, mem_m=m_void, sweep_back=0.40)
    add_bat_wing("lw_r", side=1,  span=1.18, height=0.82, loc=(0.12,  0.14, 0.94), bone_m=m_deep, mem_m=m_void, sweep_back=0.40)
    # 4 curling abyssal kraken tentacles erupting around the whirlpool base!
    for i, ang in enumerate((0.5, 2.6, 3.8, 5.7)):
        p0 = (math.cos(ang) * 0.36, math.sin(ang) * 0.36, 0.06)
        p1 = (math.cos(ang) * 0.56, math.sin(ang) * 0.56, 0.46)
        p2 = (math.cos(ang) * 0.48, math.sin(ang) * 0.48, 0.78)
        add_tube_path(f"kt_{i}", [p0, p1, p2], [0.085, 0.055, 0.016], sides=8, m=m_deep)
        add_sphere(f"ktg_{i}", r=0.04, segs=6, rings=4, loc=p2, m=m_bio)

    finalize_and_export(_out("void_leviathan_boss"), target_height=1.56, max_width_ratio=1.65)


# 12. MINI A5 — Cavaleiro do Eclipse Eterno (Half-Sun Gold / Half-Moon Obsidian Split Sovereign!)
def build_eclipse_knight_boss():
    clear_scene()
    m_sun = mat("ek_sn", 0xfbbf24, roughness=0.20, metallic=0.92)
    m_sun_g = mat("ek_sng", 0xfef08a, roughness=0.10, emission=0xf59e0b, emission_strength=3.0)
    m_moon = mat("ek_mn", 0x111827, roughness=0.25, metallic=0.88)
    m_moon_g = mat("ek_mng", 0xa855f7, roughness=0.10, emission=0x9333ea, emission_strength=3.0)
    m_cloak = mat("ek_ck", 0x1e1b4b, roughness=0.68)

    # Split Legs: Right (+X) Radiant Sun Gold, Left (-X) Obsidian Moon!
    add_cylinder("leg_r", r1=0.08, r2=0.095, depth=0.42, verts=8, loc=(0.15, 0, 0.24), m=m_sun)
    add_cylinder("leg_l", r1=0.08, r2=0.095, depth=0.42, verts=8, loc=(-0.15, 0, 0.24), m=m_moon)
    # Split Torso Halves!
    add_box("torso_r", size=(0.24, 0.28, 0.48), loc=(0.11, 0, 0.68), m=m_sun, bevel=0.03)
    add_box("torso_l", size=(0.24, 0.28, 0.48), loc=(-0.11, 0, 0.68), m=m_moon, bevel=0.03)
    # Asymmetric Pauldrons & Arms
    add_sphere("sh_r", r=0.16, segs=10, rings=8, loc=(0.30, 0, 0.88), m=m_sun)
    add_sphere("sh_l", r=0.16, segs=10, rings=8, loc=(-0.30, 0, 0.88), m=m_moon)
    add_tube_path("arm_r", [(0.30, 0, 0.86), (0.36, -0.14, 0.66), (0.35, -0.26, 0.56)], [0.07, 0.058, 0.055], sides=8, m=m_sun)
    add_tube_path("arm_l", [(-0.30, 0, 0.86), (-0.36, -0.14, 0.66), (-0.35, -0.26, 0.56)], [0.07, 0.058, 0.055], sides=8, m=m_moon)
    # Split Crowned Eclipse Helm
    add_box("helm_r", size=(0.13, 0.22, 0.26), loc=(0.06, 0, 1.08), m=m_sun, bevel=0.02)
    add_box("helm_l", size=(0.13, 0.22, 0.26), loc=(-0.06, 0, 1.08), m=m_moon, bevel=0.02)
    add_sphere("eye_r", r=0.03, segs=6, rings=4, loc=(0.055, -0.115, 1.09), m=m_sun_g)
    add_sphere("eye_l", r=0.03, segs=6, rings=4, loc=(-0.055, -0.115, 1.09), m=m_moon_g)
    # Dramatic Blazing SOLAR ECLIPSE DISK strictly BEHIND head (+Y = +0.20)
    add_cylinder("black_sun", r1=0.34, r2=0.34, depth=0.04, verts=24, loc=(0, 0.22, 1.12), rot=(math.pi / 2, 0, 0), m=m_moon)
    add_torus("sun_corona", major_r=0.38, minor_r=0.035, major_segs=24, loc=(0, 0.22, 1.12), rot=(math.pi / 2, 0, 0), m=m_sun_g)
    add_cape("cape", width_top=0.40, width_bot=0.62, height=0.72, loc=(0, 0.18, 0.88), m=m_cloak)
    # Dual-toned Eclipse Greatsword (right) & Split Tower Shield (left)
    add_blade("sw_sun", length=1.08, width=0.14, thickness=0.036, loc=(0.38, -0.28, 0.58), rot=(0.24, 0, 0), m=m_sun_g)
    add_box("sw_g", size=(0.34, 0.06, 0.06), loc=(0.38, -0.28, 0.58), rot=(0.24, 0, 0), m=m_moon, bevel=0.01)
    add_shield("ek_sh", style="tower", w=0.38, h=0.58, loc=(-0.38, -0.26, 0.54), rot=(0, 0, 0.3), m_body=m_moon, m_rim=m_sun, m_emblem=m_moon_g)

    finalize_and_export(_out("eclipse_knight_boss"), target_height=1.52, max_width_ratio=1.50)


# 13. BOSS A5 — Malakor, O Fim de Todas as Eras (Ultimate Cosmic God-Emperor + 4 Era Orbs!)
def build_malakor_final_boss():
    clear_scene()
    m_obs = mat("mk_ob", 0x090612, roughness=0.22, metallic=0.90)
    m_gold = mat("mk_gd", 0xfbbf24, roughness=0.20, metallic=0.95)
    m_purp = mat("mk_pp", 0x4c1d95, roughness=0.45, metallic=0.35)
    m_glow = mat("mk_gl", 0xec4899, roughness=0.10, emission=0xec4899, emission_strength=3.0)

    # Floating Cosmic Emperor Robes & Armored Torso
    add_lathe("emp_robe", [(0.14, 0.14), (0.36, 0.44), (0.24, 0.74), (0.30, 0.98)], sides=10, m=m_obs)
    add_box("emp_chest", size=(0.42, 0.28, 0.34), loc=(0, -0.06, 0.84), m=m_purp, bevel=0.035)
    add_crystal_prism("chest_gem", r=0.08, h=0.26, sides=6, tip_h=0.09, loc=(0, -0.22, 0.72), m=m_glow)
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.17, segs=10, rings=8, scale=(1.25, 1.0, 0.82), loc=(sx * 0.35, 0, 0.98), m=m_gold)
        add_tube_path(f"arm_{sx}", [(sx * 0.36, 0, 0.94), (sx * 0.44, -0.14, 0.74), (sx * 0.40, -0.28, 0.64)], [0.075, 0.06, 0.055], sides=8, m=m_obs)
    # Multi-spired Cosmic God-Emperor Crown & Glowing Visor
    hz = 1.18
    add_sphere("head", r=0.15, segs=12, rings=8, loc=(0, 0, hz), m=m_obs)
    add_box("visor", size=(0.18, 0.04, 0.045), loc=(0, -0.145, hz + 0.01), m=m_glow)
    add_torus("crown_b", major_r=0.16, minor_r=0.025, loc=(0, 0, hz + 0.12), m=m_gold)
    for i in range(7):
        a = (2 * math.pi * i) / 7.0
        add_cone(f"csp_{i}", r=0.03, depth=0.22 if i == 0 else 0.15, verts=4,
                 loc=(math.cos(a) * 0.15, math.sin(a) * 0.15, hz + 0.24), m=m_gold)

    # GRAND ASTROLABE WHEEL HALO strictly BEHIND back (+Y = +0.24) bearing ALL 4 ERA ORBS!
    add_torus("wheel_out", major_r=0.66, minor_r=0.032, major_segs=28, loc=(0, 0.26, 0.98), rot=(math.pi / 2, 0, 0), m=m_gold)
    add_torus("wheel_in",  major_r=0.48, minor_r=0.020, major_segs=24, loc=(0, 0.26, 0.98), rot=(math.pi / 2, 0, 0), m=m_glow)
    era_colors = [0x0284c7, 0xdc2626, 0x9333ea, 0xf97316]  # Abyss, Blood, Void, Chaos!
    for i, col in enumerate(era_colors):
        a = math.pi * 0.20 + (i * math.pi * 0.20)
        ex = math.cos(a - math.pi * 0.5) * 0.66
        # Spread across upper arc left to right
        ang = -1.15 + i * (2.30 / 3.0)
        ox = math.sin(ang) * 0.66
        oz = 0.98 + math.cos(ang) * 0.66
        m_orb = mat(f"mk_orb_{i}", col, roughness=0.10, emission=col, emission_strength=3.2)
        add_sphere(f"era_orb_{i}", r=0.095, segs=12, rings=8, loc=(ox, 0.26, oz), m=m_orb)
        add_torus(f"era_ring_{i}", major_r=0.13, minor_r=0.015, loc=(ox, 0.26, oz), rot=(math.pi / 2, 0, 0), m=m_gold)

    # 4 Regal Cosmic Razor Wings cleanly behind back (+Y = +0.22)
    add_razor_wing("mw_ul", side=-1, span=1.12, height=0.72, loc=(-0.08, 0.22, 0.96), blade_m=m_obs, glow_m=m_gold, count=4, sweep_back=0.38)
    add_razor_wing("mw_ur", side=1,  span=1.12, height=0.72, loc=(0.08,  0.22, 0.96), blade_m=m_obs, glow_m=m_gold, count=4, sweep_back=0.38)
    add_razor_wing("mw_ll", side=-1, span=0.84, height=0.52, loc=(-0.08, 0.24, 0.72), blade_m=m_purp, glow_m=m_glow, count=3, sweep_back=0.45)
    add_razor_wing("mw_lr", side=1,  span=0.84, height=0.52, loc=(0.08,  0.24, 0.72), blade_m=m_purp, glow_m=m_glow, count=3, sweep_back=0.45)

    # Colossal Rift-Cleaver Emperor Greatsword
    add_cylinder("hilt", r1=0.036, r2=0.036, depth=0.34, verts=8, loc=(0.42, -0.30, 0.54), rot=(0.24, 0, 0), m=m_gold)
    add_box("guard", size=(0.42, 0.08, 0.08), loc=(0.42, -0.34, 0.70), rot=(0.24, 0, 0), m=m_gold, bevel=0.015)
    add_blade("blade", length=1.28, width=0.19, thickness=0.045, loc=(0.42, -0.36, 0.72), rot=(0.24, 0, 0), m=m_glow)

    finalize_and_export(_out("malakor_final_boss"), target_height=1.64, max_width_ratio=1.68)


# 14. MINI A1 — Fantasma do Tempo (Floating Hourglass-Torso Wraith + Twin Clock-Hand Blades!)
def build_time_phantom_boss():
    clear_scene()
    m_cloak = mat("tp_ck", 0x0e4f63, roughness=0.55)
    m_gold = mat("tp_gd", 0xfbbf24, roughness=0.22, metallic=0.92)
    m_sand = mat("tp_sn", 0x22d3ee, roughness=0.10, emission=0x06b6d4, emission_strength=3.0)
    m_dark = mat("tp_dk", 0x090d1a, roughness=0.85)

    # Ethereal tapered wisp tail below
    add_tube_path("tail", [(0, 0.14, 0.08), (-0.06, 0.06, 0.30), (0, 0, 0.52)], [0.03, 0.18, 0.20], sides=10, m=m_cloak)
    # Torso IS an ornate Glowing Golden Hourglass!
    add_cylinder("hg_bot_p", r1=0.22, r2=0.22, depth=0.04, verts=12, loc=(0, 0, 0.52), m=m_gold)
    add_cylinder("hg_top_p", r1=0.22, r2=0.22, depth=0.04, verts=12, loc=(0, 0, 0.96), m=m_gold)
    add_cone("hg_bot_c", r=0.16, depth=0.22, verts=12, loc=(0, 0, 0.64), m=m_sand)
    add_cone("hg_top_c", r=0.16, depth=0.22, verts=12, loc=(0, 0, 0.84), rot=(math.pi, 0, 0), m=m_sand)
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + math.pi / 4.0
        add_cylinder(f"hg_bar_{i}", r1=0.02, r2=0.02, depth=0.44, verts=6, loc=(math.cos(a) * 0.19, math.sin(a) * 0.19, 0.74), m=m_gold)
    # Hooded Phantom Head + Giant Roman Clock-Dial Halo strictly behind (+Y = +0.18)
    add_sphere("hood", r=0.19, segs=12, rings=8, scale=(1.0, 1.2, 1.1), loc=(0, 0.02, 1.14), m=m_cloak)
    add_sphere("face", r=0.12, segs=10, rings=8, loc=(0, -0.05, 1.13), m=m_dark)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.03, segs=6, rings=4, loc=(sx * 0.05, -0.15, 1.14), m=m_sand)
        add_tube_path(f"arm_{sx}", [(sx * 0.26, 0, 0.94), (sx * 0.36, -0.14, 0.76), (sx * 0.34, -0.26, 0.68)], [0.05, 0.042, 0.038], sides=7, m=m_cloak)
    add_torus("clock_halo", major_r=0.42, minor_r=0.028, major_segs=24, loc=(0, 0.20, 1.14), rot=(math.pi / 2, 0, 0), m=m_gold)
    for i in range(12):
        a = (2 * math.pi * i) / 12.0
        add_box(f"tick_{i}", size=(0.025, 0.03, 0.07), loc=(math.cos(a) * 0.36, 0.20, 1.14 + math.sin(a) * 0.36), rot=(0, math.pi / 2 - a, 0), m=m_sand)
    # Twin Clock-Hand Blades (Long Minute Blade on right, Wide Hour Blade on left!)
    add_blade("min_blade", length=0.92, width=0.09, thickness=0.024, loc=(0.36, -0.28, 0.66), rot=(0.55, 0.15, 0), m=m_gold)
    add_blade("hr_blade",  length=0.64, width=0.13, thickness=0.028, loc=(-0.36, -0.28, 0.66), rot=(0.55, -0.15, 0), m=m_sand)

    finalize_and_export(_out("time_phantom_boss"), target_height=1.50, max_width_ratio=1.50)


# 15. BOSS A1 — Verme Cósmico Devorador do Tempo (Colossal Segmented Cosmic Chrono-Worm + 3 Astrolabe Rings!)
def build_cosmic_time_worm_boss():
    clear_scene()
    m_neb = mat("ctw_nb", 0x0f3d4c, roughness=0.28, metallic=0.55)
    m_void = mat("ctw_vd", 0x1e1b4b, roughness=0.35, metallic=0.45)
    m_gold = mat("ctw_gd", 0xfbbf24, roughness=0.20, metallic=0.92)
    m_star = mat("ctw_st", 0x22d3ee, roughness=0.10, emission=0x22d3ee, emission_strength=3.2)

    # Starry cosmic time-rift portal base
    add_cylinder("rift", r1=0.58, r2=0.56, depth=0.05, verts=24, loc=(0, 0, 0.025), m=m_void)
    add_torus("rift_r", major_r=0.56, minor_r=0.035, major_segs=24, loc=(0, 0, 0.05), m=m_gold)

    # Massive arching segmented Cosmic Worm body (9 gilded-nebula segments)
    segs = [
        (0.0,  0.22, 0.16, 0.30),
        (0.06, 0.24, 0.36, 0.29),
        (0.10, 0.18, 0.56, 0.28),
        (0.08, 0.08, 0.76, 0.27),
        (0.02,-0.04, 0.96, 0.26),
        (-0.04,-0.16,1.14, 0.26),
        (-0.02,-0.28,1.28, 0.27),
    ]
    add_tube_path("core_t", [(x, y, z) for x, y, z, _ in segs], [r * 0.84 for _, _, _, r in segs], sides=12, m=m_star)
    for i, (x, y, z, r) in enumerate(segs):
        add_torus(f"cseg_{i}", major_r=r * 0.78, minor_r=r * 0.36, major_segs=18, minor_segs=8,
                  loc=(x, y, z), rot=(0.20 + i * 0.14, 0, 0), m=m_neb if i % 2 == 0 else m_void)
        add_torus(f"cgld_{i}", major_r=r * 1.06, minor_r=0.018, major_segs=16, loc=(x, y, z), rot=(0.20 + i * 0.14, 0, 0), m=m_gold)

    # 3 Giant Nested Brass & Cyan Clockwork Astrolabe Rings orbiting the worm!
    add_torus("astro_1", major_r=0.64, minor_r=0.030, major_segs=28, loc=(0, 0.02, 0.78), rot=(0.55, 0.35, 0), m=m_gold)
    add_torus("astro_2", major_r=0.54, minor_r=0.022, major_segs=24, loc=(0, 0.02, 0.78), rot=(-0.65, -0.40, 0), m=m_star)
    add_torus("astro_3", major_r=0.46, minor_r=0.024, major_segs=24, loc=(0, 0.02, 0.78), rot=(1.15, 0.20, 0), m=m_gold)

    # Terrifying 4-Jawed Cosmic Devourer Maw
    mx, my, mz = -0.02, -0.36, 1.32
    add_sphere("throat", r=0.22, segs=12, rings=8, loc=(mx, my + 0.04, mz - 0.02), m=m_star)
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + math.pi / 4.0
        add_cone(f"cjaw_{i}", r=0.085, depth=0.30, verts=5,
                 loc=(mx + math.cos(a) * 0.28, my - 0.10, mz + math.sin(a) * 0.24),
                 rot=(1.15 - math.sin(a) * 0.35, math.cos(a) * 0.35, a), m=m_gold)

    finalize_and_export(_out("cosmic_time_worm_boss"), target_height=1.58, max_width_ratio=1.55)


# 16. MINI A1 — Kage Corrompido (Eco 404) (Crouched Cyber-Shinobi + Glitch Afterimage Echo!)
def build_glitch_kage_boss():
    clear_scene()
    m_obs = mat("gk_ob", 0x090d1a, roughness=0.26, metallic=0.82)
    m_cyan = mat("gk_cy", 0x06b6d4, roughness=0.10, emission=0x06b6d4, emission_strength=3.0)
    m_mag = mat("gk_mg", 0xec4899, roughness=0.10, emission=0xec4899, emission_strength=3.0)
    m_echo = mat("gk_ec", 0xec4899, roughness=0.12, emission=0xdb2777, emission_strength=2.0, alpha=0.58)

    # Wide dynamic crouched ninja stance
    for sx in (-1, 1):
        add_tube_path(f"leg_{sx}", [(sx * 0.14, 0, 0.46), (sx * 0.28, -0.10, 0.24), (sx * 0.26, 0.02, 0.04)], [0.075, 0.06, 0.055], sides=7, m=m_obs)
    add_lathe("torso", [(0.16, 0.44), (0.24, 0.72), (0.20, 0.88)], sides=8, m=m_obs)
    add_box("chest_gl", size=(0.24, 0.05, 0.06), loc=(0, -0.22, 0.72), m=m_cyan)
    # Cyber Kabuto Oni-Visor Ninja Helm
    add_sphere("head", r=0.14, segs=10, rings=8, loc=(0, -0.04, 1.02), m=m_obs)
    add_box("visor", size=(0.20, 0.05, 0.05), loc=(0, -0.17, 1.03), m=m_mag)
    for sx in (-1, 1):
        add_blade(f"crest_{sx}", length=0.26, width=0.05, thickness=0.018, loc=(sx * 0.06, -0.14, 1.12), rot=(0.2, sx * -0.55, 0), m=m_cyan)
        add_tube_path(f"arm_{sx}", [(sx * 0.26, 0, 0.84), (sx * 0.36, -0.14, 0.68), (sx * 0.34, -0.28, 0.62)], [0.06, 0.05, 0.045], sides=7, m=m_obs)
    # Billowing pixel-glitch scarf streaming behind (+Y)
    for i in range(6):
        add_box(f"scarf_{i}", size=(0.14 - i * 0.01, 0.14, 0.04), loc=(i * 0.04, 0.18 + i * 0.11, 0.90 - i * 0.04), m=m_mag if i % 2 == 0 else m_cyan)
    # Dual Neon Katanas (one cyan, one magenta)
    add_blade("kat_r", length=0.92, width=0.075, thickness=0.022, loc=(0.36, -0.30, 0.62), rot=(0.75, 0.2, 0), m=m_cyan, curve_y=-0.10)
    add_blade("kat_l", length=0.92, width=0.075, thickness=0.022, loc=(-0.36, -0.30, 0.62), rot=(0.75, -0.2, 0), m=m_mag, curve_y=-0.10)
    # Translucent "Eco 404" Glitch Afterimage Silhouette offset to his left!
    add_box("echo_b", size=(0.26, 0.18, 0.42), loc=(-0.44, 0.16, 0.66), m=m_echo, bevel=0.01)
    add_box("echo_h", size=(0.18, 0.18, 0.18), loc=(-0.44, 0.16, 1.00), m=m_echo, bevel=0.01)

    finalize_and_export(_out("glitch_kage_boss"), target_height=1.44, max_width_ratio=1.60)


# 17. BOSS A1 — Núcleo Null-0, Arquiteto da Falha (Towering Geometric Cyber-Deity Mainframe!)
def build_glitch_architect_boss():
    clear_scene()
    m_obs = mat("ga_ob", 0x090d1a, roughness=0.20, metallic=0.88)
    m_cyan = mat("ga_cy", 0x38bdf8, roughness=0.10, emission=0x0ea5e9, emission_strength=3.0)
    m_red = mat("ga_rd", 0xf43f5e, roughness=0.10, emission=0xf43f5e, emission_strength=3.2)

    # Levitating fractured obsidian octahedron/diamond mainframe core
    add_icosphere("main_core", r=0.40, subdiv=1, scale=(0.95, 0.95, 1.25), loc=(0, 0, 0.90), m=m_obs)
    # Blazing Crimson-Cyan All-Seeing Kernel Eye on front (-Y)
    add_torus("eye_frame", major_r=0.22, minor_r=0.032, major_segs=6, loc=(0, -0.35, 0.92), rot=(math.pi / 2, 0, 0), m=m_cyan)
    add_sphere("eye_core", r=0.16, segs=12, rings=8, scale=(1, 0.45, 1), loc=(0, -0.36, 0.92), m=m_red)
    # 3 Towering Floating Obsidian Server-Monolith Pillars orbiting the core!
    for i in range(3):
        a = (2 * math.pi * i) / 3.0 + math.pi / 6.0
        px, py = math.cos(a) * 0.64, math.sin(a) * 0.64
        add_box(f"srv_{i}", size=(0.18, 0.18, 0.96), loc=(px, py, 0.78), m=m_obs, bevel=0.012)
        for rz in (0.48, 0.74, 1.02):
            add_box(f"led_{i}_{rz}", size=(0.20, 0.20, 0.04), loc=(px, py, rz), m=m_cyan if i % 2 == 0 else m_red)
    # Nested rotating neon wireframe gyroscope rings
    add_torus("g1", major_r=0.58, minor_r=0.022, major_segs=4, loc=(0, 0, 0.90), rot=(0.6, 0.4, 0), m=m_cyan)
    add_torus("g2", major_r=0.52, minor_r=0.022, major_segs=4, loc=(0, 0, 0.90), rot=(-0.5, 0.8, 0), m=m_red)
    # Cascading digital error-blocks hovering at base
    for i in range(6):
        a = (2 * math.pi * i) / 6.0
        add_box(f"eb_{i}", size=(0.12, 0.12, 0.12), loc=(math.cos(a) * 0.34, math.sin(a) * 0.34, 0.16 + (i % 2) * 0.12), m=m_red if i % 2 == 0 else m_cyan)

    finalize_and_export(_out("glitch_architect_boss"), target_height=1.58, max_width_ratio=1.60)


# 18. A5 Elite — Avatar do Cataclismo (Apocalyptic Volcanic Caldera Titan!)
def build_cataclysm_avatar():
    clear_scene()
    m_bas = mat("ca_bs", 0x1c1917, roughness=0.80)
    m_lava = mat("ca_lv", 0xff5500, roughness=0.10, emission=0xff4500, emission_strength=3.2)
    m_gold = mat("ca_gd", 0xfef08a, roughness=0.10, emission=0xfacc15, emission_strength=3.4)

    # Swirling molten magma spire base (erupting elemental colossus)
    add_cone("eruption", r=0.42, depth=0.68, verts=10, loc=(0, 0, 0.34), rot=(math.pi, 0, 0), m=m_lava)
    # Floating cracked obsidian titan torso plates over blazing core
    add_sphere("sun_core", r=0.30, segs=12, rings=10, loc=(0, 0, 0.84), m=m_gold)
    add_box("chest_l", size=(0.24, 0.32, 0.42), loc=(-0.20, 0, 0.86), rot=(0, 0.12, 0), m=m_bas, bevel=0.03)
    add_box("chest_r", size=(0.24, 0.32, 0.42), loc=(0.20, 0, 0.86), rot=(0, -0.12, 0), m=m_bas, bevel=0.03)
    # Volcanic caldera horned head erupting fire!
    add_cylinder("head", r1=0.16, r2=0.18, depth=0.22, verts=8, loc=(0, -0.04, 1.20), m=m_bas, smooth=False)
    add_cone("caldera", r=0.14, depth=0.34, verts=6, loc=(0, -0.04, 1.44), m=m_lava)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.036, segs=6, rings=4, loc=(sx * 0.065, -0.19, 1.22), m=m_gold)
        add_icosphere(f"sh_{sx}", r=0.22, subdiv=1, loc=(sx * 0.48, 0, 1.02), m=m_bas, jitter=0.2, seed=sx + 5)
        add_icosphere(f"fist_{sx}", r=0.20, subdiv=1, loc=(sx * 0.56, -0.22, 0.62), m=m_lava, jitter=0.22, seed=sx + 12)
    # Floating asteroid ring orbiting waist
    add_torus("ring", major_r=0.58, minor_r=0.025, major_segs=18, loc=(0, 0, 0.68), rot=(0.35, 0.2, 0), m=m_lava)

    finalize_and_export(_out("cataclysm_avatar"), target_height=1.50, max_width_ratio=1.55)


def main():
    print("=== Generating ALL 18 Unique Bosses & Mini-Bosses (v2) ===")
    build_devourer_boss()
    build_astaroth_boss()
    build_spectral_harbinger_boss()
    build_forge_titan_boss()
    build_rune_master_boss()
    build_valgar_butcher_boss()
    build_venom_chimera_boss()
    build_quimera_split_bosses()
    build_void_leviathan_boss()
    build_eclipse_knight_boss()
    build_malakor_final_boss()
    build_time_phantom_boss()
    build_cosmic_time_worm_boss()
    build_glitch_kage_boss()
    build_glitch_architect_boss()
    build_cataclysm_avatar()
    print("=== All 18 Unique Bosses Complete! ===")


if __name__ == "__main__":
    main()
