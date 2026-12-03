"""
Lote 3: Gera todos os 90 inimigos e chefes do KazCampaign usando Blender 5.3
com 11 arquétipos anatômicos distintos no estilo Miniatura de RPG Estilizada.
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
    add_wing,
    export_glb,
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))


def _mats(primary, secondary, accent, glow=None, metal=0x475569):
    m_pri = get_material("m_pri", primary, roughness=0.65, metallic=0.18)
    m_sec = get_material("m_sec", secondary, roughness=0.72, metallic=0.12)
    m_acc = get_material("m_acc", accent, roughness=0.30, metallic=0.82)
    m_met = get_material("m_met", metal, roughness=0.28, metallic=0.88)
    m_dark = get_material("m_dark", 0x111827, roughness=0.82)
    gcol = glow if glow is not None else accent
    m_glow = get_material("m_glow", gcol, roughness=0.15, emission=gcol, emission_strength=2.3)
    return m_pri, m_sec, m_acc, m_met, m_dark, m_glow


# ---------------------------------------------------------------------------
# 1. HUMANOID WARRIOR / OVERLORD / BOSS
# ---------------------------------------------------------------------------
def build_warrior(primary, secondary, accent, glow=None, metal=0x475569, scale=1.0,
                  horns=False, wings=False, halo=False, crown=False, cape=True,
                  weapon="greatsword", robe=False, stout=False):
    clear_scene()
    m_pri, m_sec, m_acc, m_met, m_dark, m_glow = _mats(primary, secondary, accent, glow, metal)
    s = scale
    w_mult = 1.25 if stout else 1.0

    # Legs or Robe
    if robe:
        add_cylinder("skirt", r1=0.26 * s, r2=0.16 * s, depth=0.40 * s, verts=10, loc=(0, 0, 0.20 * s), mat=m_pri, bevel=0.015)
        add_torus("hem", major_r=0.26 * s, minor_r=0.02 * s, loc=(0, 0, 0.03 * s), mat=m_acc)
    else:
        for sx in (-0.11 * w_mult, 0.11 * w_mult):
            add_box(f"boot_{sx}", size=(0.11 * s, 0.18 * s, 0.09 * s), loc=(sx * s, -0.02 * s, 0.045 * s), mat=m_dark, bevel=0.018)
            add_cylinder(f"leg_{sx}", r1=0.06 * s, r2=0.075 * s, depth=0.29 * s, verts=8, loc=(sx * s, 0, 0.21 * s), mat=m_sec)

    # Torso
    tw = 0.22 * w_mult * s
    add_cylinder("torso", r1=tw * 0.78, r2=tw, depth=0.36 * s, verts=10, loc=(0, 0, 0.52 * s), mat=m_pri, bevel=0.018)
    add_box("chest", size=(tw * 1.45, 0.24 * s, 0.25 * s), loc=(0, -0.04 * s, 0.54 * s), mat=m_met, bevel=0.025)
    add_sphere("core", r=0.06 * s, segs=8, rings=6, loc=(0, -0.16 * s, 0.54 * s), mat=m_glow)

    # Pauldrons & Arms
    for sx in (-1, 1):
        px = sx * (tw + 0.06 * s)
        add_sphere(f"pauldron_{sx}", r=0.12 * s, segs=10, rings=8, scale=(1.2, 1.0, 0.8), loc=(px, 0, 0.65 * s), mat=m_met)
        add_cone(f"pspike_{sx}", r=0.035 * s, depth=0.14 * s, verts=5, loc=(px + sx * 0.06 * s, 0, 0.75 * s), rot=(0, sx * -0.45, 0), mat=m_acc)
        add_cylinder(f"arm_{sx}", r1=0.052 * s, r2=0.062 * s, depth=0.27 * s, verts=8, loc=(px, -0.06 * s, 0.48 * s), rot=(0.45, sx * -0.12, 0), mat=m_sec)

    # Head
    hz = 0.82 * s
    add_cylinder("helm", r1=0.14 * s, r2=0.13 * s, depth=0.23 * s, verts=10, loc=(0, 0, hz), mat=m_met, bevel=0.015)
    add_sphere("helm_top", r=0.132 * s, segs=10, rings=8, loc=(0, 0, hz + 0.09 * s), mat=m_met)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.026 * s, segs=6, rings=4, loc=(sx * 0.05 * s, -0.13 * s, hz + 0.01 * s), mat=m_glow)

    if horns:
        for sx in (-1, 1):
            add_horn(f"horn_{sx}", length=0.30 * s, r_base=0.045 * s, curve=0.12 * s, loc=(sx * 0.11 * s, 0, hz + 0.10 * s), rot=(0, sx * -0.85, 0), mat=m_acc)
    if crown:
        add_torus("crown", major_r=0.14 * s, minor_r=0.022 * s, loc=(0, 0, hz + 0.14 * s), mat=m_acc)
        for i in range(5):
            a = (2 * math.pi * i) / 5.0
            add_cone(f"csp_{i}", r=0.028 * s, depth=0.12 * s, verts=4, loc=(math.cos(a) * 0.13 * s, math.sin(a) * 0.13 * s, hz + 0.20 * s), mat=m_glow if i == 0 else m_acc)
    if halo:
        add_torus("halo", major_r=0.28 * s, minor_r=0.02 * s, loc=(0, 0.14 * s, hz + 0.08 * s), rot=(math.pi / 2, 0, 0), mat=m_glow)
    if cape:
        add_cape("cape", width_top=0.34 * s, width_bot=0.52 * s, height=0.58 * s, loc=(0, 0.15 * s, 0.65 * s), mat=m_pri)
    if wings:
        add_wing("wing_l", side=-1, span=0.68 * s, height=0.55 * s, loc=(0, 0.14 * s, 0.62 * s), mat=m_sec, trim_mat=m_acc)
        add_wing("wing_r", side=1, span=0.68 * s, height=0.55 * s, loc=(0, 0.14 * s, 0.62 * s), mat=m_sec, trim_mat=m_acc)

    # Weapon
    wx = tw + 0.14 * s
    lx = -(tw + 0.14 * s)
    if weapon == "greatsword":
        add_cylinder("hilt", r1=0.028 * s, r2=0.028 * s, depth=0.24 * s, verts=6, loc=(wx, -0.22 * s, 0.38 * s), rot=(0.28, 0, 0), mat=m_dark)
        add_box("guard", size=(0.24 * s, 0.05 * s, 0.05 * s), loc=(wx, -0.25 * s, 0.49 * s), rot=(0.28, 0, 0), mat=m_acc, bevel=0.01)
        add_blade("blade", length=0.88 * s, width=0.12 * s, thickness=0.032 * s, loc=(wx, -0.26 * s, 0.50 * s), rot=(0.28, 0, 0), mat=m_glow)
    elif weapon == "greataxe":
        add_cylinder("shaft", r1=0.03 * s, r2=0.03 * s, depth=0.96 * s, verts=8, loc=(wx, -0.22 * s, 0.56 * s), rot=(0.22, 0, 0), mat=m_dark)
        add_box("axe1", size=(0.26 * s, 0.04 * s, 0.30 * s), loc=(wx + 0.11 * s, -0.30 * s, 0.90 * s), rot=(0.22, 0, 0), mat=m_met, bevel=0.012)
        add_box("axe2", size=(0.26 * s, 0.04 * s, 0.30 * s), loc=(wx - 0.11 * s, -0.30 * s, 0.90 * s), rot=(0.22, 0, 0), mat=m_met, bevel=0.012)
    elif weapon == "hammer":
        add_cylinder("shaft", r1=0.032 * s, r2=0.032 * s, depth=0.88 * s, verts=8, loc=(wx, -0.22 * s, 0.54 * s), rot=(0.22, 0, 0), mat=m_dark)
        add_box("head", size=(0.22 * s, 0.36 * s, 0.22 * s), loc=(wx, -0.30 * s, 0.92 * s), rot=(0.22, 0, 0), mat=m_met, bevel=0.03)
        add_box("glow_b", size=(0.23 * s, 0.10 * s, 0.10 * s), loc=(wx, -0.30 * s, 0.92 * s), rot=(0.22, 0, 0), mat=m_glow)
    elif weapon == "scythe":
        add_cylinder("pole", r1=0.026 * s, r2=0.026 * s, depth=1.18 * s, verts=8, loc=(wx, -0.20 * s, 0.58 * s), rot=(0.18, 0, 0), mat=m_dark)
        add_blade("sc_b", length=0.60 * s, width=0.11 * s, thickness=0.025 * s, loc=(wx, -0.28 * s, 1.08 * s), rot=(0.15, -1.35, 0.2), mat=m_glow)
    elif weapon == "spear":
        add_cylinder("pole", r1=0.026 * s, r2=0.026 * s, depth=1.22 * s, verts=8, loc=(wx, -0.20 * s, 0.60 * s), rot=(0.28, 0, 0), mat=m_dark)
        add_cone("tip", r=0.075 * s, depth=0.34 * s, verts=6, loc=(wx, -0.38 * s, 1.20 * s), rot=(0.28, 0, 0), mat=m_glow)
    elif weapon == "staff":
        add_cylinder("pole", r1=0.026 * s, r2=0.024 * s, depth=1.15 * s, verts=8, loc=(wx, -0.18 * s, 0.58 * s), rot=(0.12, 0, 0), mat=m_dark)
        add_torus("ring", major_r=0.10 * s, minor_r=0.02 * s, loc=(wx, -0.24 * s, 1.14 * s), rot=(math.pi / 2, 0, 0), mat=m_acc)
        add_crystal_prism("gem", r=0.065 * s, h=0.26 * s, sides=6, tip_h=0.10 * s, loc=(wx, -0.24 * s, 1.04 * s), mat=m_glow)
    elif weapon == "gun":
        add_cylinder("barrel", r1=0.05 * s, r2=0.04 * s, depth=0.62 * s, verts=8, loc=(wx - 0.04 * s, -0.36 * s, 0.48 * s), rot=(math.pi / 2, 0, 0), mat=m_met)
        add_sphere("muzzle", r=0.045 * s, segs=8, rings=6, loc=(wx - 0.04 * s, -0.66 * s, 0.48 * s), mat=m_glow)
    elif weapon == "bow":
        add_torus("bow", major_r=0.34 * s, minor_r=0.022 * s, major_segs=14, loc=(lx, -0.18 * s, 0.52 * s), rot=(0, math.pi / 2, 0.2), mat=m_acc)
    elif weapon == "dual_blades":
        add_blade("bl_r", length=0.52 * s, width=0.08 * s, thickness=0.025 * s, loc=(wx, -0.22 * s, 0.44 * s), rot=(0.65, 0.2, 0), mat=m_glow)
        add_blade("bl_l", length=0.52 * s, width=0.08 * s, thickness=0.025 * s, loc=(lx, -0.22 * s, 0.44 * s), rot=(0.65, -0.2, 0), mat=m_glow)


# ---------------------------------------------------------------------------
# 2. GOBLIN / KOBOLD / ORC (Stout / Hunched Raiders)
# ---------------------------------------------------------------------------
def build_goblinoid(primary, secondary, accent, glow=0xfacc15, scale=0.85, ears=True, weapon="dagger"):
    clear_scene()
    m_pri, m_sec, m_acc, m_met, m_dark, m_glow = _mats(primary, secondary, accent, glow)
    s = scale
    for sx in (-0.10, 0.10):
        add_box(f"foot_{sx}", size=(0.09 * s, 0.15 * s, 0.07 * s), loc=(sx * s, -0.02 * s, 0.035 * s), mat=m_dark, bevel=0.015)
        add_cylinder(f"leg_{sx}", r1=0.05 * s, r2=0.06 * s, depth=0.22 * s, verts=7, loc=(sx * s, 0, 0.16 * s), mat=m_pri)
    add_cylinder("torso", r1=0.15 * s, r2=0.18 * s, depth=0.28 * s, verts=8, loc=(0, 0, 0.40 * s), mat=m_sec, bevel=0.015)
    add_sphere("head", r=0.15 * s, segs=10, rings=8, scale=(1.05, 1.0, 0.92), loc=(0, -0.04 * s, 0.66 * s), mat=m_pri)
    add_cone("nose", r=0.04 * s, depth=0.11 * s, verts=5, loc=(0, -0.19 * s, 0.65 * s), rot=(-math.pi / 2, 0, 0), mat=m_pri)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.03 * s, segs=6, rings=4, loc=(sx * 0.055 * s, -0.16 * s, 0.69 * s), mat=m_glow)
        if ears:
            add_cone(f"ear_{sx}", r=0.045 * s, depth=0.19 * s, verts=5, loc=(sx * 0.20 * s, 0.02 * s, 0.69 * s), rot=(0, sx * -1.3, 0), mat=m_pri)
        add_cylinder(f"arm_{sx}", r1=0.042 * s, r2=0.05 * s, depth=0.22 * s, verts=7, loc=(sx * 0.21 * s, -0.06 * s, 0.42 * s), rot=(0.5, 0, 0), mat=m_pri)
    if weapon == "gun":
        add_cylinder("gun", r1=0.045 * s, r2=0.035 * s, depth=0.52 * s, verts=8, loc=(0.20 * s, -0.32 * s, 0.42 * s), rot=(math.pi / 2, 0, 0), mat=m_met)
        add_sphere("mz", r=0.04 * s, segs=6, rings=4, loc=(0.20 * s, -0.58 * s, 0.42 * s), mat=m_glow)
    elif weapon == "axe":
        add_cylinder("shaft", r1=0.025 * s, r2=0.025 * s, depth=0.68 * s, verts=6, loc=(0.24 * s, -0.18 * s, 0.48 * s), rot=(0.25, 0, 0), mat=m_dark)
        add_box("axe", size=(0.22 * s, 0.035 * s, 0.22 * s), loc=(0.24 * s, -0.26 * s, 0.76 * s), rot=(0.25, 0, 0), mat=m_met, bevel=0.01)
    else:
        add_blade("dag", length=0.38 * s, width=0.065 * s, thickness=0.02 * s, loc=(0.24 * s, -0.20 * s, 0.36 * s), rot=(0.75, 0, 0), mat=m_met)


# ---------------------------------------------------------------------------
# 3. GOLEM / COLOSSUS / AUTOMATON / GARGOYLE
# ---------------------------------------------------------------------------
def build_golem(primary, secondary, accent, glow=0xf97316, scale=1.15, wings=False, gears=False):
    clear_scene()
    m_pri, m_sec, m_acc, m_met, m_dark, m_glow = _mats(primary, secondary, accent, glow, primary)
    s = scale
    # Heavy pillar legs
    for sx in (-0.17, 0.17):
        add_box(f"leg_{sx}", size=(0.18 * s, 0.20 * s, 0.36 * s), loc=(sx * s, 0, 0.18 * s), mat=m_sec, bevel=0.03)
    # Massive hunched boulder/armored torso
    add_box("torso", size=(0.56 * s, 0.38 * s, 0.46 * s), loc=(0, 0, 0.58 * s), mat=m_pri, bevel=0.05)
    add_crystal_prism("core", r=0.10 * s, h=0.22 * s, sides=6, tip_h=0.08 * s, loc=(0, -0.19 * s, 0.48 * s), rot=(-math.pi / 2, 0, 0), mat=m_glow)
    # Head inset
    add_box("head", size=(0.24 * s, 0.22 * s, 0.20 * s), loc=(0, -0.08 * s, 0.88 * s), mat=m_sec, bevel=0.03)
    add_box("visor", size=(0.18 * s, 0.04 * s, 0.05 * s), loc=(0, -0.19 * s, 0.89 * s), mat=m_glow)
    # Huge fists
    for sx in (-1, 1):
        add_icosphere(f"sh_{sx}", r=0.18 * s, subdiv=1, loc=(sx * 0.36 * s, 0, 0.74 * s), mat=m_acc, jitter=0.12, seed=sx + 5)
        add_box(f"arm_{sx}", size=(0.16 * s, 0.16 * s, 0.36 * s), loc=(sx * 0.38 * s, -0.06 * s, 0.48 * s), rot=(0.2, 0, 0), mat=m_pri, bevel=0.03)
        add_box(f"fist_{sx}", size=(0.20 * s, 0.22 * s, 0.20 * s), loc=(sx * 0.39 * s, -0.12 * s, 0.26 * s), mat=m_acc, bevel=0.035)
    if wings:
        add_wing("gw_l", side=-1, span=0.62 * s, height=0.50 * s, loc=(0, 0.18 * s, 0.68 * s), mat=m_sec, trim_mat=m_acc)
        add_wing("gw_r", side=1, span=0.62 * s, height=0.50 * s, loc=(0, 0.18 * s, 0.68 * s), mat=m_sec, trim_mat=m_acc)
    if gears:
        add_torus("gear1", major_r=0.22 * s, minor_r=0.04 * s, major_segs=10, loc=(0, 0.22 * s, 0.66 * s), rot=(math.pi / 2, 0, 0), mat=m_acc)
        add_cylinder("chimney", r1=0.06 * s, r2=0.07 * s, depth=0.24 * s, verts=8, loc=(0.18 * s, 0.12 * s, 0.92 * s), mat=m_dark)


# ---------------------------------------------------------------------------
# 4. QUADRUPED BEAST (Wolves, Hounds, Bears, Lions, Goats)
# ---------------------------------------------------------------------------
def build_quadruped(primary, secondary, accent, glow=0x38bdf8, scale=1.0, mane=False, horns=False, bulk=1.0):
    clear_scene()
    m_pri, m_sec, m_acc, m_met, m_dark, m_glow = _mats(primary, secondary, accent, glow)
    s = scale
    # Body
    add_box("body", size=(0.30 * bulk * s, 0.62 * s, 0.26 * bulk * s), loc=(0, 0.04 * s, 0.36 * s), mat=m_pri, bevel=0.055)
    # 4 legs
    for sx in (-0.12 * bulk, 0.12 * bulk):
        for sy in (-0.20, 0.24):
            add_cylinder(f"leg_{sx}_{sy}", r1=0.048 * bulk * s, r2=0.058 * bulk * s, depth=0.32 * s, verts=7, loc=(sx * s, sy * s, 0.16 * s), mat=m_sec)
    # Head & snout
    add_box("head", size=(0.22 * bulk * s, 0.24 * s, 0.20 * s), loc=(0, -0.32 * s, 0.48 * s), mat=m_pri, bevel=0.04)
    add_box("snout", size=(0.13 * s, 0.18 * s, 0.11 * s), loc=(0, -0.46 * s, 0.44 * s), mat=m_sec, bevel=0.025)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.028 * s, segs=6, rings=4, loc=(sx * 0.075 * s, -0.42 * s, 0.52 * s), mat=m_glow)
        add_cone(f"ear_{sx}", r=0.04 * s, depth=0.12 * s, verts=5, loc=(sx * 0.08 * s, -0.28 * s, 0.62 * s), mat=m_acc)
        if horns:
            add_horn(f"horn_{sx}", length=0.24 * s, r_base=0.036 * s, curve=0.10 * s, loc=(sx * 0.09 * s, -0.26 * s, 0.58 * s), rot=(-0.4, sx * -0.5, 0), mat=m_acc)
    if mane:
        add_icosphere("mane", r=0.22 * s, subdiv=1, scale=(1.1, 0.85, 1.1), loc=(0, -0.22 * s, 0.48 * s), mat=m_acc, jitter=0.16, seed=3)
    # Tail
    add_horn("tail", length=0.34 * s, r_base=0.045 * s, curve=0.14 * s, loc=(0, 0.34 * s, 0.40 * s), rot=(-1.1, 0, 0), mat=m_acc)


# ---------------------------------------------------------------------------
# 5. DRAKE / DRAGON / CHIMERA BOSS
# ---------------------------------------------------------------------------
def build_drake(primary, secondary, accent, glow=0xf97316, scale=1.15):
    clear_scene()
    m_pri, m_sec, m_acc, m_met, m_dark, m_glow = _mats(primary, secondary, accent, glow)
    s = scale
    # Muscular torso
    add_box("body", size=(0.34 * s, 0.56 * s, 0.30 * s), loc=(0, 0.04 * s, 0.40 * s), rot=(0.25, 0, 0), mat=m_pri, bevel=0.06)
    # Legs
    for sx in (-0.16, 0.16):
        add_cylinder(f"fleg_{sx}", r1=0.055 * s, r2=0.07 * s, depth=0.34 * s, verts=7, loc=(sx * s, -0.18 * s, 0.18 * s), mat=m_sec)
        add_cylinder(f"bleg_{sx}", r1=0.06 * s, r2=0.08 * s, depth=0.34 * s, verts=7, loc=(sx * s, 0.22 * s, 0.18 * s), mat=m_sec)
    # Neck & horned dragon head
    add_cylinder("neck", r1=0.11 * s, r2=0.085 * s, depth=0.36 * s, verts=8, loc=(0, -0.26 * s, 0.66 * s), rot=(0.45, 0, 0), mat=m_pri)
    add_box("head", size=(0.22 * s, 0.30 * s, 0.18 * s), loc=(0, -0.40 * s, 0.84 * s), mat=m_pri, bevel=0.035)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.03 * s, segs=6, rings=4, loc=(sx * 0.08 * s, -0.50 * s, 0.87 * s), mat=m_glow)
        add_horn(f"dhorn_{sx}", length=0.28 * s, r_base=0.038 * s, curve=0.10 * s, loc=(sx * 0.08 * s, -0.32 * s, 0.92 * s), rot=(-0.8, sx * -0.35, 0), mat=m_acc)
    # Wings
    add_wing("dw_l", side=-1, span=0.82 * s, height=0.60 * s, loc=(0, 0.04 * s, 0.56 * s), mat=m_sec, trim_mat=m_acc)
    add_wing("dw_r", side=1, span=0.82 * s, height=0.60 * s, loc=(0, 0.04 * s, 0.56 * s), mat=m_sec, trim_mat=m_acc)
    # Spiked Tail
    add_horn("tail", length=0.58 * s, r_base=0.08 * s, curve=0.20 * s, loc=(0, 0.30 * s, 0.34 * s), rot=(-1.35, 0, 0), mat=m_pri)


# ---------------------------------------------------------------------------
# 6. ARACHNID / CRAWLER / PARASITE
# ---------------------------------------------------------------------------
def build_arachnid(primary, secondary, accent, glow=0xef4444, scale=1.0):
    clear_scene()
    m_pri, m_sec, m_acc, m_met, m_dark, m_glow = _mats(primary, secondary, accent, glow)
    s = scale
    add_sphere("abdomen", r=0.24 * s, segs=10, rings=8, scale=(1.0, 1.25, 0.9), loc=(0, 0.22 * s, 0.30 * s), mat=m_pri)
    add_sphere("thorax", r=0.15 * s, segs=10, rings=8, loc=(0, -0.12 * s, 0.26 * s), mat=m_sec)
    # Multi eyes
    for sx in (-0.06, -0.02, 0.02, 0.06):
        add_sphere(f"eye_{sx}", r=0.022 * s, segs=6, rings=4, loc=(sx * s, -0.26 * s, 0.29 * s), mat=m_glow)
    # 8 legs
    for sx in (-1, 1):
        for i, sy in enumerate((-0.14, -0.04, 0.06, 0.16)):
            ang = (i - 1.5) * 0.35
            add_cylinder(f"u_{sx}_{i}", r1=0.025 * s, r2=0.02 * s, depth=0.28 * s, verts=6,
                         loc=(sx * 0.22 * s, sy * s, 0.30 * s), rot=(0, sx * 0.85, ang), mat=m_dark)
            add_cylinder(f"l_{sx}_{i}", r1=0.02 * s, r2=0.012 * s, depth=0.32 * s, verts=6,
                         loc=(sx * 0.38 * s, (sy + math.sin(ang) * 0.08) * s, 0.16 * s), rot=(0, sx * -0.35, ang), mat=m_acc)


# ---------------------------------------------------------------------------
# 7. SERPENT / WORM / LEVIATHAN / TENTACLE
# ---------------------------------------------------------------------------
def build_serpent(primary, secondary, accent, glow=0x22d3ee, scale=1.1, rings_n=6, chrono=False):
    clear_scene()
    m_pri, m_sec, m_acc, m_met, m_dark, m_glow = _mats(primary, secondary, accent, glow)
    s = scale
    # Coiled rearing segments
    for i in range(rings_n):
        t = i / max(1, rings_n - 1)
        ang = t * math.pi * 1.4
        r = (0.16 - t * 0.04) * s
        x = math.sin(ang) * 0.14 * s * (1 - t * 0.6)
        y = (0.18 - t * 0.34) * s
        z = (0.12 + t * 0.82) * s
        add_sphere(f"seg_{i}", r=r, segs=10, rings=8, scale=(1.1, 1.0, 0.9), loc=(x, y, z), mat=m_pri if i % 2 == 0 else m_sec)
        add_cone(f"fin_{i}", r=0.04 * s, depth=0.14 * s, verts=5, loc=(x, y + r * 0.9, z), rot=(0.9, 0, 0), mat=m_acc)
    # Maw head
    add_box("head", size=(0.24 * s, 0.28 * s, 0.20 * s), loc=(0, -0.22 * s, 0.96 * s), mat=m_pri, bevel=0.04)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032 * s, segs=6, rings=4, loc=(sx * 0.09 * s, -0.34 * s, 1.00 * s), mat=m_glow)
        add_horn(f"fang_{sx}", length=0.16 * s, r_base=0.025 * s, curve=0.04 * s, loc=(sx * 0.07 * s, -0.36 * s, 0.88 * s), rot=(math.pi, 0, 0), mat=m_acc)
    if chrono:
        add_torus("chrono_ring", major_r=0.38 * s, minor_r=0.028 * s, major_segs=18, loc=(0, 0, 0.56 * s), rot=(0.5, 0.3, 0), mat=m_glow)


# ---------------------------------------------------------------------------
# 8. FLOATING ELDRITCH / SPECTER / ELEMENTAL / BLOB / EYE
# ---------------------------------------------------------------------------
def build_eldritch(primary, secondary, accent, glow=0xa855f7, scale=1.0, eye_giant=False, blob=False):
    clear_scene()
    m_pri, m_sec, m_acc, m_met, m_dark, m_glow = _mats(primary, secondary, accent, glow)
    s = scale
    if blob:
        add_icosphere("blob_base", r=0.32 * s, subdiv=2, scale=(1.2, 1.15, 0.65), loc=(0, 0, 0.20 * s), mat=m_pri, jitter=0.18, seed=19, smooth=True)
        add_icosphere("blob_top", r=0.20 * s, subdiv=1, loc=(0.04 * s, -0.04 * s, 0.42 * s), mat=m_sec, jitter=0.15, seed=23, smooth=True)
        for sx in (-0.09, 0.09):
            add_sphere(f"eye_{sx}", r=0.038 * s, segs=8, rings=6, loc=(sx * s, -0.24 * s, 0.36 * s), mat=m_glow)
    elif eye_giant:
        add_sphere("eyeball", r=0.28 * s, segs=14, rings=10, loc=(0, 0, 0.56 * s), mat=m_pri)
        add_sphere("iris", r=0.15 * s, segs=12, rings=8, scale=(1, 0.4, 1), loc=(0, -0.24 * s, 0.56 * s), mat=m_glow)
        add_sphere("pupil", r=0.07 * s, segs=8, rings=6, scale=(0.5, 0.4, 1.2), loc=(0, -0.28 * s, 0.56 * s), mat=m_dark)
        for i in range(6):
            a = (2 * math.pi * i) / 6.0
            add_horn(f"tent_{i}", length=0.38 * s, r_base=0.04 * s, curve=0.14 * s, loc=(math.cos(a) * 0.16 * s, math.sin(a) * 0.16 * s, 0.36 * s), rot=(math.pi - 0.3, 0, a), mat=m_sec)
        add_torus("ring", major_r=0.38 * s, minor_r=0.018 * s, loc=(0, 0, 0.56 * s), rot=(0.5, 0.4, 0), mat=m_acc)
    else:
        # Floating wraith / elemental core
        add_cone("wisp_tail", r=0.22 * s, depth=0.46 * s, verts=8, loc=(0, 0, 0.32 * s), rot=(math.pi, 0, 0), mat=m_sec)
        add_icosphere("core", r=0.22 * s, subdiv=1, loc=(0, 0, 0.62 * s), mat=m_pri, jitter=0.14, seed=31)
        for sx in (-1, 1):
            add_sphere(f"eye_{sx}", r=0.034 * s, segs=6, rings=4, loc=(sx * 0.07 * s, -0.19 * s, 0.66 * s), mat=m_glow)
            add_crystal_prism(f"shard_{sx}", r=0.06 * s, h=0.26 * s, sides=5, tip_h=0.10 * s, loc=(sx * 0.30 * s, 0, 0.54 * s), rot=(0.2, sx * 0.3, 0), mat=m_glow)
        add_torus("orbit", major_r=0.34 * s, minor_r=0.018 * s, loc=(0, 0, 0.60 * s), rot=(0.4, -0.3, 0), mat=m_acc)


# ---------------------------------------------------------------------------
# 9. CYBER GLITCH ENTITIES
# ---------------------------------------------------------------------------
def build_glitch(primary=0x090d1a, cyan=0x06b6d4, magenta=0xec4899, scale=1.0, boss=False):
    clear_scene()
    m_obs = get_material("g_obs", primary, roughness=0.32, metallic=0.75)
    m_c = get_material("g_c", cyan, roughness=0.15, emission=cyan, emission_strength=2.5)
    m_m = get_material("g_m", magenta, roughness=0.15, emission=magenta, emission_strength=2.5)
    s = scale
    # Fragmented floating voxel body
    add_box("core", size=(0.34 * s, 0.28 * s, 0.42 * s), loc=(0, 0, 0.50 * s), mat=m_obs, bevel=0.015)
    add_box("head", size=(0.24 * s, 0.24 * s, 0.22 * s), loc=(0, 0, 0.84 * s), rot=(0, 0, 0.15), mat=m_obs, bevel=0.012)
    add_box("visor", size=(0.20 * s, 0.04 * s, 0.06 * s), loc=(0, -0.12 * s, 0.85 * s), mat=m_c)
    add_box("strip", size=(0.38 * s, 0.32 * s, 0.05 * s), loc=(0, 0, 0.50 * s), mat=m_m)
    # Floating glitch cubes
    for i in range(6):
        a = (2 * math.pi * i) / 6.0
        r = (0.34 + (i % 2) * 0.08) * s
        add_box(f"vox_{i}", size=(0.09 * s, 0.09 * s, 0.09 * s), loc=(math.cos(a) * r, math.sin(a) * r, (0.30 + i * 0.11) * s), mat=m_c if i % 2 == 0 else m_m)
    if boss:
        add_torus("holo_ring", major_r=0.48 * s, minor_r=0.025 * s, major_segs=16, loc=(0, 0.14 * s, 0.72 * s), rot=(math.pi / 2, 0, 0), mat=m_c)
        add_blade("cyber_blade", length=0.86 * s, width=0.11 * s, thickness=0.025 * s, loc=(0.34 * s, -0.22 * s, 0.42 * s), rot=(0.35, 0, 0), mat=m_m)


# ---------------------------------------------------------------------------
# 10. CRYSTALS / ORBS / MIMIC / TRAINING DUMMIES
# ---------------------------------------------------------------------------
def build_crystal_unit(col, core_col):
    clear_scene()
    m_c = get_material("c_main", col, roughness=0.12, metallic=0.15, emission=col, emission_strength=1.8)
    m_core = get_material("c_core", core_col, roughness=0.1, emission=core_col, emission_strength=2.4)
    add_crystal_prism("main", r=0.20, h=0.95, sides=6, tip_h=0.30, loc=(0, 0, 0.08), mat=m_c)
    add_torus("ring1", major_r=0.32, minor_r=0.02, loc=(0, 0, 0.50), rot=(0.6, 0.3, 0), mat=m_core)
    add_torus("ring2", major_r=0.26, minor_r=0.016, loc=(0, 0, 0.50), rot=(-0.5, 0.7, 0), mat=m_c)


def build_orb_unit(col, ring_col):
    clear_scene()
    m_o = get_material("o_core", col, roughness=0.12, emission=col, emission_strength=2.5)
    m_r = get_material("o_ring", ring_col, roughness=0.25, metallic=0.85, emission=ring_col, emission_strength=0.9)
    add_sphere("orb", r=0.24, segs=14, rings=10, loc=(0, 0, 0.54), mat=m_o)
    add_torus("r1", major_r=0.34, minor_r=0.024, loc=(0, 0, 0.54), rot=(0.55, 0.2, 0), mat=m_r)
    add_torus("r2", major_r=0.30, minor_r=0.018, loc=(0, 0, 0.54), rot=(-0.45, 0.8, 0), mat=m_r)


def build_mimic():
    clear_scene()
    m_wood = get_material("chest_w", 0x6b3e1b, roughness=0.78)
    m_gold = get_material("chest_g", 0xf59e0b, roughness=0.28, metallic=0.88)
    m_teeth = get_material("teeth", 0xf8fafc, roughness=0.35)
    m_tongue = get_material("tongue", 0xec4899, roughness=0.4, emission=0xdb2777, emission_strength=0.6)
    m_eye = get_material("eye", 0xfacc15, roughness=0.15, emission=0xfacc15, emission_strength=2.2)
    add_box("bottom", size=(0.54, 0.40, 0.28), loc=(0, 0, 0.16), mat=m_wood, bevel=0.02)
    add_box("lid", size=(0.54, 0.38, 0.16), loc=(0, 0.08, 0.44), rot=(-0.55, 0, 0), mat=m_wood, bevel=0.025)
    add_box("band", size=(0.58, 0.42, 0.06), loc=(0, 0, 0.16), mat=m_gold, bevel=0.01)
    for i in range(-2, 3):
        add_cone(f"t_{i}", r=0.032, depth=0.10, verts=4, loc=(i * 0.095, -0.18, 0.33), mat=m_teeth)
    add_horn("tongue", length=0.30, r_base=0.06, curve=0.12, loc=(0, -0.12, 0.26), rot=(-1.4, 0, 0), mat=m_tongue)
    for sx in (-0.14, 0.14):
        add_sphere(f"eye_{sx}", r=0.04, segs=8, rings=6, loc=(sx, -0.15, 0.46), mat=m_eye)


def build_dummy(variant="basic"):
    clear_scene()
    m_wood = get_material("d_wood", 0x784c2a, roughness=0.85)
    m_straw = get_material("d_straw", 0xd6b065, roughness=0.9)
    m_armor = get_material("d_armor", 0x64748b if variant == "armored" else 0x6d28d9, roughness=0.35, metallic=0.8)
    m_glow = get_material("d_glow", 0xc084fc, roughness=0.15, emission=0xa855f7, emission_strength=2.0)
    add_cylinder("base", r1=0.22, r2=0.22, depth=0.06, verts=8, loc=(0, 0, 0.03), mat=m_wood)
    add_cylinder("post", r1=0.05, r2=0.05, depth=0.82, verts=8, loc=(0, 0, 0.44), mat=m_wood)
    add_box("crossbar", size=(0.58, 0.06, 0.06), loc=(0, 0, 0.58), mat=m_wood, bevel=0.01)
    add_cylinder("body", r1=0.14, r2=0.17, depth=0.34, verts=8, loc=(0, 0, 0.52), mat=m_armor if variant != "basic" else m_straw)
    add_sphere("head", r=0.12, segs=10, rings=8, loc=(0, 0, 0.80), mat=m_armor if variant == "armored" else m_straw)
    if variant == "mystic":
        add_torus("ring", major_r=0.26, minor_r=0.018, loc=(0, 0, 0.56), rot=(0.4, 0.2, 0), mat=m_glow)


# ===========================================================================
# COMPLETE REGISTRY OF ALL 90 MONSTERS & BOSSES
# ===========================================================================
MONSTER_SPECS = {
    # Early / Classic Monsters
    "goblin":                  ("goblin", dict(primary=0x4d7c0f, secondary=0x78350f, accent=0x94a3b8, glow=0xfacc15, scale=0.85, weapon="dagger")),
    "orc":                     ("goblin", dict(primary=0x365314, secondary=0x451a03, accent=0xd97706, glow=0xef4444, scale=1.10, weapon="axe")),
    "kobold_gunner":           ("goblin", dict(primary=0x9a3412, secondary=0x334155, accent=0xf59e0b, glow=0xf97316, scale=0.88, weapon="gun")),
    "spider":                  ("arachnid", dict(primary=0x1f2937, secondary=0x374151, accent=0xef4444, glow=0xef4444, scale=0.95)),
    "spectral_wolf":           ("quadruped", dict(primary=0x0e7490, secondary=0x164e63, accent=0x67e8f9, glow=0x22d3ee, scale=0.95)),
    "thunder_wolf":            ("quadruped", dict(primary=0x312e81, secondary=0x1e1b4b, accent=0xfacc15, glow=0xfde047, scale=1.0, mane=True)),
    "hell_hound":              ("quadruped", dict(primary=0x450a0a, secondary=0x1c1917, accent=0xf97316, glow=0xf97316, scale=1.0, horns=True)),
    "temporal_hound":          ("quadruped", dict(primary=0x0f766e, secondary=0x134e4a, accent=0xfbbf24, glow=0x2dd4bf, scale=1.0)),
    "war_bear":                ("quadruped", dict(primary=0x573418, secondary=0x3b2310, accent=0x94a3b8, glow=0xfbbf24, scale=1.12, bulk=1.35)),
    "steppe_hunter":           ("warrior", dict(primary=0x78350f, secondary=0x451a03, accent=0xd97706, weapon="bow", cape=True)),
    "berserker_warrior":       ("warrior", dict(primary=0x991b1b, secondary=0x451a03, accent=0xf59e0b, horns=True, weapon="greataxe", stout=True)),
    "thorn_witch":             ("warrior", dict(primary=0x14532d, secondary=0x3b0764, accent=0xa855f7, glow=0x4ade80, robe=True, weapon="staff")),
    "storm_shaman":            ("warrior", dict(primary=0x1e3a8a, secondary=0x0f172a, accent=0x38bdf8, glow=0xfacc15, robe=True, horns=True, weapon="staff")),
    "dark_mage":               ("warrior", dict(primary=0x3b0764, secondary=0x18181b, accent=0xc084fc, glow=0xa855f7, robe=True, weapon="staff")),
    "pyromancer":              ("warrior", dict(primary=0x9a3412, secondary=0x450a0a, accent=0xf97316, glow=0xf97316, robe=True, weapon="staff")),
    "cursed_blacksmith":       ("warrior", dict(primary=0x292524, secondary=0x7c2d12, accent=0xf97316, glow=0xfb923c, stout=True, weapon="hammer")),
    "fallen_knight":           ("warrior", dict(primary=0x1e293b, secondary=0x0f172a, accent=0xef4444, glow=0xef4444, weapon="greatsword")),
    "black_sun_templar":       ("warrior", dict(primary=0x18181b, secondary=0x451a03, accent=0xf59e0b, glow=0xfbbf24, halo=True, weapon="greatsword")),
    "doom_inquisitor":         ("warrior", dict(primary=0x450a0a, secondary=0x18181b, accent=0xf59e0b, glow=0xef4444, robe=True, weapon="scythe")),
    "chaos_praetorian":        ("warrior", dict(primary=0x581c87, secondary=0x18181b, accent=0xec4899, glow=0xf472b6, horns=True, weapon="spear")),
    "celestial_slayer":        ("warrior", dict(primary=0xf8fafc, secondary=0x1e293b, accent=0xfbbf24, glow=0x38bdf8, wings=True, halo=True, weapon="greatsword")),
    "dark_valkyrie":           ("warrior", dict(primary=0x1e1b4b, secondary=0x3b0764, accent=0xc084fc, glow=0xa855f7, wings=True, weapon="spear")),
    "fallen_seraph":           ("warrior", dict(primary=0x312e81, secondary=0x090d1a, accent=0xf59e0b, glow=0xef4444, wings=True, halo=True, weapon="greatsword")),
    "eclipse_herald":          ("warrior", dict(primary=0x0f172a, secondary=0x451a03, accent=0xf59e0b, glow=0xf97316, robe=True, halo=True, weapon="staff")),
    "twilight_reaper":         ("warrior", dict(primary=0x1e1b4b, secondary=0x090d1a, accent=0x818cf8, glow=0xc084fc, robe=True, weapon="scythe")),
    "rune_blade":              ("warrior", dict(primary=0x1e3a8a, secondary=0x0f172a, accent=0x38bdf8, glow=0x38bdf8, weapon="dual_blades")),
    "glyph_weaver":            ("warrior", dict(primary=0x4c1d95, secondary=0x1e1b4b, accent=0xfbbf24, glow=0x38bdf8, robe=True, halo=True, weapon="staff")),
    "fate_scribe":             ("warrior", dict(primary=0x334155, secondary=0x1e293b, accent=0xfbbf24, glow=0x22d3ee, robe=True, weapon="staff")),
    "time_weaver":             ("warrior", dict(primary=0x0e7490, secondary=0x1e293b, accent=0xf59e0b, glow=0x22d3ee, robe=True, halo=True, weapon="staff")),
    "cronos_cultist":          ("warrior", dict(primary=0x134e4a, secondary=0x0f172a, accent=0xd97706, glow=0x2dd4bf, robe=True, weapon="staff")),
    "void_cultist":            ("warrior", dict(primary=0x2e1065, secondary=0x090d1a, accent=0xa855f7, glow=0xc084fc, robe=True, weapon="staff")),
    "abyssal_siren":           ("warrior", dict(primary=0x0f766e, secondary=0x1e3a8a, accent=0x38bdf8, glow=0x22d3ee, robe=True, wings=True, weapon="staff")),
    "astral_stalker":          ("warrior", dict(primary=0x1e1b4b, secondary=0x0f172a, accent=0x38bdf8, glow=0x818cf8, weapon="dual_blades")),

    # Golems / Automatons / Constructs
    "basalt_golem":            ("golem", dict(primary=0x292524, secondary=0x1c1917, accent=0xf97316, glow=0xf97316, scale=1.15)),
    "obsidian_colossus":       ("golem", dict(primary=0x0f172a, secondary=0x1e1b4b, accent=0xa855f7, glow=0xc084fc, scale=1.25)),
    "megalith_guardian":       ("golem", dict(primary=0x475569, secondary=0x334155, accent=0x38bdf8, glow=0x38bdf8, scale=1.20)),
    "rune_construct":          ("golem", dict(primary=0x334155, secondary=0x1e3a8a, accent=0x38bdf8, glow=0x60a5fa, scale=1.10)),
    "steam_golem":             ("golem", dict(primary=0x92400e, secondary=0x451a03, accent=0xf59e0b, glow=0xfb923c, scale=1.15, gears=True)),
    "gear_automaton":          ("golem", dict(primary=0xb45309, secondary=0x334155, accent=0xfbbf24, glow=0x38bdf8, scale=1.05, gears=True)),
    "clockwork_guardian":      ("golem", dict(primary=0xd97706, secondary=0x1e293b, accent=0xfef08a, glow=0x22d3ee, scale=1.15, gears=True)),
    "iron_gargoyle":           ("golem", dict(primary=0x475569, secondary=0x1e293b, accent=0x94a3b8, glow=0xef4444, scale=1.05, wings=True)),

    # Drakes / Dragons / Chimeras
    "volcanic_drake":          ("drake", dict(primary=0x7f1d1d, secondary=0x292524, accent=0xf97316, glow=0xf97316, scale=1.15)),
    "chronos_drake":           ("drake", dict(primary=0x0e7490, secondary=0x1e293b, accent=0xfbbf24, glow=0x22d3ee, scale=1.18)),
    "magma_lizard":            ("quadruped", dict(primary=0x9a3412, secondary=0x292524, accent=0xf97316, glow=0xfacc15, scale=0.95, horns=True)),
    "quimera_leao":            ("quadruped", dict(primary=0xb45309, secondary=0x78350f, accent=0xf59e0b, glow=0x22c55e, scale=1.05, mane=True)),
    "quimera_cabra":           ("quadruped", dict(primary=0x475569, secondary=0x1e293b, accent=0xe2e8f0, glow=0xa855f7, scale=1.0, horns=True)),
    "quimera_serpente":        ("serpent", dict(primary=0x15803d, secondary=0x14532d, accent=0x4ade80, glow=0x84cc16, scale=1.0)),

    # Crawlers / Worms / Tentacles
    "void_crawler":            ("arachnid", dict(primary=0x2e1065, secondary=0x090d1a, accent=0xa855f7, glow=0xc084fc, scale=1.0)),
    "cosmic_parasite":         ("arachnid", dict(primary=0x4c1d95, secondary=0x1e1b4b, accent=0xec4899, glow=0x38bdf8, scale=0.95)),
    "lava_worm":               ("serpent", dict(primary=0x7c2d12, secondary=0x292524, accent=0xf97316, glow=0xfacc15, scale=1.10)),
    "abyssal_tentacle":        ("serpent", dict(primary=0x1e1b4b, secondary=0x3b0764, accent=0x22d3ee, glow=0x38bdf8, scale=1.05)),

    # Floating Eldritch / Elementals / Blobs
    "ember_elemental":         ("eldritch", dict(primary=0xf97316, secondary=0x9a3412, accent=0xfef08a, glow=0xf97316, scale=1.05)),
    "ash_specter":             ("eldritch", dict(primary=0x475569, secondary=0x1e293b, accent=0x94a3b8, glow=0xf97316, scale=1.0)),
    "living_nightmare":        ("eldritch", dict(primary=0x1e1b4b, secondary=0x090d1a, accent=0xec4899, glow=0xa855f7, scale=1.10)),
    "madness_eye":             ("eldritch", dict(primary=0x4c1d95, secondary=0x1e1b4b, accent=0xfbbf24, glow=0xec4899, scale=1.05, eye_giant=True)),
    "void_blob":               ("eldritch", dict(primary=0x2e1065, secondary=0x4c1d95, accent=0xa855f7, glow=0xc084fc, scale=1.0, blob=True)),
    "miasma_aberration":       ("eldritch", dict(primary=0x14532d, secondary=0x365314, accent=0x84cc16, glow=0x4ade80, scale=1.08, blob=True)),

    # Glitch Cyber Enemies
    "glitch_binary_assassin":  ("glitch", dict(cyan=0x06b6d4, magenta=0xec4899, scale=1.0)),
    "glitch_corrupt_drone":    ("glitch", dict(cyan=0x22d3ee, magenta=0xf43f5e, scale=0.9)),
    "glitch_dead_pixel":       ("glitch", dict(cyan=0x06b6d4, magenta=0xa855f7, scale=0.85)),
    "glitch_error_weaver":     ("glitch", dict(cyan=0x38bdf8, magenta=0xec4899, scale=1.05)),
    "glitch_firewall_sentinel":("glitch", dict(cyan=0xf97316, magenta=0xef4444, scale=1.12)),
    "glitch_pixel_wraith":     ("glitch", dict(cyan=0x22d3ee, magenta=0xc084fc, scale=1.0)),
    "glitch_reboot_terminal":  ("glitch", dict(cyan=0x4ade80, magenta=0x06b6d4, scale=1.05)),
    "glitch_static_golem":     ("golem", dict(primary=0x090d1a, secondary=0x1e293b, accent=0x06b6d4, glow=0xec4899, scale=1.18)),

    # Crystals / Orbs / Mimic / Dummies
    "cristal_luz":             ("crystal", dict(col=0xfef08a, core_col=0xffffff)),
    "cristal_trevas":          ("crystal", dict(col=0x6d28d9, core_col=0xc084fc)),
    "orbe_era_abismo":         ("orb", dict(col=0x0284c7, ring_col=0x38bdf8)),
    "orbe_era_caos":           ("orb", dict(col=0xdc2626, ring_col=0xf97316)),
    "orbe_era_sangue":         ("orb", dict(col=0x991b1b, ring_col=0xef4444)),
    "orbe_era_vazio":          ("orb", dict(col=0x6d28d9, ring_col=0xc084fc)),
    "mimic":                   ("mimic", dict()),
    "training_dummy":          ("dummy", dict(variant="basic")),
    "training_dummy_armored":  ("dummy", dict(variant="armored")),
    "training_dummy_mystic":   ("dummy", dict(variant="mystic")),

    # BOSSES (Grand Stylized Miniatures)
    "valgar_butcher_boss":     ("warrior", dict(primary=0x7f1d1d, secondary=0x1c1917, accent=0xd97706, glow=0xef4444, scale=1.35, horns=True, stout=True, weapon="greataxe")),
    "astaroth_boss":           ("warrior", dict(primary=0x450a0a, secondary=0x18181b, accent=0xf59e0b, glow=0xf97316, scale=1.40, horns=True, wings=True, crown=True, weapon="greatsword")),
    "eclipse_knight_boss":     ("warrior", dict(primary=0x0f172a, secondary=0x1e293b, accent=0xf59e0b, glow=0xfbbf24, scale=1.38, halo=True, crown=True, weapon="greatsword")),
    "forge_titan_boss":        ("golem",   dict(primary=0x451a03, secondary=0x1c1917, accent=0xf97316, glow=0xfef08a, scale=1.42, gears=True)),
    "rune_master_boss":        ("warrior", dict(primary=0x312e81, secondary=0x1e1b4b, accent=0x38bdf8, glow=0x38bdf8, scale=1.35, robe=True, crown=True, halo=True, weapon="staff")),
    "spectral_harbinger_boss": ("warrior", dict(primary=0x064e3b, secondary=0x09090b, accent=0x34d399, glow=0x10b981, scale=1.38, robe=True, wings=True, weapon="scythe")),
    "time_phantom_boss":       ("warrior", dict(primary=0x0e7490, secondary=0x0f172a, accent=0xfbbf24, glow=0x22d3ee, scale=1.38, robe=True, halo=True, crown=True, weapon="scythe")),
    "venom_chimera_boss":      ("drake",   dict(primary=0x14532d, secondary=0x3b0764, accent=0x84cc16, glow=0x4ade80, scale=1.40)),
    "void_leviathan_boss":     ("serpent", dict(primary=0x1e1b4b, secondary=0x090d1a, accent=0x38bdf8, glow=0xa855f7, scale=1.42, rings_n=7)),
    "cosmic_time_worm_boss":   ("serpent", dict(primary=0x0f766e, secondary=0x1e1b4b, accent=0xfbbf24, glow=0x22d3ee, scale=1.45, rings_n=8, chrono=True)),
    "devourer_boss":           ("eldritch",dict(primary=0x2e1065, secondary=0x090d1a, accent=0xec4899, glow=0xc084fc, scale=1.42, eye_giant=True)),
    "cataclysm_avatar":        ("warrior", dict(primary=0x7c2d12, secondary=0x18181b, accent=0xf97316, glow=0xfef08a, scale=1.42, horns=True, wings=True, halo=True, weapon="hammer")),
    "glitch_kage_boss":        ("glitch",  dict(cyan=0x06b6d4, magenta=0xec4899, scale=1.35, boss=True)),
    "glitch_architect_boss":   ("glitch",  dict(cyan=0x38bdf8, magenta=0xf43f5e, scale=1.42, boss=True)),
    "malakor_final_boss":      ("warrior", dict(primary=0x18181b, secondary=0x4c1d95, accent=0xfbbf24, glow=0xec4899, scale=1.48, horns=True, wings=True, halo=True, crown=True, weapon="greatsword")),
}

BUILDERS = {
    "warrior":   build_warrior,
    "goblin":    build_goblinoid,
    "golem":     build_golem,
    "quadruped": build_quadruped,
    "drake":     build_drake,
    "arachnid":  build_arachnid,
    "serpent":   build_serpent,
    "eldritch":  build_eldritch,
    "glitch":    build_glitch,
    "crystal":   build_crystal_unit,
    "orb":       build_orb_unit,
    "mimic":     build_mimic,
    "dummy":     build_dummy,
}


def main():
    print(f"=== Generating Lote 3: {len(MONSTER_SPECS)} Monster & Boss Miniatures ===")
    for key, (kind, kwargs) in MONSTER_SPECS.items():
        BUILDERS[kind](**kwargs)
        export_glb(os.path.join(OUT_DIR, f"{key}.glb"))
    print("=== Lote 3 Complete! ===")


if __name__ == "__main__":
    main()

