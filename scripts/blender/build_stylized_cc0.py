"""
KazCampaign 100% Stylized Chibi / Low-Poly CC0 Overhaul (Blender 5.3)
Replaces EVERY realistic Grab3D 300k-poly model with cohesive Quaternius stylized
low-poly CC0 models (Cute Animated Monsters, Animated Monster Pack, Ultimate Monsters,
RPG Characters, RPG Items Pack, Cyberpunk Pack, Mech Pack, Animals Pack).
ZERO realistic Grab3D assets! Every model matches the chunky chibi/tabletop aesthetic!
"""
import math
import os
import sys
import bpy
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from sculpt_utils import (
    clear_scene,
    mat,
    add_box,
    add_cylinder,
    add_cone,
    add_sphere,
    add_torus,
    add_crystal_prism,
    add_blade,
    add_tube_path,
    add_bat_wing,
    add_feather_wing,
    add_razor_wing,
)
from build_cc0_hybrid import (
    CC0_DIR,
    OUT_UNITS,
    _p,
    import_any,
    bake_rig_and_clean,
    attach_texture,
    downscale_images,
    tint_scene_materials,
    get_scene_bounds,
    normalize_meshes,
    export_glb,
    add_back_accessories,
)


def _attach_rpg_prop(prop_glb, loc, rot=(0, 0, 0), target_size=0.45, tint=None):
    """Imports a stylized Quaternius RPG Item (.glb), normalizes its max dimension to target_size, and places it cleanly."""
    before = set(bpy.data.objects)
    import_any(prop_glb)
    added = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
    for o in [x for x in bpy.data.objects if x not in before and x.type != "MESH"]:
        bpy.data.objects.remove(o, do_unlink=True)
    if not added:
        return
    mn, mx = get_scene_bounds(added)
    sz = mx - mn
    max_d = max(0.001, sz.x, sz.y, sz.z)
    sc = target_size / max_d
    cx, cy, cz = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5, (mn.z + mx.z) * 0.5
    for o in added:
        o.location = Vector(((o.location.x - cx) * sc, (o.location.y - cy) * sc, (o.location.z - cz) * sc))
        o.scale = o.scale * sc
    bpy.context.view_layer.update()
    # Apply rotation and final position via parent empty or direct transform
    for o in added:
        o.rotation_euler = Euler((o.rotation_euler.x + rot[0], o.rotation_euler.y + rot[1], o.rotation_euler.z + rot[2]), "XYZ")
        o.location = o.location + Vector(loc)
    if tint:
        for o in added:
            for m in o.data.materials:
                if m and m.use_nodes:
                    bsdf = m.node_tree.nodes.get("Principled BSDF")
                    if bsdf and "Emission Color" in bsdf.inputs and tint.get("glow") is not None:
                        from sculpt_utils import hex_to_rgba
                        bsdf.inputs["Base Color"].default_value = hex_to_rgba(tint["glow"])
                        bsdf.inputs["Emission Color"].default_value = hex_to_rgba(tint["glow"])
                        bsdf.inputs["Emission Strength"].default_value = tint.get("emissive", 1.8)
    bpy.context.view_layer.update()


def build_stylized(out_name, src_path, tex_path=None, target_h=1.15, rot_z=0.0, anchor_z=0.0,
                   max_width_ratio=1.55, tint_kwargs=None, acc_kwargs=None, props_fn=None):
    clear_scene()
    import_any(src_path)
    meshes = bake_rig_and_clean(target_polys=12000)
    if tex_path:
        attach_texture(tex_path)
    downscale_images(512)
    if tint_kwargs:
        tint_scene_materials(**tint_kwargs)
    mn, mx = normalize_meshes(meshes, target_h=target_h, rot_z=rot_z, anchor_z=anchor_z, max_width_ratio=max_width_ratio)
    if acc_kwargs:
        add_back_accessories(mn, mx, **acc_kwargs)
    if props_fn:
        props_fn(mn, mx)
    export_glb(os.path.join(OUT_UNITS, f"{out_name}.glb"))


