"""
Upgrades all 51 non-humanoid creatures (wolves, bears, drakes, spiders, serpents,
golems, automatons, eldritch, glitch enemies, crystals & orbs) using hand-crafted
CC0 Quaternius models processed in Blender 5.3.
Exports to a staging folder first so Vite only triggers a single reload on copy.
"""
import math
import os
import sys
import bpy
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from blender_utils import (
    get_material,
    add_torus,
    add_horn,
    add_wing,
    add_blade,
    add_crystal_prism,
)

QUAT_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\45f2be36-c54c-42e3-aefd-d86df0270bb0\scratch\quaternius"
STAGE_OUT = r"C:\Users\Aluno\.gemini\antigravity\brain\45f2be36-c54c-42e3-aefd-d86df0270bb0\scratch\out_quaternius"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def hex_to_linear(hex_col):
    r = ((hex_col >> 16) & 0xFF) / 255.0
    g = ((hex_col >> 8) & 0xFF) / 255.0
    b = (hex_col & 0xFF) / 255.0
    def s2l(c):
        return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
    return (s2l(r), s2l(g), s2l(b), 1.0)


def recolor_materials(primary=None, accent=None, glow=None, metallic=None, roughness=None, emissive_all=0.0):
    """Recolors Quaternius multi-material meshes cleanly while preserving eye/detail contrast."""
    mats = [m for m in bpy.data.materials if m.use_nodes]
    for idx, mat in enumerate(mats):
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf is None:
            continue
        lname = mat.name.lower()
        is_eye = ("eye" in lname or "glow" in lname or "light" in lname or "visor" in lname)
        # Skip tinting textured images via Base Color if image is linked; instead tint image or mix
        bc_input = bsdf.inputs.get("Base Color")
        if is_eye and glow is not None:
            if bc_input and not bc_input.is_linked:
                bc_input.default_value = hex_to_linear(glow)
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = hex_to_linear(glow)
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = 2.5
            continue

        target_col = primary if (idx % 2 == 0 or accent is None) else accent
        if target_col is not None and bc_input:
            if not bc_input.is_linked:
                # Blend 70% toward target_col to preserve Quaternius's original value hierarchy
                orig = bc_input.default_value
                tc = hex_to_linear(target_col)
                bc_input.default_value = (
                    orig[0] * 0.25 + tc[0] * 0.75,
                    orig[1] * 0.25 + tc[1] * 0.75,
                    orig[2] * 0.25 + tc[2] * 0.75,
                    1.0,
                )
        if metallic is not None and "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = metallic
        if roughness is not None and "Roughness" in bsdf.inputs:
            bsdf.inputs["Roughness"].default_value = roughness
        if emissive_all > 0.0 and glow is not None:
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = hex_to_linear(glow)
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emissive_all


def bake_idle_and_strip():
    """Applies Idle animation pose if rigged, bakes geometry, strips unused animations."""
    arm = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
    if arm is not None:
        # Find any idle-like action
        action = None
        for a in bpy.data.actions:
            if "idle" in a.name.lower():
                action = a
                break
        if action is not None:
            if arm.animation_data is None:
                arm.animation_data_create()
            arm.animation_data.action = action
            bpy.context.scene.frame_set(1)
            bpy.context.view_layer.update()

    depsgraph = bpy.context.evaluated_depsgraph_get()
    baked = []
    for obj in list(bpy.data.objects):
        if obj.type != 'MESH':
            continue
        if obj.name.startswith("Icosphere") or obj.hide_viewport:
            bpy.data.objects.remove(obj, do_unlink=True)
            continue
        eval_obj = obj.evaluated_get(depsgraph)
        new_mesh = bpy.data.meshes.new_from_object(eval_obj, preserve_all_data_layers=True, depsgraph=depsgraph)
        new_obj = bpy.data.objects.new(obj.name + "_b", new_mesh)
        new_obj.matrix_world = eval_obj.matrix_world.copy()
        bpy.context.scene.collection.objects.link(new_obj)
        baked.append(new_obj)
        bpy.data.objects.remove(obj, do_unlink=True)

    for obj in list(bpy.data.objects):
        if obj not in baked:
            bpy.data.objects.remove(obj, do_unlink=True)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)
    for arm_d in list(bpy.data.armatures):
        bpy.data.armatures.remove(arm_d)


