"""
Stylized Evil Tabletop-Miniature Creature, Construct & Eldritch Sculptor (Blender 5.3).
Rebuilds the remaining 40 non-boss monsters (keeping basalt_golem & all bosses untouched)
in the exact smooth, beveled, polished tabletop-miniature aesthetic of the Hero Classes
— fierce, menacing, evil faces & silhouettes (NOT cute!):
  - 12 Beasts: spider, void_crawler, spectral_wolf, thunder_wolf, hell_hound, temporal_hound,
               war_bear, magma_lizard, lava_worm, volcanic_drake, chronos_drake, iron_gargoyle
  - 12 Golems, Constructs & Props: steam_golem, rune_construct, megalith_guardian, obsidian_colossus,
               clockwork_guardian, gear_automaton, glitch_static_golem, mimic, rune_blade,
               training_dummy, training_dummy_armored, training_dummy_mystic
  - 16 Eldritch, Glitch, Crystals & Era Orbs: ember_elemental, ash_specter (already humanoid),
               abyssal_tentacle, miasma_aberration, madness_eye, void_blob, cosmic_parasite,
               cristal_luz, cristal_trevas, orbe_era_abismo, orbe_era_sangue, orbe_era_vazio, orbe_era_caos,
               glitch_firewall_sentinel, glitch_corrupt_drone, glitch_dead_pixel, glitch_reboot_terminal
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler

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
    MODELS_DIR,
    PREVIEW_DIR,
)

PREVIEW_PNG = os.path.join(PREVIEW_DIR, "preview_evil_creatures.png")


def finalize_creature(key, target_h=0.95):
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    mob = bpy.context.view_layer.objects.active
    mob.name = key

    bb = [mob.matrix_world @ Vector(c) for c in mob.bound_box]
    min_z, max_z = min(v.z for v in bb), max(v.z for v in bb)
    h = max(max_z - min_z, 1e-4)
    s = target_h / h
    mob.scale = (s, s, s)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bb = [mob.matrix_world @ Vector(c) for c in mob.bound_box]
    cx = (min(v.x for v in bb) + max(v.x for v in bb)) * 0.5
    cy = (min(v.y for v in bb) + max(v.y for v in bb)) * 0.5
    min_z = min(v.z for v in bb)
    mob.location = (-cx, -cy, -min_z)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)

    out_path = os.path.join(MODELS_DIR, f"{key}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
    )
    print(f"[EVIL-CREATURE] {key}.glb -> {os.path.getsize(out_path):,} B ({len(mob.data.polygons)} tris)")


def add_angry_predator_eyes(x_off, y_pos, z_pos, size, m_glow, m_brow):
    for sx in (-1, 1):
        add_box(f"peye_{sx}", (size * 1.4, size * 0.6, size * 0.52),
                (sx * x_off, y_pos, z_pos), rot=(0, sx * -0.35, sx * 0.22), bevel=0.004, segments=1, mat=m_glow, smooth=False)
        add_box(f"pbrow_{sx}", (size * 1.7, size * 0.8, size * 0.45),
                (sx * x_off, y_pos - 0.01, z_pos + size * 0.55), rot=(0.12, sx * -0.40, sx * 0.18), bevel=0.008, mat=m_brow)


# =============================================================================
# 1. BEASTS (12) — SMOOTH STYLIZED FIERCE PREDATOR MINIATURES
# =============================================================================
def build_wolf(key, c_body, c_mane, c_trim, c_glow, horns=False, halo=False, bolts=False, target_h=0.88):
    clear_scene()
    m_body = make_mat("body", c_body, roughness=0.56, metallic=0.14)
    m_mane = make_mat("mane", c_mane, roughness=0.48, metallic=0.22)
    m_trim = make_mat("trim", c_trim, roughness=0.28, metallic=0.80)
    m_dark = make_mat("dark", 0x141418, roughness=0.72)
    m_fang = make_mat("fang", 0xF5EFE0, roughness=0.32)
    m_glow = make_mat("glow", c_glow, roughness=0.10, emission_hex=c_glow, emission_strength=2.8)

    # Compact muscular predator torso
    add_loft("torso", [
        ring_ellipse((0,  0.30, 0.40), 0.13, 0.14, n=14, rot=(math.pi * 0.5, 0, 0)),
        ring_ellipse((0,  0.08, 0.44), 0.18, 0.19, n=14, rot=(math.pi * 0.5, 0, 0)),
        ring_ellipse((0, -0.15, 0.48), 0.23, 0.23, n=14, rot=(math.pi * 0.5, 0, 0)),
        ring_ellipse((0, -0.32, 0.50), 0.17, 0.17, n=14, rot=(math.pi * 0.5, 0, 0)),
    ], mat=m_body)
    # Thick shoulder mane ruff
    add_sphere("mane_ruff", r=0.23, loc=(0, -0.22, 0.52), scale=(1.05, 0.95, 1.05), mat=m_mane)
    for k, (my, mz) in enumerate([(-0.14, 0.68), (0.02, 0.64), (0.16, 0.58)]):
        add_crystal(f"msp_{k}", (0, my, mz), scale=(0.045, 0.04, 0.10), rot=(-0.4, 0, 0), mat=m_glow if (bolts and k % 2 == 0) else m_mane)
    # Fierce snarling wolf head, brow & fanged snout
    add_sphere("head", r=0.165, loc=(0, -0.44, 0.60), scale=(0.98, 1.05, 0.92), mat=m_body)
    add_box("snout", (0.13, 0.20, 0.105), (0, -0.59, 0.56), bevel=0.022, mat=m_body)
    add_box("jaw_l", (0.11, 0.16, 0.055), (0, -0.57, 0.48), rot=(0.18, 0, 0), bevel=0.014, mat=m_dark)
    for sx in (-1, 1):
        add_crystal(f"wf_{sx}", (sx * 0.045, -0.64, 0.51), scale=(0.015, 0.014, 0.036), mat=m_fang)
        add_crystal(f"ear_{sx}", (sx * 0.10, -0.39, 0.76), scale=(0.038, 0.032, 0.10), rot=(-0.2, sx * 0.25, 0), mat=m_mane)
        if horns:
            add_tube(f"wh_{sx}", [(sx * 0.08, -0.40, 0.72), (sx * 0.18, -0.28, 0.84), (sx * 0.14, -0.16, 0.92)], [0.030, 0.020, 0.005], mat=m_trim, n=8)
    add_angry_predator_eyes(0.075, -0.610, 0.640, 0.042, m_glow, m_dark)
    if halo:
        add_ring("chalo", (0, -0.26, 0.56), 0.26, 0.018, segs=18, mat=m_trim)
    # 4 sturdy clawed legs
    for tag, x, y0, y1 in [("FL", 0.16, -0.22, -0.26), ("FR", -0.16, -0.22, -0.18), ("BL", 0.16, 0.24, 0.28), ("BR", -0.16, 0.24, 0.20)]:
        add_tube(f"leg_{tag}", [(x, y0, 0.40), (x * 1.04, (y0 + y1) * 0.5, 0.20), (x, y1, 0.05)], [0.075, 0.056, 0.052], mat=m_body, n=10)
        add_sphere(f"paw_{tag}", r=0.062, loc=(x, y1 - 0.03, 0.042), scale=(0.95, 1.35, 0.68), mat=m_dark)
    add_tube("tail", [(0, 0.30, 0.44), (0, 0.46, 0.54), (0, 0.52, 0.70)], [0.072, 0.056, 0.014], mat=m_glow if bolts else m_mane, n=10)
    finalize_creature(key, target_h=target_h)


def build_spider(key, c_shell, c_leg, c_glow, is_void=False):
    clear_scene()
    m_sh   = make_mat("sh",   c_shell, roughness=0.38, metallic=0.30)
    m_leg  = make_mat("leg",  c_leg,   roughness=0.48, metallic=0.22)
    m_dark = make_mat("dark", 0x100E16, roughness=0.62)
    m_glow = make_mat("glow", c_glow,  roughness=0.10, emission_hex=c_glow, emission_strength=3.0)

    add_sphere("abdom", r=0.28, loc=(0, 0.22, 0.40), scale=(1.02, 1.24, 0.92), mat=m_sh)
    add_sphere("ceph",  r=0.19, loc=(0, -0.18, 0.30), scale=(1.05, 1.05, 0.85), mat=m_leg)
    # Menacing spider eye cluster + sharp venomous mandibles!
    for i, (ex, ey, ez, r) in enumerate([(-0.07, -0.35, 0.34, 0.036), (0.07, -0.35, 0.34, 0.036), (-0.12, -0.31, 0.36, 0.022), (0.12, -0.31, 0.36, 0.022)]):
        add_sphere(f"seye_{i}", r=r, loc=(ex, ey, ez), mat=m_glow)
    for sx in (-1, 1):
        add_tube(f"fang_{sx}", [(sx * 0.08, -0.34, 0.24), (sx * 0.06, -0.46, 0.16), (sx * 0.03, -0.44, 0.09)], [0.036, 0.022, 0.006], mat=m_dark, n=8)
    for k, (ay, az, sc) in enumerate([(0.10, 0.64, 0.08), (0.28, 0.65, 0.11), (0.42, 0.56, 0.07)]):
        add_crystal(f"asp_{k}", (0, ay, az), scale=(0.048, 0.048, sc), rot=(-0.25, 0, 0), mat=m_glow if (is_void or k == 1) else m_dark)
    # 8 compact smooth articulated spider legs (clean 1x1 footprint!)
    for sx in (-1, 1):
        for i, (y0, y1, y2, z_kn) in enumerate([(-0.18, -0.34, -0.44, 0.50), (-0.10, -0.12, -0.16, 0.54), (0.00, 0.10, 0.16, 0.54), (0.10, 0.32, 0.42, 0.48)]):
            add_tube(f"sleg_{sx}_{i}", [(sx * 0.16, y0, 0.28), (sx * 0.40, y1, z_kn), (sx * 0.50, y2, 0.02)], [0.042, 0.032, 0.014], mat=m_leg, n=8)
            add_sphere(f"skn_{sx}_{i}", r=0.038, loc=(sx * 0.40, y1, z_kn), mat=m_sh)
    finalize_creature(key, target_h=0.80)


def build_war_bear():
    clear_scene()
    m_fur  = make_mat("fur",  0x4E342E, roughness=0.72)
    m_arm  = make_mat("arm",  0x475569, roughness=0.34, metallic=0.78)
    m_trim = make_mat("trim", 0xD97706, roughness=0.28, metallic=0.86)
    m_dark = make_mat("dark", 0x161212, roughness=0.75)
    m_fang = make_mat("fang", 0xF5EFE0, roughness=0.35)
    m_glow = make_mat("glow", 0xFF5252, roughness=0.10, emission_hex=0xFF1744, emission_strength=2.8)

    add_sphere("body", r=0.34, loc=(0, 0.02, 0.46), scale=(0.98, 1.24, 0.96), mat=m_fur)
    add_box("saddle_arm", (0.58, 0.44, 0.20), (0, -0.04, 0.66), bevel=0.035, mat=m_arm)
    for sx in (-1, 1):
        add_crystal(f"bsp_{sx}", (sx * 0.28, -0.06, 0.80), scale=(0.04, 0.04, 0.10), rot=(0, sx * 0.35, 0), mat=m_trim)
    add_sphere("head", r=0.21, loc=(0, -0.44, 0.56), scale=(1.04, 1.02, 0.94), mat=m_fur)
    add_box("helm", (0.28, 0.24, 0.12), (0, -0.45, 0.72), bevel=0.025, mat=m_arm)
    add_box("snout", (0.16, 0.18, 0.12), (0, -0.60, 0.51), bevel=0.025, mat=m_fur)
    add_box("maw", (0.12, 0.12, 0.06), (0, -0.59, 0.44), bevel=0.01, mat=m_dark)
    for sx in (-1, 1):
        add_crystal(f"bf_{sx}", (sx * 0.05, -0.66, 0.47), scale=(0.016, 0.016, 0.036), mat=m_fang)
    add_angry_predator_eyes(0.095, -0.648, 0.605, 0.048, m_glow, m_dark)
    for tag, x, y in [("FL", 0.24, -0.24), ("FR", -0.24, -0.24), ("BL", 0.24, 0.26), ("BR", -0.24, 0.26)]:
        add_tube(f"bl_{tag}", [(x, y, 0.40), (x, y - 0.02, 0.06)], [0.115, 0.095], mat=m_fur, n=12)
        add_sphere(f"bp_{tag}", r=0.10, loc=(x, y - 0.05, 0.055), scale=(1.0, 1.25, 0.65), mat=m_dark)
    finalize_creature("war_bear", target_h=0.98)


def build_magma_lizard():
    clear_scene()
    m_sc   = make_mat("sc",   0x2A1A18, roughness=0.58, metallic=0.22)
    m_mag  = make_mat("mag",  0xFF5722, roughness=0.14, emission_hex=0xFF3D00, emission_strength=2.4)
    m_glow = make_mat("glow", 0xFFEA00, roughness=0.08, emission_hex=0xFFD600, emission_strength=3.2)
    m_dark = make_mat("dark", 0x140C0C, roughness=0.72)

    add_sphere("body", r=0.26, loc=(0, 0.0, 0.28), scale=(1.05, 1.32, 0.78), mat=m_sc)
    add_sphere("head", r=0.17, loc=(0, -0.36, 0.34), scale=(1.05, 1.18, 0.76), mat=m_sc)
    add_angry_predator_eyes(0.085, -0.50, 0.39, 0.034, m_glow, m_dark)
    for k, (cy, cz) in enumerate([(-0.20, 0.48), (-0.02, 0.50), (0.16, 0.46), (0.32, 0.38)]):
        add_crystal(f"mc_{k}", (0, cy, cz), scale=(0.055, 0.048, 0.11), rot=(-0.25, 0, 0), mat=m_mag if k % 2 == 0 else m_glow)
    for tag, x, y in [("FL", 0.26, -0.18), ("FR", -0.26, -0.18), ("BL", 0.26, 0.18), ("BR", -0.26, 0.18)]:
        add_tube(f"ml_{tag}", [(x * 0.7, y, 0.24), (x * 1.15, y - 0.04, 0.16), (x * 1.05, y - 0.06, 0.04)], [0.072, 0.058, 0.052], mat=m_sc, n=10)
    # Compact curled magma tail (fits cleanly inside 1x1!)
    add_tube("mtail", [(0, 0.30, 0.24), (0.14, 0.44, 0.20), (0.26, 0.36, 0.16)], [0.11, 0.075, 0.025], mat=m_mag, n=10)
    finalize_creature("magma_lizard", target_h=0.72)


def build_lava_worm():
    clear_scene()
    m_rock = make_mat("rock", 0x261B19, roughness=0.62, metallic=0.25)
    m_mag  = make_mat("mag",  0xFF5722, roughness=0.16, emission_hex=0xFF3D00, emission_strength=2.6)
    m_fang = make_mat("fang", 0xFFF3E0, roughness=0.30)
    m_glow = make_mat("glow", 0xFFEA00, roughness=0.08, emission_hex=0xFFD600, emission_strength=3.4)

    add_ring("crater", (0, 0, 0.04), 0.36, 0.07, segs=16, rot=(0, 0, 0), mat=m_rock)
    pts = [(0, 0.08, 0.04), (0, 0.14, 0.28), (0, 0.02, 0.56), (0, -0.14, 0.80), (0, -0.28, 0.86)]
    rads = [0.24, 0.22, 0.20, 0.19, 0.17]
    add_tube("wbody", pts, rads, mat=m_rock, n=14)
    for pz in (0.24, 0.46, 0.68):
        add_ring(f"wring_{pz}", (0, 0.08 - pz * 0.25, pz), 0.225, 0.032, segs=16, rot=(0.25, 0, 0), mat=m_mag)
    add_sphere("maw_in", r=0.15, loc=(0, -0.34, 0.86), mat=m_glow)
    for k in range(8):
        a = 2 * math.pi * k / 8
        add_crystal(f"wf_{k}", (math.cos(a) * 0.16, -0.36, 0.86 + math.sin(a) * 0.16), scale=(0.024, 0.024, 0.075), rot=(math.pi * 0.5, 0, 0), mat=m_fang)
    finalize_creature("lava_worm", target_h=1.02)


def build_drake(key, c_body, c_belly, c_wing, c_glow, halo=False):
    clear_scene()
    m_body = make_mat("body",  c_body,  roughness=0.45, metallic=0.25)
    m_bel  = make_mat("belly", c_belly, roughness=0.52, metallic=0.18)
    m_wing = make_mat("wing",  c_wing,  roughness=0.42, metallic=0.20)
    m_dark = make_mat("dark",  0x121016, roughness=0.72)
    m_glow = make_mat("glow",  c_glow,  roughness=0.10, emission_hex=c_glow, emission_strength=2.8)

    add_sphere("torso", r=0.25, loc=(0, 0.02, 0.48), scale=(0.95, 1.15, 1.08), mat=m_body)
    add_sphere("belly", r=0.20, loc=(0, -0.10, 0.44), scale=(0.86, 0.90, 0.96), mat=m_bel)
    add_tube("neck", [(0, -0.10, 0.66), (0, -0.20, 0.86), (0, -0.30, 0.96)], [0.13, 0.11, 0.10], mat=m_body, n=12)
    add_sphere("head", r=0.15, loc=(0, -0.34, 0.98), scale=(0.98, 1.25, 0.88), mat=m_body)
    add_angry_predator_eyes(0.078, -0.522, 1.015, 0.044, m_glow, m_dark)
    for sx in (-1, 1):
        add_tube(f"dh_{sx}", [(sx * 0.08, -0.32, 1.06), (sx * 0.18, -0.18, 1.18), (sx * 0.16, -0.04, 1.26)], [0.032, 0.022, 0.006], mat=m_glow, n=8)
        # Compact stylized bat wings
        p0, p1, p2, p3 = Vector((sx * 0.16, 0.10, 0.62)), Vector((sx * 0.42, 0.24, 0.92)), Vector((sx * 0.64, 0.30, 0.98)), Vector((sx * 0.48, 0.28, 0.46))
        add_tube(f"dw_{sx}", [p0, p1, p2], [0.036, 0.028, 0.012], mat=m_body, n=8)
        bm = bmesh.new()
        vs = [bm.verts.new(p0), bm.verts.new(p1), bm.verts.new(p2), bm.verts.new(p3)]
        bm.faces.new((vs[0], vs[1], vs[3]))
        bm.faces.new((vs[1], vs[2], vs[3]))
        link_bm(f"dweb_{sx}", bm, m_wing, smooth=False)
        add_tube(f"dleg_{sx}", [(sx * 0.18, 0.02, 0.38), (sx * 0.22, -0.06, 0.05)], [0.088, 0.072], mat=m_body, n=10)
        add_sphere(f"dpaw_{sx}", r=0.075, loc=(sx * 0.22, -0.10, 0.05), scale=(1.0, 1.35, 0.65), mat=m_dark)
    add_tube("dtail", [(0, 0.22, 0.34), (0.14, 0.40, 0.22), (0.24, 0.34, 0.14)], [0.10, 0.068, 0.020], mat=m_body, n=10)
    if halo:
        add_ring("dhalo", (0, 0.18, 0.92), 0.30, 0.018, segs=18, mat=m_glow)
    finalize_creature(key, target_h=1.12)


def build_iron_gargoyle():
    clear_scene()
    m_ir   = make_mat("iron", 0x475569, roughness=0.38, metallic=0.80)
    m_dk   = make_mat("dk",   0x1E293B, roughness=0.48, metallic=0.72)
    m_glow = make_mat("glow", 0xFF7043, roughness=0.10, emission_hex=0xFF5722, emission_strength=3.0)

    add_box("ped", (0.56, 0.52, 0.14), (0, 0, 0.07), bevel=0.024, mat=m_dk)
    add_sphere("torso", r=0.25, loc=(0, -0.02, 0.48), scale=(1.08, 0.92, 1.05), mat=m_ir)
    add_sphere("head",  r=0.16, loc=(0, -0.14, 0.78), scale=(0.98, 1.05, 0.96), mat=m_ir)
    add_angry_predator_eyes(0.068, -0.28, 0.80, 0.034, m_glow, m_dk)
    for sx in (-1, 1):
        add_tube(f"gh_{sx}", [(sx * 0.09, -0.12, 0.86), (sx * 0.20, -0.06, 0.98), (sx * 0.18, 0.04, 1.06)], [0.032, 0.022, 0.006], mat=m_dk, n=8)
        add_tube(f"garm_{sx}", [(sx * 0.24, -0.02, 0.56), (sx * 0.32, -0.16, 0.36), (sx * 0.26, -0.22, 0.18)], [0.078, 0.068, 0.060], mat=m_ir, n=10)
        p0, p1, p2, p3 = Vector((sx * 0.14, 0.14, 0.58)), Vector((sx * 0.42, 0.26, 0.88)), Vector((sx * 0.62, 0.32, 0.92)), Vector((sx * 0.44, 0.28, 0.38))
        add_tube(f"gw_{sx}", [p0, p1, p2], [0.036, 0.026, 0.012], mat=m_dk, n=8)
        bm = bmesh.new()
        vs = [bm.verts.new(p0), bm.verts.new(p1), bm.verts.new(p2), bm.verts.new(p3)]
        bm.faces.new((vs[0], vs[1], vs[3]))
        bm.faces.new((vs[1], vs[2], vs[3]))
        link_bm(f"gweb_{sx}", bm, m_ir, smooth=False)
    finalize_creature("iron_gargoyle", target_h=1.08)


# =============================================================================
# 2. GOLEMS, CONSTRUCTS & PROPS (12) — SMOOTH BEVELED TABLETOP MINIATURES
# =============================================================================
def build_colossus(key, c_main, c_dark, c_trim, c_glow, style="steam"):
    clear_scene()
    m_main = make_mat("main", c_main, roughness=0.42, metallic=0.58)
    m_dark = make_mat("dark", c_dark, roughness=0.55, metallic=0.40)
    m_trim = make_mat("trim", c_trim, roughness=0.28, metallic=0.84)
    m_glow = make_mat("glow", c_glow, roughness=0.10, emission_hex=c_glow, emission_strength=2.8)

    for sx in (-1, 1):
        lx = sx * 0.20
        add_box(f"foot_{sx}", (0.20, 0.26, 0.12), (lx, -0.02, 0.06), bevel=0.024, mat=m_dark)
        add_tube(f"leg_{sx}", [(lx, 0, 0.10), (lx * 0.95, 0, 0.42)], [0.11, 0.125], mat=m_main, n=12)
        add_box(f"kn_{sx}", (0.13, 0.08, 0.12), (lx, -0.11, 0.28), bevel=0.016, mat=m_trim)
    add_box("waist", (0.34, 0.26, 0.14), (0, 0, 0.46), bevel=0.024, mat=m_dark)
    add_box("chest", (0.64, 0.44, 0.42), (0, -0.02, 0.72), bevel=0.055, segments=2, mat=m_main)
    add_crystal("core", (0, -0.25, 0.72), scale=(0.09, 0.05, 0.11), mat=m_glow)
    # Recessed angry glowing visor head
    add_box("head", (0.28, 0.26, 0.22), (0, -0.06, 0.98), bevel=0.036, segments=2, mat=m_trim)
    add_box("vslot", (0.22, 0.06, 0.07), (0, -0.19, 0.98), bevel=0.008, mat=m_dark)
    for sx in (-1, 1):
        add_box(f"ceye_{sx}", (0.075, 0.04, 0.032), (sx * 0.058, -0.22, 0.985), rot=(0, sx * -0.25, 0), bevel=0.004, mat=m_glow, smooth=False)
        add_sphere(f"sh_{sx}", r=0.18, loc=(sx * 0.38, 0, 0.84), scale=(1.1, 1.05, 0.9), mat=m_trim)
        add_tube(f"arm_{sx}", [(sx * 0.38, 0, 0.76), (sx * 0.46, -0.12, 0.52), (sx * 0.44, -0.22, 0.32)], [0.11, 0.12, 0.14], mat=m_main, n=12)
        add_box(f"fist_{sx}", (0.20, 0.20, 0.18), (sx * 0.44, -0.24, 0.28), bevel=0.028, mat=m_trim)

    if style == "steam":
        for sx in (-1, 1):
            add_tube(f"pipe_{sx}", [(sx * 0.20, 0.20, 0.86), (sx * 0.24, 0.26, 1.24)], [0.065, 0.078], mat=m_trim, n=10)
    elif style == "rune":
        add_ring("rhalo", (0, 0.22, 0.92), 0.34, 0.022, segs=18, mat=m_glow)
    elif style == "megalith":
        for sx in (-0.22, 0.0, 0.22):
            add_crystal(f"meg_{sx}", (sx, 0.16, 1.08), scale=(0.08, 0.07, 0.22), mat=m_glow if sx == 0 else m_main)
    elif style == "obsidian":
        for sx in (-1, 1):
            add_crystal(f"ob_{sx}", (sx * 0.36, 0.04, 1.06), scale=(0.06, 0.05, 0.18), rot=(0, sx * 0.3, 0), mat=m_glow)
    elif style in ("clockwork", "gear_auto"):
        add_ring("gear", (0, 0.26, 0.82), 0.32, 0.028, segs=18, mat=m_trim)
        add_ring("gear2", (0, 0.26, 0.82), 0.18, 0.022, segs=14, mat=m_glow)
    elif style == "glitch_static":
        add_ring("gh", (0, 0.20, 0.94), 0.34, 0.022, segs=12, mat=m_glow)
        for i, (px, py, pz) in enumerate([(-0.46, 0.14, 1.06), (0.48, 0.12, 1.00)]):
            add_box(f"gp_{i}", (0.10, 0.10, 0.10), (px, py, pz), rot=(0.4, 0.5, 0.3), bevel=0.01, mat=m_glow)
    finalize_creature(key, target_h=1.12)


def build_mimic():
    clear_scene()
    m_oak  = make_mat("oak",  0x6D4C41, roughness=0.68)
    m_gold = make_mat("gold", 0xF59E0B, roughness=0.26, metallic=0.88)
    m_fl   = make_mat("fl",   0x9D174D, roughness=0.42)
    m_tth  = make_mat("tth",  0xFFF8E1, roughness=0.35)
    m_eye  = make_mat("eye",  0xFFEA00, roughness=0.08, emission_hex=0xFFD600, emission_strength=3.2)

    add_box("bot", (0.68, 0.50, 0.32), (0, 0, 0.16), bevel=0.030, mat=m_oak)
    add_box("lid", (0.68, 0.50, 0.22), (0, 0.12, 0.54), rot=(-0.68, 0, 0), bevel=0.030, mat=m_oak)
    for sx in (-0.26, 0.26):
        add_box(f"b1_{sx}", (0.07, 0.53, 0.34), (sx, 0, 0.16), bevel=0.01, mat=m_gold)
        add_box(f"b2_{sx}", (0.07, 0.53, 0.24), (sx, 0.12, 0.54), rot=(-0.68, 0, 0), bevel=0.01, mat=m_gold)
    for tx in (-0.22, -0.11, 0.0, 0.11, 0.22):
        add_crystal(f"tb_{tx}", (tx, -0.22, 0.35), scale=(0.028, 0.025, 0.075), mat=m_tth)
        add_crystal(f"tt_{tx}", (tx, -0.05, 0.59), scale=(0.028, 0.025, 0.075), rot=(math.pi, 0, 0), mat=m_tth)
    add_tube("tongue", [(0, 0.0, 0.30), (0, -0.26, 0.36), (0.08, -0.44, 0.22), (0.04, -0.50, 0.10)], [0.085, 0.068, 0.048, 0.016], mat=m_fl, n=10)
    for ex, ez in ((-0.14, 0.46), (0.0, 0.50), (0.14, 0.46)):
        add_sphere(f"me_{ex}", r=0.045, loc=(ex, -0.14, ez), mat=m_eye)
    finalize_creature("mimic", target_h=0.82)


def build_rune_blade():
    clear_scene()
    m_st   = make_mat("st",   0xCBD5E1, roughness=0.22, metallic=0.90)
    m_gold = make_mat("gold", 0xF59E0B, roughness=0.24, metallic=0.88)
    m_glow = make_mat("glow", 0x38BDF8, roughness=0.08, emission_hex=0x0EA5E9, emission_strength=3.4)
    add_ring("rbase", (0, 0, 0.04), 0.28, 0.018, segs=18, rot=(0, 0, 0), mat=m_glow)
    add_crystal("blade", (0, 0, 0.62), scale=(0.11, 0.036, 0.52), mat=m_st)
    add_box("guard", (0.44, 0.08, 0.08), (0, 0, 0.28), bevel=0.018, mat=m_gold)
    add_crystal("ggem", (0, -0.05, 0.28), scale=(0.05, 0.03, 0.06), mat=m_glow)
    add_tube("grip", [(0, 0, 0.10), (0, 0, 0.26)], [0.032, 0.036], mat=m_gold, n=10)
    add_ring("rhalo", (0, 0, 0.60), 0.34, 0.018, segs=18, rot=(0.4, 0.3, 0), mat=m_glow)
    finalize_creature("rune_blade", target_h=1.12)


def build_dummy(key, kind):
    clear_scene()
    m_wood = make_mat("wood", 0x8D6E63, roughness=0.72)
    m_str  = make_mat("str",  0xD4A373, roughness=0.78)
    m_arm  = make_mat("arm",  0x475569 if kind == "armored" else 0x5B21B6, roughness=0.35, metallic=0.75 if kind == "armored" else 0.25)
    m_glow = make_mat("glow", 0x38BDF8 if kind == "mystic" else 0xF59E0B, roughness=0.12, emission_hex=0x38BDF8 if kind == "mystic" else 0xF59E0B, emission_strength=2.2 if kind == "mystic" else 0.0)
    add_box("base", (0.44, 0.44, 0.08), (0, 0, 0.04), bevel=0.016, mat=m_wood)
    add_tube("post", [(0, 0, 0.06), (0, 0, 0.90)], [0.055, 0.050], mat=m_wood, n=10)
    add_tube("arms", [(-0.38, 0, 0.68), (0.38, 0, 0.68)], [0.042, 0.042], mat=m_wood, n=10)
    add_sphere("torso", r=0.20, loc=(0, 0, 0.60), scale=(1.0, 0.90, 1.35), mat=m_arm if kind != "basic" else m_str)
    add_sphere("head",  r=0.14, loc=(0, 0, 0.92), mat=m_arm if kind == "armored" else m_str)
    if kind == "mystic":
        add_ring("mhalo", (0, 0, 0.72), 0.32, 0.020, segs=18, rot=(0.35, 0.25, 0), mat=m_glow)
    finalize_creature(key, target_h=1.05)


# =============================================================================
# 3. ELDRITCH, GLITCH ENTITIES, CRYSTALS & ERA ORBS (16)
# =============================================================================
def build_ember_elemental():
    clear_scene()
    m_ch = make_mat("ch", 0x261A18, roughness=0.68)
    m_mg = make_mat("mg", 0xFF5722, roughness=0.18, emission_hex=0xFF3D00, emission_strength=2.4)
    m_gl = make_mat("gl", 0xFFEA00, roughness=0.08, emission_hex=0xFFD600, emission_strength=3.4)
    add_loft("vortex", [
        ring_ellipse((0, 0, 0.04), 0.14, 0.14, n=14),
        ring_ellipse((0, 0, 0.35), 0.24, 0.22, n=14),
        ring_ellipse((0, 0, 0.72), 0.32, 0.26, n=14),
        ring_ellipse((0, 0, 0.96), 0.16, 0.16, n=14),
    ], mat=m_mg)
    add_sphere("ehead", r=0.16, loc=(0, -0.02, 1.04), mat=m_ch)
    add_angry_predator_eyes(0.068, -0.16, 1.05, 0.032, m_gl, m_ch)
    for sx in (-1, 1):
        add_sphere(f"esh_{sx}", r=0.14, loc=(sx * 0.36, 0, 0.80), mat=m_ch)
        add_tube(f"earm_{sx}", [(sx * 0.34, 0, 0.74), (sx * 0.42, -0.14, 0.52)], [0.085, 0.105], mat=m_mg, n=10)
    add_ring("efire", (0, 0, 0.24), 0.30, 0.020, segs=18, rot=(0.15, -0.12, 0), mat=m_gl)
    finalize_creature("ember_elemental", target_h=1.08)


def build_abyssal_tentacle():
    clear_scene()
    m_ab = make_mat("ab", 0x311B92, roughness=0.42, metallic=0.20)
    m_gl = make_mat("gl", 0xE040FB, roughness=0.10, emission_hex=0xD500F9, emission_strength=3.0)
    add_ring("tport", (0, 0, 0.03), 0.36, 0.024, segs=18, rot=(0, 0, 0), mat=m_gl)
    add_tube("tent", [(0, 0, 0.04), (0.06, 0.06, 0.28), (-0.08, -0.06, 0.56), (0.10, -0.14, 0.84), (-0.06, -0.22, 1.12)], [0.20, 0.16, 0.12, 0.08, 0.02], mat=m_ab, n=12)
    for i, (px, py, pz) in enumerate([(0.04, -0.14, 0.28), (-0.06, -0.18, 0.54), (0.08, -0.22, 0.80)]):
        add_sphere(f"suck_{i}", r=0.048, loc=(px, py, pz), mat=m_gl)
    finalize_creature("abyssal_tentacle", target_h=1.10)


def build_miasma():
    clear_scene()
    m_sl = make_mat("sl", 0x1B5E20, roughness=0.38)
    m_pu = make_mat("pu", 0xAEEA00, roughness=0.10, emission_hex=0x76FF03, emission_strength=3.0)
    m_dk = make_mat("dk", 0x0E1E10, roughness=0.72)
    add_sphere("mb", r=0.34, loc=(0, 0, 0.34), scale=(1.1, 1.05, 1.02), mat=m_sl)
    add_sphere("mh", r=0.22, loc=(0, -0.04, 0.68), mat=m_sl)
    add_angry_predator_eyes(0.085, -0.24, 0.72, 0.036, m_pu, m_dk)
    for i, (px, py, pz, r) in enumerate([(-0.22, -0.22, 0.44, 0.075), (0.24, -0.18, 0.38, 0.085), (0.16, 0.16, 0.64, 0.09)]):
        add_sphere(f"pu_{i}", r=r, loc=(px, py, pz), mat=m_pu)
    add_tube("ma_L", [(0.30, 0, 0.52), (0.44, -0.16, 0.26)], [0.11, 0.14], mat=m_sl, n=10)
    add_tube("ma_R", [(-0.28, 0, 0.52), (-0.38, -0.16, 0.38)], [0.085, 0.06], mat=m_sl, n=10)
    finalize_creature("miasma_aberration", target_h=0.98)


def build_madness_eye():
    clear_scene()
    m_fl = make_mat("fl", 0x880E4F, roughness=0.42)
    m_sc = make_mat("sc", 0xFCE4EC, roughness=0.28)
    m_ir = make_mat("ir", 0xFF1744, roughness=0.08, emission_hex=0xF50057, emission_strength=3.2)
    m_dk = make_mat("dk", 0x0B0610, roughness=0.14)
    m_gd = make_mat("gd", 0xF59E0B, roughness=0.26, metallic=0.88)
    add_ring("mb", (0, 0, 0.04), 0.26, 0.016, segs=16, rot=(0, 0, 0), mat=m_ir)
    add_ring("mr", (0, 0, 0.64), 0.42, 0.020, segs=20, mat=m_gd)
    add_sphere("eb", r=0.30, loc=(0, 0, 0.64), mat=m_fl)
    add_sphere("sc", r=0.22, loc=(0, -0.14, 0.64), scale=(1.0, 0.65, 1.0), mat=m_sc)
    add_sphere("ir", r=0.12, loc=(0, -0.25, 0.64), scale=(1.0, 0.45, 1.0), mat=m_ir)
    add_box("pu", (0.042, 0.04, 0.16), (0, -0.295, 0.64), bevel=0.008, mat=m_dk)
    # Angry furrowed eyelid over the giant eye!
    add_box("lid_t", (0.34, 0.16, 0.09), (0, -0.24, 0.80), rot=(0.25, 0, 0), bevel=0.025, mat=m_fl)
    for k in range(6):
        a = 2 * math.pi * k / 6
        add_tube(f"st_{k}", [(math.cos(a) * 0.24, 0.04, 0.64 + math.sin(a) * 0.24), (math.cos(a) * 0.46, -0.06, 0.64 + math.sin(a) * 0.46)], [0.046, 0.024], mat=m_fl, n=8)
        add_sphere(f"se_{k}", r=0.042, loc=(math.cos(a) * 0.46, -0.08, 0.64 + math.sin(a) * 0.46), mat=m_ir)
    finalize_creature("madness_eye", target_h=1.05)


def build_void_blob():
    clear_scene()
    m_gl = make_mat("gl", 0x4C1D95, roughness=0.20, metallic=0.18)
    m_cr = make_mat("cr", 0xE040FB, roughness=0.08, emission_hex=0xD500F9, emission_strength=3.2)
    m_dk = make_mat("dk", 0x10081C, roughness=0.65)
    add_loft("blob", [
        ring_ellipse((0, 0, 0.00), 0.42, 0.40, n=18, wave_amp=0.10, wave_freq=5),
        ring_ellipse((0, 0, 0.26), 0.36, 0.34, n=18, wave_amp=0.06, wave_freq=5),
        ring_ellipse((0, 0, 0.56), 0.24, 0.22, n=18),
        ring_ellipse((0, 0, 0.72), 0.08, 0.08, n=18),
    ], mat=m_gl)
    add_angry_predator_eyes(0.11, -0.34, 0.42, 0.042, m_cr, m_dk)
    for k, (px, py, pz) in enumerate([(-0.24, 0.14, 0.54), (0.26, 0.10, 0.60), (0, 0.14, 0.78)]):
        add_crystal(f"bs_{k}", (px, py, pz), scale=(0.055, 0.055, 0.10), mat=m_cr)
    finalize_creature("void_blob", target_h=0.84)


def build_cosmic_parasite():
    clear_scene()
    m_dk = make_mat("dk", 0x0F172A, roughness=0.32, metallic=0.65)
    m_tl = make_mat("tl", 0x0284C7, roughness=0.26, metallic=0.55)
    m_gl = make_mat("gl", 0x38BDF8, roughness=0.08, emission_hex=0x00E5FF, emission_strength=3.2)
    m_mg = make_mat("mg", 0xE040FB, roughness=0.08, emission_hex=0xD500F9, emission_strength=3.0)
    add_ring("cr", (0, 0, 0.70), 0.36, 0.020, segs=18, rot=(0.25, 0, 0), mat=m_gl)
    add_sphere("cap", r=0.28, loc=(0, 0, 0.80), scale=(1.1, 1.1, 0.72), mat=m_dk)
    add_crystal("core", (0, -0.18, 0.76), scale=(0.09, 0.09, 0.12), mat=m_mg)
    for k in range(5):
        a = 2 * math.pi * k / 5
        bx, by = math.cos(a) * 0.16, math.sin(a) * 0.16
        add_tube(f"ct_{k}", [(bx, by, 0.68), (bx * 1.35, by * 1.35, 0.38), (bx * 1.1, by * 1.1, 0.06)], [0.042, 0.028, 0.008], mat=m_tl, n=8)
    finalize_creature("cosmic_parasite", target_h=1.02)


def build_crystal(key, c_base, c_body, c_glow):
    clear_scene()
    m_bs = make_mat("bs", c_base, roughness=0.55, metallic=0.30)
    m_bd = make_mat("bd", c_body, roughness=0.22, metallic=0.45)
    m_gl = make_mat("gl", c_glow, roughness=0.08, emission_hex=c_glow, emission_strength=3.4)
    add_loft("cbase", [ring_ellipse((0, 0, 0.0), 0.34, 0.34, n=12), ring_ellipse((0, 0, 0.14), 0.26, 0.26, n=12)], mat=m_bs)
    add_crystal("cmain", (0, 0, 0.62), scale=(0.20, 0.20, 0.46), mat=m_gl)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.4
        add_crystal(f"csh_{k}", (math.cos(a) * 0.22, math.sin(a) * 0.22, 0.32), scale=(0.08, 0.08, 0.24), rot=(math.sin(a) * 0.25, -math.cos(a) * 0.25, 0), mat=m_bd)
    add_ring("cring", (0, 0, 0.62), 0.36, 0.020, segs=18, rot=(0.45, 0.30, 0), mat=m_gl)
    finalize_creature(key, target_h=1.06)


def build_era_orb(key, c_ring, c_core, c_spark):
    clear_scene()
    m_dk = make_mat("dk", 0x18141E, roughness=0.35, metallic=0.75)
    m_rg = make_mat("rg", c_ring,   roughness=0.26, metallic=0.84)
    m_cr = make_mat("cr", c_core,   roughness=0.10, emission_hex=c_core, emission_strength=3.2)
    m_sp = make_mat("sp", c_spark,  roughness=0.08, emission_hex=c_spark, emission_strength=3.8)
    add_ring("ob", (0, 0, 0.04), 0.26, 0.016, segs=16, rot=(0, 0, 0), mat=m_cr)
    add_sphere("oc", r=0.22, loc=(0, 0, 0.62), mat=m_cr)
    add_ring("or1", (0, 0, 0.62), 0.36, 0.022, segs=20, rot=(0.55, 0.25, 0), mat=m_rg)
    add_ring("or2", (0, 0, 0.62), 0.32, 0.020, segs=20, rot=(-0.60, 0.45, 0.6), mat=m_dk)
    for k in range(4):
        a = 2 * math.pi * k / 4
        add_crystal(f"os_{k}", (math.cos(a) * 0.40, math.sin(a) * 0.14, 0.62 + math.sin(a) * 0.26), scale=(0.042, 0.042, 0.075), mat=m_sp)
    finalize_creature(key, target_h=1.00)


def build_glitch_prop(key, kind, c_main, c_sec, c_g1, c_g2):
    clear_scene()
    m_dk = make_mat("dk", 0x11131F, roughness=0.32, metallic=0.78)
    m_m  = make_mat("m",  c_main,   roughness=0.38, metallic=0.65)
    m_s  = make_mat("s",  c_sec,    roughness=0.28, metallic=0.82)
    m_g1 = make_mat("g1", c_g1,     roughness=0.08, emission_hex=c_g1, emission_strength=3.2)
    m_g2 = make_mat("g2", c_g2,     roughness=0.08, emission_hex=c_g2, emission_strength=3.0)

    if kind == "firewall":
        add_box("fw_b", (0.56, 0.44, 0.88), (0, 0, 0.48), bevel=0.04, mat=m_dk)
        add_box("fw_sL", (0.30, 0.10, 0.68), (0.38, -0.20, 0.56), rot=(0, 0, -0.35), bevel=0.022, mat=m_s)
        add_box("fw_sR", (0.30, 0.10, 0.68), (-0.38, -0.20, 0.56), rot=(0, 0, 0.35), bevel=0.022, mat=m_s)
        add_crystal("fw_c", (0, -0.26, 0.58), scale=(0.11, 0.05, 0.14), mat=m_g1)
        add_angry_predator_eyes(0.09, -0.24, 0.84, 0.036, m_g2, m_dk)
    elif kind == "drone":
        add_ring("dr_b", (0, 0, 0.04), 0.26, 0.016, segs=16, rot=(0, 0, 0), mat=m_g1)
        add_sphere("dr_h", r=0.25, loc=(0, 0, 0.64), mat=m_dk)
        add_ring("dr_r", (0, 0, 0.64), 0.38, 0.024, segs=18, rot=(0.25, 0.20, 0), mat=m_g1)
        add_sphere("dr_e", r=0.11, loc=(0, -0.22, 0.64), scale=(1.0, 0.5, 0.7), mat=m_g2)
        for sx in (-1, 1):
            add_box(f"dw_{sx}", (0.20, 0.08, 0.32), (sx * 0.38, 0.04, 0.64), rot=(0, sx * -0.25, 0), bevel=0.016, mat=m_m)
    elif kind == "dead_pixel":
        add_ring("dp_b", (0, 0, 0.04), 0.28, 0.018, segs=12, rot=(0, 0, 0.78), mat=m_g1)
        add_box("dp_c", (0.36, 0.36, 0.36), (0, 0, 0.62), rot=(0.65, 0.55, 0.45), bevel=0.025, mat=m_dk)
        add_box("dp_g", (0.24, 0.24, 0.24), (0, 0, 0.62), rot=(-0.45, 0.35, 0.25), bevel=0.018, mat=m_g1)
    elif kind == "terminal":
        add_box("tb", (0.50, 0.44, 0.14), (0, 0, 0.07), bevel=0.022, mat=m_dk)
        add_box("tbody", (0.40, 0.32, 0.76), (0, 0, 0.50), bevel=0.026, mat=m_m)
        add_box("tscr", (0.30, 0.04, 0.32), (0, -0.17, 0.64), bevel=0.008, mat=m_g1)
        add_box("tbar", (0.26, 0.05, 0.06), (0, -0.18, 0.34), bevel=0.008, mat=m_g2)
        for sx in (-1, 1):
            add_tube(f"ant_{sx}", [(sx * 0.14, 0.06, 0.88), (sx * 0.18, 0.08, 1.14)], [0.022, 0.012], mat=m_s, n=8)
            add_sphere(f"antt_{sx}", r=0.038, loc=(sx * 0.18, 0.08, 1.16), mat=m_g1)
    finalize_creature(key, target_h=1.06)


def render_preview():
    clear_scene()
    samples = [
        ("spectral_wolf",  -3.0),
        ("war_bear",       -1.8),
        ("spider",         -0.6),
        ("volcanic_drake",  0.6),
        ("steam_golem",     1.8),
        ("mimic",           3.0),
    ]
    for key, x_pos in samples:
        bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, f"{key}.glb"))
        for o in bpy.context.selected_objects:
            if o.parent is None:
                o.location.x += x_pos
    bpy.context.view_layer.update()

    sun_d = bpy.data.lights.new("sun", "SUN")
    sun_d.energy = 3.0
    sun = bpy.data.objects.new("sun", sun_d)
    sun.rotation_euler = Euler((0.72, 0.2, 0.55), "XYZ")
    bpy.context.scene.collection.objects.link(sun)

    fill_d = bpy.data.lights.new("fill", "AREA")
    fill_d.energy = 260
    fill_d.size = 6.0
    fill = bpy.data.objects.new("fill", fill_d)
    fill.location = (-3.5, -5.0, 3.2)
    fill.rotation_euler = Euler((1.1, 0.0, -0.55), "XYZ")
    bpy.context.scene.collection.objects.link(fill)

    cam_d = bpy.data.cameras.new("cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("cam", cam_d)
    cam.location = (0.0, -7.2, 1.45)
    direction = Vector((0.0, 0.0, 0.52)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.03, 0.035, 0.055, 1.0)
    bg.inputs[1].default_value = 0.85

    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 1440
    sc.render.resolution_y = 540
    sc.render.filepath = PREVIEW_PNG
    os.makedirs(os.path.dirname(PREVIEW_PNG), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW] {PREVIEW_PNG}")


if __name__ == "__main__":
    # 12 Beasts
    build_spider("spider",       0x262626, 0x424242, 0xFF1744, is_void=False)
    build_spider("void_crawler", 0x311B92, 0x4A148C, 0xE040FB, is_void=True)
    build_wolf("spectral_wolf",  0x37474F, 0x78909C, 0xB0BEC5, 0x40C4FF)
    build_wolf("thunder_wolf",   0x1A237E, 0x0288D1, 0xFFEA00, 0xFFEA00, bolts=True)
    build_wolf("hell_hound",     0x2A0F0E, 0x7F1D1D, 0xFF9800, 0xFF5722, horns=True)
    build_wolf("temporal_hound", 0x311B92, 0x7E57C2, 0xF59E0B, 0x38BDF8, halo=True)
    build_war_bear()
    build_magma_lizard()
    build_lava_worm()
    build_drake("volcanic_drake", 0x7F1D1D, 0xFF9800, 0x3E1212, 0xFF5722)
    build_drake("chronos_drake",  0x1E1B4B, 0xF59E0B, 0x4C1D95, 0x38BDF8, halo=True)
    build_iron_gargoyle()

    # 12 Golems, Constructs & Props
    build_colossus("steam_golem",         0x78350F, 0x3E1C0A, 0xF59E0B, 0xFF6D00, style="steam")
    build_colossus("rune_construct",      0x334155, 0x1E293B, 0x94A3B8, 0x38BDF8, style="rune")
    build_colossus("megalith_guardian",   0x4B5563, 0x1F2937, 0x9CA3AF, 0x34D399, style="megalith")
    build_colossus("obsidian_colossus",   0x1C1917, 0x0C0A09, 0x7C3AED, 0xE040FB, style="obsidian")
    build_colossus("clockwork_guardian",  0x92400E, 0x451A03, 0xFBBF24, 0x38BDF8, style="clockwork")
    build_colossus("gear_automaton",      0x78350F, 0x3E1C0A, 0xD97706, 0xFACC15, style="gear_auto")
    build_colossus("glitch_static_golem", 0x1E293B, 0x0F172A, 0x22D3EE, 0xEC4899, style="glitch_static")
    build_mimic()
    build_rune_blade()
    build_dummy("training_dummy",         "basic")
    build_dummy("training_dummy_armored", "armored")
    build_dummy("training_dummy_mystic",  "mystic")

    # 16 Eldritch, Glitch Props, Crystals & Era Orbs
    build_ember_elemental()
    build_abyssal_tentacle()
    build_miasma()
    build_madness_eye()
    build_void_blob()
    build_cosmic_parasite()
    build_crystal("cristal_luz",    0x453214, 0xF59E0B, 0xFEF08A)
    build_crystal("cristal_trevas", 0x1A0F2E, 0x6B21A8, 0xC084FC)
    build_era_orb("orbe_era_abismo", 0xD97706, 0xF97316, 0xFDE047)
    build_era_orb("orbe_era_sangue", 0x991B1B, 0xDC2626, 0xFB7185)
    build_era_orb("orbe_era_vazio",  0x581C87, 0xA855F7, 0xE879F9)
    build_era_orb("orbe_era_caos",   0xB91C1C, 0xF59E0B, 0xFEF08A)
    build_glitch_prop("glitch_firewall_sentinel", "firewall",   0x78350F, 0xF59E0B, 0xFACC15, 0xFF5722)
    build_glitch_prop("glitch_corrupt_drone",     "drone",      0x831843, 0xEC4899, 0xF43F5E, 0x22D3EE)
    build_glitch_prop("glitch_dead_pixel",        "dead_pixel", 0x18181B, 0xEC4899, 0xF43F5E, 0x22D3EE)
    build_glitch_prop("glitch_reboot_terminal",   "terminal",   0x1E293B, 0x38BDF8, 0x22D3EE, 0xFACC15)

    render_preview()