# ===========================================================================
# CUSTOM STYLIZED QUATERNIUS-MATCHING KITBASHES
# ===========================================================================

def build_mimic_stylized():
    """Quaternius RPG Chest_Open + chunky stylized cartoon eyes, triangular fangs & curled pink tongue!"""
    clear_scene()
    import_any(_p("rpg_items", "Chest_Open.glb"))
    meshes = bake_rig_and_clean()
    mn, mx = normalize_meshes(meshes, target_h=0.82)
    m_tooth = mat("mim_th", 0xf8fafc, roughness=0.35)
    m_tongue = mat("mim_tg", 0xec4899, roughness=0.35, emission=0xdb2777, emission_strength=0.6)
    m_eye = mat("mim_ey", 0xfacc15, roughness=0.12, emission=0xfacc15, emission_strength=2.6)
    m_pup = mat("mim_pp", 0x09090b, roughness=0.2)

    # Row of chunky low-poly cartoon fangs along front opening (-Y)
    for i in range(-2, 3):
        add_cone(f"tf_b_{i}", r=0.04, depth=0.13, verts=4, loc=(i * 0.11, mn.y + 0.08, 0.34), m=m_tooth)
        add_cone(f"tf_t_{i}", r=0.036, depth=0.12, verts=4, loc=(i * 0.11 + 0.05, mn.y + 0.10, 0.50), rot=(math.pi, 0, 0), m=m_tooth)
    # Curled pink tongue hanging out front (-Y)
    add_tube_path("tongue", [(0, mn.y + 0.16, 0.32), (0, mn.y - 0.04, 0.30), (0.04, mn.y - 0.18, 0.16), (0.02, mn.y - 0.24, 0.22)],
                  [0.085, 0.075, 0.055, 0.024], sides=8, m=m_tongue, squash=(1.35, 0.55))
    # Big expressive cartoon glowing eyes peeking out under the lid
    for sx in (-0.15, 0.15):
        add_sphere(f"eye_{sx}", r=0.068, segs=10, rings=8, loc=(sx, mn.y + 0.12, 0.56), m=m_eye)
        add_sphere(f"pup_{sx}", r=0.032, segs=8, rings=6, loc=(sx, mn.y + 0.06, 0.56), m=m_pup)
    export_glb(os.path.join(OUT_UNITS, "mimic.glb"))


def build_quimera_leao_stylized():
    """Quaternius Wolf body transformed into a stylized chibi Golden-Venom Lion with chunky spiky mane & tufted tail!"""
    clear_scene()
    import_any(_p("animals", "Wolf.glb"))
    meshes = bake_rig_and_clean()
    tint_scene_materials(primary=0xd97706, accent=0x92400e, glow=0x4ade80)
    mn, mx = normalize_meshes(meshes, target_h=1.02)
    h = mx.z - mn.z
    m_mane = mat("ql_mn", 0x92400e, roughness=0.75)
    m_gl = mat("ql_gl", 0x4ade80, roughness=0.12, emission=0x22c55e, emission_strength=2.6)
    # Chunky stylized radial lion mane collar around neck
    for i in range(10):
        a = (2 * math.pi * i) / 10.0
        add_cone(f"mane_{i}", r=0.095, depth=0.22, verts=5,
                 loc=(math.cos(a) * 0.17, mn.y + 0.28, mn.z + 0.64 * h + math.sin(a) * 0.16),
                 rot=(0.35, math.cos(a) * -0.5, a), m=m_mane)
    add_sphere("tuft", r=0.095, segs=8, rings=6, loc=(0, mx.y + 0.02, mn.z + 0.58 * h), m=m_mane)
    export_glb(os.path.join(OUT_UNITS, "quimera_leao.glb"))