def normalize_scene(target_h=1.0, rot_z=0.0, anchor_z=0.0):
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    if not meshes:
        return
    if rot_z != 0.0:
        for o in meshes:
            o.rotation_euler.z += rot_z
        bpy.context.view_layer.update()
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            min_v.x, min_v.y, min_v.z = min(min_v.x, wc.x), min(min_v.y, wc.y), min(min_v.z, wc.z)
            max_v.x, max_v.y, max_v.z = max(max_v.x, wc.x), max(max_v.y, wc.y), max(max_v.z, wc.z)
    h = max(0.001, max_v.z - min_v.z)
    w = max(0.001, max(max_v.x - min_v.x, max_v.y - min_v.y))
    # Clamp width so wide quadrupeds/dinosaurs don't overflow the tile too much
    scale = min(target_h / h, (target_h * 1.15) / w)
    cx = (min_v.x + max_v.x) * 0.5
    cy = (min_v.y + max_v.y) * 0.5
    cz = min_v.z
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * scale, (o.location.y - cy) * scale, (o.location.z - cz) * scale + anchor_z))
        o.scale = o.scale * scale


def export_glb(out_name):
    os.makedirs(STAGE_OUT, exist_ok=True)
    fp = os.path.join(STAGE_OUT, f"{out_name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=fp,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_materials='EXPORT',
        export_image_format='WEBP',
        export_image_quality=80,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
    )
    print(f"[Quaternius GLB] {out_name}.glb ({os.path.getsize(fp):,} bytes)")


def build_creature(out_key, src_file, primary=None, accent=None, glow=None, metallic=None, roughness=None,
                   emissive_all=0.0, target_h=1.0, anchor_z=0.0, wings_col=None, horns_col=None,
                   halo_col=None, rings_col=None, blade_col=None):
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(QUAT_DIR, src_file))
    bake_idle_and_strip()
    recolor_materials(primary, accent, glow, metallic, roughness, emissive_all)
    normalize_scene(target_h=target_h, anchor_z=anchor_z)

    if wings_col is not None:
        mw = get_material("q_wing", wings_col, roughness=0.45, metallic=0.25)
        mwt = get_material("q_wing_t", accent or wings_col, roughness=0.3, metallic=0.7)
        add_wing("qw_l", side=-1, span=0.62 * target_h, height=0.48 * target_h, loc=(0, 0.08 * target_h, 0.58 * target_h), mat=mw, trim_mat=mwt)
        add_wing("qw_r", side=1, span=0.62 * target_h, height=0.48 * target_h, loc=(0, 0.08 * target_h, 0.58 * target_h), mat=mw, trim_mat=mwt)
    if horns_col is not None:
        mh = get_material("q_horn", horns_col, roughness=0.35, metallic=0.55)
        for sx in (-1, 1):
            add_horn(f"qh_{sx}", length=0.24 * target_h, r_base=0.035 * target_h, curve=0.10 * target_h,
                     loc=(sx * 0.14 * target_h, -0.05 * target_h, 0.85 * target_h), rot=(0, sx * -0.8, 0), mat=mh)
    if halo_col is not None:
        mha = get_material("q_halo", halo_col, roughness=0.15, emission=halo_col, emission_strength=2.3)
        add_torus("q_halo", major_r=0.28 * target_h, minor_r=0.02 * target_h, loc=(0, 0.14 * target_h, 0.82 * target_h), rot=(math.pi / 2, 0, 0), mat=mha)
    if rings_col is not None:
        mr = get_material("q_ring", rings_col, roughness=0.2, metallic=0.75, emission=rings_col, emission_strength=1.5)
        add_torus("q_ring1", major_r=0.38 * target_h, minor_r=0.02 * target_h, loc=(0, 0, 0.52 * target_h + anchor_z), rot=(0.55, 0.25, 0), mat=mr)
        add_torus("q_ring2", major_r=0.32 * target_h, minor_r=0.016 * target_h, loc=(0, 0, 0.52 * target_h + anchor_z), rot=(-0.45, 0.75, 0), mat=mr)
    if blade_col is not None:
        mb = get_material("q_blade", blade_col, roughness=0.15, emission=blade_col, emission_strength=2.2)
        add_blade("q_blade", length=0.75 * target_h, width=0.10 * target_h, thickness=0.025 * target_h,
                  loc=(0.30 * target_h, -0.18 * target_h, 0.35 * target_h), rot=(0.35, 0, 0), mat=mb)

    export_glb(out_key)