def build_cosmic_time_worm_stylized():
    """Clean stylized low-poly Quaternius-style Cosmic Chrono-Worm with chunky armored rings & 3 golden astrolabe rings."""
    clear_scene()
    m_teal = mat("ctw_tl", 0x0e7490, roughness=0.35, metallic=0.35)
    m_ind = mat("ctw_in", 0x1e1b4b, roughness=0.45, metallic=0.30)
    m_gold = mat("ctw_gd", 0xfbbf24, roughness=0.22, metallic=0.92)
    m_glow = mat("ctw_gl", 0x22d3ee, roughness=0.12, emission=0x22d3ee, emission_strength=2.8)

    add_cylinder("portal", r1=0.52, r2=0.50, depth=0.05, verts=16, loc=(0, 0, 0.025), m=m_ind)
    add_torus("portal_r", major_r=0.51, minor_r=0.032, major_segs=18, loc=(0, 0, 0.05), m=m_gold)
    segs = [
        (0, 0.20, 0.16, 0.28), (0.04, 0.22, 0.36, 0.27), (0.06, 0.15, 0.56, 0.26),
        (0.04, 0.04, 0.76, 0.25), (0.0, -0.08, 0.96, 0.24), (0.0, -0.20, 1.14, 0.25),
    ]
    add_tube_path("core", [(x, y, z) for x, y, z, _ in segs], [r * 0.85 for _, _, _, r in segs], sides=10, m=m_glow, smooth=False)
    for i, (x, y, z, r) in enumerate(segs):
        add_torus(f"seg_{i}", major_r=r * 0.78, minor_r=r * 0.36, major_segs=12, minor_segs=6,
                  loc=(x, y, z), rot=(0.20 + i * 0.14, 0, 0), m=m_teal if i % 2 == 0 else m_ind, smooth=False)
        add_torus(f"trim_{i}", major_r=r * 1.05, minor_r=0.018, major_segs=12, minor_segs=6,
                  loc=(x, y, z), rot=(0.20 + i * 0.14, 0, 0), m=m_gold, smooth=False)
    # 3 Ornate Golden & Cyan Astrolabe Rings orbiting the worm
    add_torus("a1", major_r=0.60, minor_r=0.028, major_segs=20, loc=(0, 0.02, 0.74), rot=(0.55, 0.35, 0), m=m_gold)
    add_torus("a2", major_r=0.50, minor_r=0.020, major_segs=18, loc=(0, 0.02, 0.74), rot=(-0.65, -0.40, 0), m=m_glow)
    add_torus("a3", major_r=0.42, minor_r=0.020, major_segs=16, loc=(0, 0.02, 0.74), rot=(1.15, 0.20, 0), m=m_gold)
    # Chunky stylized 4-petal cosmic jaws
    mx, my, mz = 0.0, -0.28, 1.20
    add_sphere("throat", r=0.20, segs=10, rings=8, loc=(mx, my + 0.04, mz - 0.02), m=m_glow)
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + math.pi / 4.0
        add_cone(f"jaw_{i}", r=0.08, depth=0.28, verts=4,
                 loc=(mx + math.cos(a) * 0.26, my - 0.08, mz + math.sin(a) * 0.22),
                 rot=(1.15 - math.sin(a) * 0.35, math.cos(a) * 0.35, a), m=m_gold, smooth=False)
    normalize_meshes([o for o in bpy.data.objects if o.type == "MESH"], target_h=1.52, max_width_ratio=1.55)
    export_glb(os.path.join(OUT_UNITS, "cosmic_time_worm_boss.glb"))


def main():
    print("=== 1. STYLIZED QUATERNIUS CC0 CREATURES (ZERO 300k GRAB3D!) ===")
    # Volcanic Drake -> Quaternius Animated Monster Pack Dragon (814 polys, chunky stylized!)
    build_stylized("volcanic_drake", _p("qmon", "Dragon.fbx"), target_h=1.22,
                   tint_kwargs=dict(primary=0x7f1d1d, accent=0x292524, glow=0xff5500))
    # Chronos Drake -> Quaternius Cute Animated Monsters YellowDragon (832 polys, chibi stylized!)
    build_stylized("chronos_drake", _p("cute", "YellowDragon.fbx"), tex_path=_p("cute", "Textures", "YellowDragon_Texture.png"),
                   target_h=1.18, tint_kwargs=dict(tint_rgb=(0.25, 0.88, 0.95), sat_mult=1.25),
                   acc_kwargs=dict(astro_rings=(0xfbbf24, 0x22d3ee)))
    # Iron Gargoyle -> Quaternius Cute Animated Monsters GreenDemon (winged horned chibi demon-gargoyle!)
    build_stylized("iron_gargoyle", _p("cute", "GreenDemon.fbx"), tex_path=_p("cute", "Textures", "GreenDemon_Texture.png"),
                   target_h=1.12, tint_kwargs=dict(tint_rgb=(0.45, 0.52, 0.62), sat_mult=0.22, val_mult=0.72, metallic=0.72, roughness=0.35),
                   props_fn=lambda mn, mx: add_box("plinth", size=(0.56, 0.48, 0.14), loc=(0, 0, 0.05), m=mat("gpl", 0x334155, roughness=0.85), bevel=0.02))
    # War Bear Glacial -> Quaternius Cute Animated Monsters Panda (768 polys chibi bear!) in frost white + ice armor!
    build_stylized("war_bear", _p("cute", "Panda.fbx"), tex_path=_p("cute", "Textures", "Panda_Texture.png"),
                   target_h=1.08, tint_kwargs=dict(tint_rgb=(0.82, 0.94, 1.0), sat_mult=0.35, val_mult=1.28),
                   acc_kwargs=dict(ice_armor=True))
    # Mimic -> Quaternius RPG Chest_Open + chunky stylized teeth, eyes & tongue!
    build_mimic_stylized()
    # Hell Hound -> Quaternius Animals Pack Husky in charred crimson + fiery halo!
    build_stylized("hell_hound", _p("animals", "Husky.glb"), target_h=0.98,
                   tint_kwargs=dict(primary=0x450a0a, accent=0x1c1917, glow=0xff5500, emissive_all=0.20),
                   acc_kwargs=dict(halo=0xf97316))
    # Temporal Hound -> Quaternius Animals Pack Fox in teal/gold + chronos ring!
    build_stylized("temporal_hound", _p("animals", "Fox.glb"), target_h=0.94,
                   tint_kwargs=dict(primary=0x0f766e, accent=0xfbbf24, glow=0x22d3ee),
                   acc_kwargs=dict(astro_rings=(0xfbbf24, 0x22d3ee)))
    # Ember Elemental -> Quaternius Cute Monsters Demon glowing magma orange-gold!
    build_stylized("ember_elemental", _p("cute", "Demon.fbx"), tex_path=_p("cute", "Textures", "Demon_Texture.png"),
                   target_h=1.06, anchor_z=0.12,
                   tint_kwargs=dict(tint_rgb=(1.0, 0.45, 0.10), sat_mult=1.35, val_mult=1.15, glow=0xff5500, emissive_all=0.45),
                   acc_kwargs=dict(astro_rings=(0xf97316, 0xfef08a)))
    # Megalith Guardian -> Quaternius Cute Monsters Tree in mossy rune-stone!
    build_stylized("megalith_guardian", _p("cute", "Tree.fbx"), tex_path=_p("cute", "Textures", "Tree_Texture.png"),
                   target_h=1.22, tint_kwargs=dict(tint_rgb=(0.55, 0.68, 0.78), sat_mult=0.45, val_mult=0.88),
                   acc_kwargs=dict(halo=0x38bdf8))
    # Obsidian Colossus -> Quaternius Cute Monsters Cyclops in glossy dark obsidian & violet!
    build_stylized("obsidian_colossus", _p("cute", "Cyclops.fbx"), tex_path=_p("cute", "Textures", "Cyclops_Texture.png"),
                   target_h=1.26, tint_kwargs=dict(tint_rgb=(0.35, 0.22, 0.58), sat_mult=0.85, val_mult=0.42, metallic=0.68, roughness=0.25),
                   acc_kwargs=dict(halo=0xa855f7))
    # Void Cultist -> Quaternius Cute Monsters Alien in deep void purple!
    build_stylized("void_cultist", _p("cute", "Alien.fbx"), tex_path=_p("cute", "Textures", "Alien_Texture.png"),
                   target_h=1.04, tint_kwargs=dict(tint_rgb=(0.48, 0.22, 0.85), val_mult=0.65))
    # Living Nightmare -> Quaternius Cute Monsters Skull floating in shadow violet!
    build_stylized("living_nightmare", _p("cute", "Skull.fbx"), tex_path=_p("cute", "Textures", "Skull_Texture.png"),
                   target_h=1.04, anchor_z=0.18,
                   tint_kwargs=dict(tint_rgb=(0.55, 0.22, 0.88), sat_mult=1.25, val_mult=0.68),
                   acc_kwargs=dict(bat_wings=(0x1e1b4b, 0xec4899)))
    # Glitch Firewall Sentinel -> Quaternius Cyberpunk Enemy_2Legs!
    build_stylized("glitch_firewall_sentinel", _p("cyber", "Enemy_2Legs.glb"), target_h=1.18,
                   tint_kwargs=dict(primary=0x1c1917, accent=0xf97316, glow=0xef4444, metallic=0.75))

    print("=== 2. ALL 18 STYLIZED CHIBI BOSSES & MINI-BOSSES (100% QUATERNIUS CC0!) ===")
    # 1. Devorador das Profundezas (MINI A1) -> Cute Monsters Cthulhu (chunky chibi eldritch maw/tentacles!)
    build_stylized("devourer_boss", _p("cute", "Cthulhu.fbx"), tex_path=_p("cute", "Textures", "Cthulhu_Texture.png"),
                   target_h=1.44, tint_kwargs=dict(tint_rgb=(0.55, 0.22, 0.88), sat_mult=1.25, val_mult=0.72),
                   acc_kwargs=dict(astro_rings=(0xec4899, 0xc084fc)))
    # 2. Astaroth, Soberano do Abismo (BOSS A1) -> Quaternius Ultimate Demon + Crown2 + Big Golden Fire Sword!
    build_stylized("astaroth_boss", _p("monsters", "q_demon.gltf"), target_h=1.52,
                   tint_kwargs=dict(tint_rgb=(0.95, 0.22, 0.18), sat_mult=1.25, val_mult=0.78, glow=0xff5500),
                   acc_kwargs=dict(halo=0xf97316),
                   props_fn=lambda mn, mx: (
                       _attach_rpg_prop(_p("rpg_items", "Crown2.glb"), (0, -0.04, mx.z + 0.04), target_size=0.38),
                       _attach_rpg_prop(_p("rpg_items", "Sword_big_Golden.glb"), (mx.x * 0.62, -0.22, mx.z * 0.56), rot=(0.25, 0, 0), target_size=1.05, tint={"glow": 0xff5500, "emissive": 2.2}),
                   ))
    # 3. Arauto dos Espectros (MINI A2) -> Cute Monsters Ghost (chibi reaper ghost!) + glowing emerald Scythe!
    build_stylized("spectral_harbinger_boss", _p("cute", "Ghost.fbx"), tex_path=_p("cute", "Textures", "Ghost_Texture.png"),
                   target_h=1.42, anchor_z=0.12,
                   tint_kwargs=dict(tint_rgb=(0.22, 0.92, 0.62), sat_mult=1.25, val_mult=0.82),
                   acc_kwargs=dict(halo=0x34d399),
                   props_fn=lambda mn, mx: (
                       add_cylinder("spole", r1=0.028, r2=0.026, depth=1.35, verts=8, loc=(mx.x * 0.65, -0.18, 0.78), rot=(0.15, 0, 0), m=mat("sh_dk", 0x18181b, metallic=0.8)),
                       add_blade("sblade", length=0.72, width=0.14, thickness=0.028, loc=(mx.x * 0.65, -0.28, 1.38), rot=(0.12, -1.38, 0.2), m=mat("sh_gl", 0x10b981, emission=0x34d399, emission_strength=2.6), curve_y=-0.20),
                   ))
    # 4. Vulcanus, Titã das Forjas (BOSS A2) -> Quaternius Mech George + Hammer_Double_Golden + Smokestacks!
    build_stylized("forge_titan_boss", _p("mech", "George.glb"), target_h=1.50,
                   tint_kwargs=dict(primary=0x3b1709, accent=0xf97316, glow=0xfef08a, metallic=0.78, roughness=0.35),
                   acc_kwargs=dict(halo=0xf97316),
                   props_fn=lambda mn, mx: (
                       _attach_rpg_prop(_p("rpg_items", "Hammer_Double_Golden.glb"), (mx.x * 0.68, -0.24, mx.z * 0.54), rot=(0.2, 0, 0), target_size=1.08, tint={"glow": 0xff6b00, "emissive": 2.0}),
                       _attach_rpg_prop(_p("rpg_items", "Crown.glb"), (0, 0, mx.z + 0.04), target_size=0.38),
                       add_cylinder("ch1", r1=0.075, r2=0.09, depth=0.36, verts=8, loc=(-0.22, mx.y * 0.45, mx.z * 0.92), m=mat("ft_ir", 0x1c1917, metallic=0.85)),
                       add_cylinder("ch2", r1=0.075, r2=0.09, depth=0.36, verts=8, loc=(0.22,  mx.y * 0.45, mx.z * 0.92), m=mat("ft_ir", 0x1c1917, metallic=0.85)),
                   ))
    # 5. Arquimago das Runas (MINI A3) -> Quaternius RPG Wizard + Open Book + Crown + Rune Ring!
    build_stylized("rune_master_boss", _p("rpg", "Wizard.fbx"), tex_path=_p("rpg", "Textures", "Wizard_Texture.png"),
                   target_h=1.46, tint_kwargs=dict(tint_rgb=(0.35, 0.65, 1.0), sat_mult=1.22),
                   acc_kwargs=dict(astro_rings=(0x38bdf8, 0xfbbf24), halo=0x38bdf8),
                   props_fn=lambda mn, mx: _attach_rpg_prop(_p("rpg_items", "Book4_Open.glb"), (-mx.x * 0.62, -0.26, mx.z * 0.52), rot=(0.35, 0, 0.3), target_size=0.42))
    # 6. Valgar, o Carniceiro (BOSS A4) -> Quaternius Ultimate Orc + Double Axe + Trophy Skulls!
    build_stylized("valgar_butcher_boss", _p("monsters", "q_orc.gltf"), target_h=1.50,
                   tint_kwargs=dict(tint_rgb=(0.92, 0.24, 0.20), sat_mult=1.28, val_mult=0.76, glow=0xef4444),
                   props_fn=lambda mn, mx: (
                       _attach_rpg_prop(_p("rpg_items", "Axe_Double.glb"), (mx.x * 0.64, -0.22, mx.z * 0.56), rot=(0.22, 0, 0), target_size=1.08),
                       _attach_rpg_prop(_p("rpg_items", "Skull2.glb"), (-mx.x * 0.42, 0.0, mx.z * 0.78), target_size=0.28),
                   ))
    # 7. A Quimera Ancestral (BOSS A3) -> Quaternius Cute YellowDragon in toxic green/violet + goat horns + serpent tail!
    build_stylized("venom_chimera_boss", _p("cute", "YellowDragon.fbx"), tex_path=_p("cute", "Textures", "YellowDragon_Texture.png"),
                   target_h=1.46, tint_kwargs=dict(tint_rgb=(0.32, 0.92, 0.35), sat_mult=1.30, val_mult=0.80),
                   acc_kwargs=dict(halo=0x84cc16),
                   props_fn=lambda mn, mx: (
                       add_tube_path("q_stail", [(0, mx.y * 0.45, 0.34), (0.06, mx.y * 0.85, 0.62), (0, mx.y * 0.65, 1.08)], [0.09, 0.075, 0.06], sides=8, m=mat("qst", 0x15803d)),
                       add_sphere("q_shead", r=0.11, segs=10, rings=8, scale=(0.9, 1.3, 0.75), loc=(0, mx.y * 0.52, 1.12), m=mat("qsh", 0x84cc16, emission=0x4ade80, emission_strength=1.5)),
                   ))
    # 8, 9, 10. Split Chimera Forms (100% Quaternius stylized!)
    build_quimera_leao_stylized()
    build_stylized("quimera_serpente", _p("monsters", "cobra.glb"), target_h=1.14,
                   tint_kwargs=dict(primary=0x15803d, accent=0x84cc16, glow=0x4ade80))
    build_stylized("quimera_cabra", _p("cute", "Deer.fbx"), tex_path=_p("cute", "Textures", "Deer_Texture.png"),
                   target_h=1.10, tint_kwargs=dict(tint_rgb=(0.55, 0.48, 0.78), sat_mult=0.75, val_mult=0.85))
    # 11. Leviatã do Vazio (BOSS A4) -> Quaternius Animated Dragon in deep abyssal blue/purple + cyan tentacles!
    build_stylized("void_leviathan_boss", _p("qmon", "Dragon.fbx"), target_h=1.52,
                   tint_kwargs=dict(primary=0x1e1b4b, accent=0x0e7490, glow=0x38bdf8, emissive_all=0.22),
                   acc_kwargs=dict(astro_rings=(0x38bdf8, 0xa855f7)),
                   props_fn=lambda mn, mx: [
                       add_tube_path(f"lt_{i}", [(math.cos(a) * 0.38, math.sin(a) * 0.38, 0.04), (math.cos(a) * 0.56, math.sin(a) * 0.56, 0.44), (math.cos(a) * 0.46, math.sin(a) * 0.46, 0.76)],
                                     [0.075, 0.05, 0.016], sides=7, m=mat("lvt", 0x2e1065, emission=0x38bdf8, emission_strength=0.6))
                       for i, a in enumerate((0.5, 2.5, 3.8, 5.7))
                   ])
    # 12. Cavaleiro do Eclipse (MINI A5) -> Quaternius KnightCharacter + Big Golden Sword + Black-Sun Eclipse Disk!
    build_stylized("eclipse_knight_boss", _p("chars", "KnightCharacter.fbx"), target_h=1.48,
                   tint_kwargs=dict(primary=0x111827, accent=0xfbbf24, glow=0xf59e0b, metallic=0.82),
                   props_fn=lambda mn, mx: (
                       _attach_rpg_prop(_p("rpg_items", "Sword_big_Golden.glb"), (mx.x * 0.62, -0.22, mx.z * 0.56), rot=(0.24, 0, 0), target_size=1.08),
                       add_cylinder("bsun", r1=0.34, r2=0.34, depth=0.04, verts=20, loc=(0, max(0.18, mx.y * 0.58), mx.z * 0.84), rot=(math.pi / 2, 0, 0), m=mat("ekb", 0x09090b, metallic=0.85)),
                       add_torus("scor", major_r=0.38, minor_r=0.036, major_segs=22, loc=(0, max(0.18, mx.y * 0.58), mx.z * 0.84), rot=(math.pi / 2, 0, 0), m=mat("ekg", 0xfbbf24, emission=0xf59e0b, emission_strength=2.8)),
                   ))
    # 13. Malakor, O Fim de Todas as Eras (BOSS A5) -> Quaternius Ultimate BlueDemon + Crown2 + Big Golden Cosmic Sword + 4 Era Orbs!
    build_stylized("malakor_final_boss", _p("monsters", "q_bluedemon.gltf"), target_h=1.60,
                   tint_kwargs=dict(tint_rgb=(0.42, 0.18, 0.80), sat_mult=1.32, val_mult=0.68, glow=0xec4899),
                   acc_kwargs=dict(era_orbs=True, razor_wings=(0x1e1b4b, 0xfbbf24)),
                   props_fn=lambda mn, mx: (
                       _attach_rpg_prop(_p("rpg_items", "Crown2.glb"), (0, -0.04, mx.z + 0.04), target_size=0.42),
                       _attach_rpg_prop(_p("rpg_items", "Sword_big_Golden.glb"), (mx.x * 0.65, -0.22, mx.z * 0.54), rot=(0.24, 0, 0), target_size=1.18, tint={"glow": 0xec4899, "emissive": 2.2}),
                   ))
    # 14. Fantasma do Tempo (MINI A1) -> Cute Monsters Alien_Tall (mysterious tall chibi phantom!) + Clock Rings!
    build_stylized("time_phantom_boss", _p("cute", "Alien_Tall.fbx"), tex_path=_p("cute", "Textures", "Alien_Tall_Texture.png"),
                   target_h=1.46, anchor_z=0.10,
                   tint_kwargs=dict(tint_rgb=(0.22, 0.88, 0.96), sat_mult=1.22, val_mult=0.88),
                   acc_kwargs=dict(astro_rings=(0xfbbf24, 0x22d3ee), halo=0xfbbf24))
    # 15. Verme Cósmico do Tempo (BOSS A1) -> Stylized Low-Poly Segmented Chrono-Worm + 3 Astrolabe Rings!
    build_cosmic_time_worm_stylized()
    # 16. Kage Corrompido (MINI A1) -> Quaternius Ninja_Male + Katana + Neon Halo!
    build_stylized("glitch_kage_boss", _p("chars", "Ninja_Male.fbx"), target_h=1.44,
                   tint_kwargs=dict(primary=0x090d1a, accent=0x06b6d4, glow=0xec4899, metallic=0.75),
                   acc_kwargs=dict(halo=0x06b6d4, weapon_obj=_p("weapons", "k_Katana.obj"), weapon_scale=0.46, weapon_rot=(0.4, 0, 0)))
    # 17. Núcleo Null-0 (BOSS A1) -> Quaternius Cyberpunk Enemy_Large_Gun + Neon Astrolabe Rings!
    build_stylized("glitch_architect_boss", _p("cyber", "Enemy_Large_Gun.glb"), target_h=1.52,
                   tint_kwargs=dict(primary=0x090d1a, accent=0x38bdf8, glow=0xf43f5e, metallic=0.80),
                   acc_kwargs=dict(astro_rings=(0x38bdf8, 0xf43f5e)))
    # 18. Avatar do Cataclismo (A5 Elite) -> Quaternius Cute Monsters Yeti in charred magma + Double Hammer!
    build_stylized("cataclysm_avatar", _p("cute", "Yeti.fbx"), tex_path=_p("cute", "Textures", "Yeti_Texture.png"),
                   target_h=1.48, tint_kwargs=dict(tint_rgb=(0.96, 0.35, 0.12), sat_mult=1.35, val_mult=0.78),
                   acc_kwargs=dict(halo=0xf97316),
                   props_fn=lambda mn, mx: _attach_rpg_prop(_p("rpg_items", "Hammer_Double.glb"), (mx.x * 0.64, -0.22, mx.z * 0.54), rot=(0.22, 0, 0), target_size=1.05, tint={"glow": 0xff5500, "emissive": 2.0}))

    print("=== ALL STYLIZED CHIBI QUATERNIUS MODELS COMPLETE! ===")


if __name__ == "__main__":
    main()