CREATURE_SPECS = {
    # Quadrupeds / Beasts / Chimeras
    "spectral_wolf":           ("Wolf.glb",          dict(primary=0x0e7490, accent=0x67e8f9, glow=0x22d3ee, emissive_all=0.45, target_h=0.92)),
    "thunder_wolf":            ("Wolf.glb",          dict(primary=0x312e81, accent=0xfacc15, glow=0xfde047, halo_col=0xfacc15, target_h=0.96)),
    "hell_hound":              ("Husky.glb",         dict(primary=0x450a0a, accent=0xf97316, glow=0xf97316, horns_col=0x1c1917, target_h=0.96)),
    "temporal_hound":          ("Fox.glb",           dict(primary=0x0f766e, accent=0xfbbf24, glow=0x2dd4bf, rings_col=0xfbbf24, target_h=0.92)),
    "war_bear":                ("Bull.glb",          dict(primary=0x573418, accent=0x3b2310, glow=0xfbbf24, target_h=1.08)),
    "quimera_leao":            ("Wolf.glb",          dict(primary=0xb45309, accent=0xf59e0b, glow=0x22c55e, target_h=1.02)),
    "quimera_cabra":           ("Stag.glb",          dict(primary=0x475569, accent=0xe2e8f0, glow=0xa855f7, target_h=1.02)),

    # Drakes / Dragons / Reptiles
    "volcanic_drake":          ("Trex.glb",          dict(primary=0x7f1d1d, accent=0xf97316, glow=0xf97316, wings_col=0x450a0a, target_h=1.18)),
    "chronos_drake":           ("Velociraptor.glb",  dict(primary=0x0e7490, accent=0xfbbf24, glow=0x22d3ee, wings_col=0x164e63, halo_col=0xfbbf24, target_h=1.18)),
    "venom_chimera_boss":      ("Trex.glb",          dict(primary=0x14532d, accent=0x84cc16, glow=0x4ade80, wings_col=0x3b0764, horns_col=0x84cc16, target_h=1.45)),
    "magma_lizard":            ("Stegosaurus.glb",   dict(primary=0x7c2d12, accent=0xf97316, glow=0xfacc15, emissive_all=0.2, target_h=0.95)),

    # Arachnids / Crawlers / Parasites
    "spider":                  ("Spider.glb",        dict(primary=0x1f2937, accent=0x374151, glow=0xef4444, target_h=0.82)),
    "void_crawler":            ("Spider.glb",        dict(primary=0x2e1065, accent=0xa855f7, glow=0xc084fc, emissive_all=0.25, target_h=0.90)),
    "cosmic_parasite":         ("Wasp.glb",          dict(primary=0x4c1d95, accent=0xec4899, glow=0x38bdf8, anchor_z=0.18, target_h=0.95)),

    # Serpents / Worms / Leviathans / Tentacles
    "quimera_serpente":        ("Snake_angry.glb",   dict(primary=0x15803d, accent=0x84cc16, glow=0x4ade80, target_h=0.96)),
    "lava_worm":               ("Snake_angry.glb",   dict(primary=0x7c2d12, accent=0xf97316, glow=0xfacc15, emissive_all=0.3, target_h=1.08)),
    "abyssal_tentacle":        ("Snake.glb",         dict(primary=0x1e1b4b, accent=0x38bdf8, glow=0x22d3ee, target_h=1.02)),
    "void_leviathan_boss":     ("Snake_angry.glb",   dict(primary=0x1e1b4b, accent=0xa855f7, glow=0x38bdf8, wings_col=0x2e1065, halo_col=0xa855f7, target_h=1.48)),
    "cosmic_time_worm_boss":   ("Snake_angry.glb",   dict(primary=0x0f766e, accent=0xfbbf24, glow=0x22d3ee, rings_col=0xfbbf24, target_h=1.50)),

    # Golems / Automatons / Gargoyles / Titan Boss
    "basalt_golem":            ("George.glb",        dict(primary=0x292524, accent=0xf97316, glow=0xf97316, roughness=0.85, target_h=1.18)),
    "obsidian_colossus":       ("George.glb",        dict(primary=0x0f172a, accent=0xa855f7, glow=0xc084fc, metallic=0.6, roughness=0.35, target_h=1.28)),
    "megalith_guardian":       ("Stan.glb",          dict(primary=0x475569, accent=0x38bdf8, glow=0x38bdf8, roughness=0.78, target_h=1.22)),
    "rune_construct":          ("Mike.glb",          dict(primary=0x334155, accent=0x38bdf8, glow=0x60a5fa, metallic=0.55, target_h=1.12)),
    "steam_golem":             ("George.glb",        dict(primary=0x92400e, accent=0xf59e0b, glow=0xfb923c, metallic=0.72, roughness=0.38, target_h=1.18)),
    "gear_automaton":          ("Leela.glb",         dict(primary=0xb45309, accent=0xfbbf24, glow=0x38bdf8, metallic=0.78, roughness=0.32, target_h=1.08)),
    "clockwork_guardian":      ("Stan.glb",          dict(primary=0xd97706, accent=0x1e293b, glow=0x22d3ee, metallic=0.82, halo_col=0xfbbf24, target_h=1.18)),
    "iron_gargoyle":           ("Mike.glb",          dict(primary=0x475569, accent=0x1e293b, glow=0xef4444, metallic=0.65, wings_col=0x334155, target_h=1.12)),
    "forge_titan_boss":        ("George.glb",        dict(primary=0x451a03, accent=0xf97316, glow=0xfef08a, metallic=0.75, horns_col=0xf97316, halo_col=0xf97316, target_h=1.50)),

    # Glitch Cyber Enemies & Bosses
    "glitch_binary_assassin":  ("Enemy_Small-transformed.glb",      dict(primary=0x090d1a, accent=0x06b6d4, glow=0xec4899, metallic=0.7, blade_col=0x06b6d4, target_h=1.02)),
    "glitch_corrupt_drone":    ("Enemy_Flying-transformed.glb",     dict(primary=0x090d1a, accent=0xec4899, glow=0x22d3ee, metallic=0.7, anchor_z=0.22, target_h=0.88)),
    "glitch_dead_pixel":       ("Enemy_ExtraSmall-transformed.glb", dict(primary=0x090d1a, accent=0xa855f7, glow=0x06b6d4, metallic=0.65, anchor_z=0.18, target_h=0.82)),
    "glitch_error_weaver":     ("Enemy_Flying-transformed.glb",     dict(primary=0x1e1b4b, accent=0x38bdf8, glow=0xec4899, rings_col=0xec4899, anchor_z=0.20, target_h=1.02)),
    "glitch_firewall_sentinel":("Enemy_Large-transformed.glb",      dict(primary=0x1c1917, accent=0xf97316, glow=0xef4444, metallic=0.75, target_h=1.15)),
    "glitch_pixel_wraith":     ("Enemy_Flying-transformed.glb",     dict(primary=0x0f172a, accent=0xc084fc, glow=0x22d3ee, anchor_z=0.22, target_h=1.02)),
    "glitch_reboot_terminal":  ("Leela.glb",                        dict(primary=0x090d1a, accent=0x4ade80, glow=0x06b6d4, metallic=0.7, halo_col=0x4ade80, target_h=1.08)),
    "glitch_static_golem":     ("Enemy_Large-transformed.glb",      dict(primary=0x090d1a, accent=0x06b6d4, glow=0xec4899, metallic=0.72, target_h=1.22)),
    "glitch_kage_boss":        ("Enemy_Large-transformed.glb",      dict(primary=0x090d1a, accent=0x06b6d4, glow=0xec4899, metallic=0.78, halo_col=0x06b6d4, blade_col=0xec4899, target_h=1.42)),
    "glitch_architect_boss":   ("Enemy_Large-transformed.glb",      dict(primary=0x090d1a, accent=0x38bdf8, glow=0xf43f5e, metallic=0.8, wings_col=0x0f172a, halo_col=0x38bdf8, target_h=1.50)),

    # Floating Eldritch / Elementals / Blobs / Eyes
    "ember_elemental":         ("Enemy_Flying-transformed.glb",     dict(primary=0xf97316, accent=0xfef08a, glow=0xf97316, emissive_all=0.8, rings_col=0xf97316, anchor_z=0.18, target_h=1.04)),
    "ash_specter":             ("Skull.glb",                        dict(primary=0x64748b, accent=0x334155, glow=0xf97316, halo_col=0xf97316, anchor_z=0.28, target_h=0.82)),
    "living_nightmare":        ("Skull.glb",                        dict(primary=0x1e1b4b, accent=0xec4899, glow=0xa855f7, horns_col=0x3b0764, wings_col=0x1e1b4b, anchor_z=0.24, target_h=0.95)),
    "madness_eye":             ("Enemy_Flying-transformed.glb",     dict(primary=0x4c1d95, accent=0xfbbf24, glow=0xec4899, rings_col=0xfbbf24, anchor_z=0.22, target_h=1.02)),
    "devourer_boss":           ("Enemy_Large-transformed.glb",      dict(primary=0x2e1065, accent=0xec4899, glow=0xc084fc, wings_col=0x1e1b4b, horns_col=0xec4899, rings_col=0xc084fc, target_h=1.48)),
    "void_blob":               ("Frog.glb",                         dict(primary=0x2e1065, accent=0xa855f7, glow=0xc084fc, emissive_all=0.35, target_h=0.82)),
    "miasma_aberration":       ("Crab.glb",                         dict(primary=0x14532d, accent=0x84cc16, glow=0x4ade80, emissive_all=0.25, target_h=0.92)),

    # Crystals & Era Orbs
    "cristal_luz":             ("Crystal1.glb",      dict(primary=0xfef08a, accent=0xffffff, glow=0xfef08a, emissive_all=1.2, rings_col=0xfde047, anchor_z=0.10, target_h=1.02)),
    "cristal_trevas":          ("Crystal2.glb",      dict(primary=0x6d28d9, accent=0xc084fc, glow=0xa855f7, emissive_all=1.0, rings_col=0xc084fc, anchor_z=0.10, target_h=1.02)),
    "orbe_era_abismo":         ("Crystal1.glb",      dict(primary=0x0284c7, accent=0x38bdf8, glow=0x38bdf8, emissive_all=1.1, rings_col=0x38bdf8, anchor_z=0.14, target_h=0.95)),
    "orbe_era_caos":           ("Crystal2.glb",      dict(primary=0xdc2626, accent=0xf97316, glow=0xf97316, emissive_all=1.1, rings_col=0xf97316, anchor_z=0.14, target_h=0.95)),
    "orbe_era_sangue":         ("Crystal2.glb",      dict(primary=0x991b1b, accent=0xef4444, glow=0xef4444, emissive_all=1.0, rings_col=0xef4444, anchor_z=0.14, target_h=0.95)),
    "orbe_era_vazio":          ("Crystal1.glb",      dict(primary=0x6d28d9, accent=0xc084fc, glow=0xc084fc, emissive_all=1.1, rings_col=0xc084fc, anchor_z=0.14, target_h=0.95)),
}


def main():
    print(f"=== Upgrading {len(CREATURE_SPECS)} Non-Humanoid Creatures with Quaternius CC0 Models ===")
    for key, (src, kwargs) in CREATURE_SPECS.items():
        build_creature(key, src, **kwargs)
    print("=== All 51 Non-Humanoid Creatures Complete! ===")


if __name__ == "__main__":
    main()

