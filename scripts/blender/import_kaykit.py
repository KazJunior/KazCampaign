"""
Imports hand-crafted CC0 KayKit 3D models (Adventurers, Skeletons, Dungeon Remastered,
Medieval Hexagon, Halloween Bits) in Blender 5.3, poses them in heroic combat stances,
strips unused animations/weapons for ultra-light web .glb files, applies tasteful
texture color-tinting per class/faction, and exports to public/models/ and public/models/env/.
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
    add_box,
    add_cylinder,
    add_torus,
    add_crystal_prism,
    add_horn,
    add_wing,
)

KAYKIT_ROOT = r"C:\Users\Aluno\.gemini\antigravity\brain\45f2be36-c54c-42e3-aefd-d86df0270bb0\scratch\kaykit"
ADV_CHARS = os.path.join(KAYKIT_ROOT, r"KayKit-Character-Pack-Adventures-1.0\addons\kaykit_character_pack_adventures\Characters\gltf")
ADV_ASSETS = os.path.join(KAYKIT_ROOT, r"KayKit-Character-Pack-Adventures-1.0\addons\kaykit_character_pack_adventures\Assets\gltf")
SKEL_CHARS = os.path.join(KAYKIT_ROOT, r"KayKit-Character-Pack-Skeletons-1.0\addons\kaykit_character_pack_skeletons\Characters\gltf")
SKEL_ASSETS = os.path.join(KAYKIT_ROOT, r"KayKit-Character-Pack-Skeletons-1.0\addons\kaykit_character_pack_skeletons\Assets\gltf")
DUNGEON_DIR = os.path.join(KAYKIT_ROOT, r"KayKit-Dungeon-Remastered-1.0\addons\kaykit_dungeon_remastered\Assets\gltf")
HEX_DECOR = os.path.join(KAYKIT_ROOT, r"KayKit-Medieval-Hexagon-Pack-1.0\addons\kaykit_medieval_hexagon_pack\Assets\gltf\decoration")
HALLOWEEN_DIR = os.path.join(KAYKIT_ROOT, r"KayKit-Halloween-Bits-1.0\addons\kaykit_halloween_bits\Assets\gltf")

OUT_UNITS = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))
OUT_ENV = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "env"))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def tint_all_images(tint_rgb=None, hue_shift=0.0, sat_mult=1.0, val_mult=1.0):
    """Tints packed KayKit textures in-place while preserving hand-painted shading."""
    if tint_rgb is None and hue_shift == 0.0 and sat_mult == 1.0 and val_mult == 1.0:
        return
    import colorsys
    tr, tg, tb = tint_rgb if tint_rgb else (1.0, 1.0, 1.0)
    for img in bpy.data.images:
        if img.size[0] == 0 or img.size[1] == 0:
            continue
        px = list(img.pixels[:])
        n = len(px)
        for i in range(0, n, 4):
            r, g, b, a = px[i], px[i + 1], px[i + 2], px[i + 3]
            if hue_shift != 0.0 or sat_mult != 1.0 or val_mult != 1.0:
                h, s, v = colorsys.rgb_to_hsv(r, g, b)
                h = (h + hue_shift) % 1.0
                s = min(1.0, max(0.0, s * sat_mult))
                v = min(1.0, max(0.0, v * val_mult))
                r, g, b = colorsys.hsv_to_rgb(h, s, v)
            if tint_rgb is not None:
                # Blend softly so painted contrast & metallic highlights survive
                r = min(1.0, r * (0.45 + 0.55 * tr))
                g = min(1.0, g * (0.45 + 0.55 * tg))
                b = min(1.0, b * (0.45 + 0.55 * tb))
            px[i], px[i + 1], px[i + 2], px[i + 3] = r, g, b, a
        img.pixels[:] = px
        img.pack()


def bake_pose_and_strip_rig(pose_name="Idle"):
    """
    Applies a natural RPG combat idle pose from the KayKit rig, bakes the
    deformed meshes into static lightweight geometry, and deletes all 75+
    unused animation clips so the exported .glb is ~150-240 KB instead of 4 MB.
    """
    arm = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
    if arm is not None:
        action = bpy.data.actions.get(pose_name) or bpy.data.actions.get("Idle") or bpy.data.actions.get("Idle_Combat")
        if action is not None:
            if arm.animation_data is None:
                arm.animation_data_create()
            arm.animation_data.action = action
            bpy.context.scene.frame_set(1)
            bpy.context.view_layer.update()

    depsgraph = bpy.context.evaluated_depsgraph_get()
    baked_objs = []
    for obj in list(bpy.data.objects):
        if obj.type != 'MESH':
            continue
        if obj.name.startswith("Icosphere") or obj.hide_viewport:
            bpy.data.objects.remove(obj, do_unlink=True)
            continue
        eval_obj = obj.evaluated_get(depsgraph)
        new_mesh = bpy.data.meshes.new_from_object(eval_obj, preserve_all_data_layers=True, depsgraph=depsgraph)
        new_obj = bpy.data.objects.new(obj.name + "_baked", new_mesh)
        new_obj.matrix_world = eval_obj.matrix_world.copy()
        bpy.context.scene.collection.objects.link(new_obj)
        baked_objs.append(new_obj)
        bpy.data.objects.remove(obj, do_unlink=True)

    # Remove armature, empties, and all actions
    for obj in list(bpy.data.objects):
        if obj not in baked_objs:
            bpy.data.objects.remove(obj, do_unlink=True)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)
    for arm_data in list(bpy.data.armatures):
        bpy.data.armatures.remove(arm_data)

    return baked_objs


def normalize_scene_objects(target_height=1.05, center_xy=True, anchor_z=0.0):
    """Centers objects on XY and scales them cleanly to target_height resting on anchor_z."""
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    if not meshes:
        return
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            min_v.x = min(min_v.x, wc.x)
            min_v.y = min(min_v.y, wc.y)
            min_v.z = min(min_v.z, wc.z)
            max_v.x = max(max_v.x, wc.x)
            max_v.y = max(max_v.y, wc.y)
            max_v.z = max(max_v.z, wc.z)

    h = max(0.001, max_v.z - min_v.z)
    scale = target_height / h
    cx = (min_v.x + max_v.x) * 0.5 if center_xy else 0.0
    cy = (min_v.y + max_v.y) * 0.5 if center_xy else 0.0
    cz = min_v.z

    for o in meshes:
        o.location = Vector(((o.location.x - cx) * scale, (o.location.y - cy) * scale, (o.location.z - cz) * scale + anchor_z))
        o.scale = o.scale * scale


def export_compact_glb(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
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
    size = os.path.getsize(filepath)
    print(f"[KayKit GLB] {os.path.basename(filepath)} ({size:,} bytes)")
    return size


# ===========================================================================
# 1. ENVIRONMENT & BOARD MODELS (Hand-crafted KayKit Dungeon / Hex / Halloween)
# ===========================================================================
def build_kaykit_env():
    print("=== Importing & Optimizing KayKit Board & Environment Props ===")

    def import_and_export_prop(files_and_transforms, out_name, target_h=0.95, tint=None, extra_fn=None):
        clear_scene()
        for fpath, loc, rot, sc in files_and_transforms:
            before = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=fpath)
            added = [o for o in bpy.data.objects if o not in before]
            for o in added:
                if o.parent is None:
                    o.location += Vector(loc)
                    o.rotation_euler = Euler((o.rotation_euler.x + rot[0], o.rotation_euler.y + rot[1], o.rotation_euler.z + rot[2]), 'XYZ')
                    o.scale = Vector((o.scale.x * sc, o.scale.y * sc, o.scale.z * sc))
        # Bake transforms and remove empties
        bpy.context.view_layer.update()
        if tint:
            tint_all_images(**tint)
        if extra_fn:
            extra_fn()
        normalize_scene_objects(target_height=target_h, center_xy=True, anchor_z=0.04)
        export_compact_glb(os.path.join(OUT_ENV, out_name))

    # 1. Tree (Hand-crafted KayKit stylized forest cluster)
    import_and_export_prop(
        [(os.path.join(HEX_DECOR, "nature", "trees_A_large.gltf"), (0, 0, 0), (0, 0, 0), 1.0)],
        "obs_tree.glb",
        target_h=1.25,
    )

    # 2. Rock (Hand-crafted KayKit boulders clustered organically)
    import_and_export_prop(
        [
            (os.path.join(HEX_DECOR, "nature", "rock_single_A.gltf"), (0, 0, 0), (0, 0, 0), 1.0),
            (os.path.join(HEX_DECOR, "nature", "rock_single_B.gltf"), (0.35, -0.20, 0), (0, 0, 1.2), 0.72),
            (os.path.join(HEX_DECOR, "nature", "rock_single_C.gltf"), (-0.30, 0.25, 0), (0, 0, 2.4), 0.65),
        ],
        "obs_rock.glb",
        target_h=0.68,
    )

    # 3. Ruins (Dungeon Remastered rubble + broken column)
    import_and_export_prop(
        [
            (os.path.join(DUNGEON_DIR, "rubble_large.gltf.glb"), (0, 0, 0), (0, 0, 0), 1.0),
            (os.path.join(DUNGEON_DIR, "pillar.gltf.glb"), (-0.55, 0.2, 0), (0.08, 0.12, 0.3), 0.55),
        ],
        "obs_ruins.glb",
        target_h=0.95,
    )

    # 4. Pillar (Dungeon Remastered decorated stone pillar)
    import_and_export_prop(
        [(os.path.join(DUNGEON_DIR, "pillar_decorated.gltf.glb"), (0, 0, 0), (0, 0, 0), 1.0)],
        "obs_pillar.glb",
        target_h=1.22,
    )

    # 5. Wall (Dungeon Remastered stone barrier)
    import_and_export_prop(
        [(os.path.join(DUNGEON_DIR, "barrier.gltf.glb"), (0, 0, 0), (0, 0, 0), 1.0)],
        "obs_wall.glb",
        target_h=0.88,
    )

    # 6. Shrine (Halloween Bits sculpted stone shrine + glowing arcane crystal)
    shrine_file = os.path.join(HALLOWEEN_DIR, "shrine.gltf")
    if os.path.exists(shrine_file):
        import_and_export_prop([(shrine_file, (0, 0, 0), (0, 0, 0), 1.0)], "obs_shrine.glb", target_h=1.18)

    # 7. Tombstone (Halloween Bits gravestone + grave mound)
    import_and_export_prop(
        [
            (os.path.join(HALLOWEEN_DIR, "grave_A.gltf"), (0, 0, 0), (0, 0, 0), 1.0),
            (os.path.join(HALLOWEEN_DIR, "gravestone.gltf"), (0, 0.45, 0), (0, 0, 0), 1.1),
        ],
        "obs_tombstone.glb",
        target_h=0.88,
    )

    # 8. Thorns (Halloween Bits broken iron fence + dead briar)
    import_and_export_prop(
        [(os.path.join(HALLOWEEN_DIR, "fence_broken.gltf"), (0, 0, 0), (0, 0, 0), 1.0)],
        "obs_thorns.glb",
        target_h=0.78,
        tint=dict(tint_rgb=(0.55, 0.35, 0.65)),
    )

    # 9. Note (Dungeon Remastered decorated table with scrolls & candle)
    import_and_export_prop(
        [(os.path.join(DUNGEON_DIR, "table_small_decorated_A.gltf.glb"), (0, 0, 0), (0, 0, 0), 1.0)],
        "obs_note.glb",
        target_h=0.78,
    )

    # 10. Board Corner (Halloween standing lantern / dungeon torch finial)
    import_and_export_prop(
        [(os.path.join(HALLOWEEN_DIR, "lantern_standing.gltf"), (0, 0, 0), (0, 0, 0), 1.0)],
        "board_corner.glb",
        target_h=0.82,
    )

    # 11. Hand-crafted Biome Tiles (using KayKit sculpted floor slabs tinted per biome — NO ugly repetitive cones!)
    tile_specs = [
        ("stone",  os.path.join(DUNGEON_DIR, "floor_tile_small_decorated.gltf.glb"), None),
        ("grass",  os.path.join(DUNGEON_DIR, "floor_tile_small_weeds_A.gltf.glb"),   dict(tint_rgb=(0.42, 0.88, 0.45), sat_mult=1.25)),
        ("dirt",   os.path.join(HALLOWEEN_DIR, "floor_dirt.gltf"),                   dict(tint_rgb=(0.82, 0.62, 0.45))),
        ("sand",   os.path.join(HALLOWEEN_DIR, "floor_dirt.gltf"),                   dict(tint_rgb=(1.0, 0.86, 0.52), val_mult=1.25)),
        ("swamp",  os.path.join(DUNGEON_DIR, "floor_tile_small_weeds_B.gltf.glb"),   dict(tint_rgb=(0.35, 0.62, 0.42), val_mult=0.78)),
        ("void",   os.path.join(DUNGEON_DIR, "floor_tile_small_broken_A.gltf.glb"),  dict(tint_rgb=(0.38, 0.25, 0.65), val_mult=0.55)),
        ("glitch", os.path.join(DUNGEON_DIR, "floor_tile_grate.gltf.glb"),           dict(tint_rgb=(0.22, 0.65, 0.85), val_mult=0.65)),
    ]
    for tname, src_path, tint in tile_specs:
        if not os.path.exists(src_path):
            continue
        clear_scene()
        bpy.ops.import_scene.gltf(filepath=src_path)
        bpy.context.view_layer.update()
        if tint:
            tint_all_images(**tint)
        # Fit tile cleanly to 0.96 x 0.96 footprint, top at Z=0.04
        meshes = [o for o in bpy.data.objects if o.type == 'MESH']
        min_v = Vector((1e9, 1e9, 1e9))
        max_v = Vector((-1e9, -1e9, -1e9))
        for o in meshes:
            for c in o.bound_box:
                wc = o.matrix_world @ Vector(c)
                min_v.x, min_v.y, min_v.z = min(min_v.x, wc.x), min(min_v.y, wc.y), min(min_v.z, wc.z)
                max_v.x, max_v.y, max_v.z = max(max_v.x, wc.x), max(max_v.y, wc.y), max(max_v.z, wc.z)
        w = max(0.001, max(max_v.x - min_v.x, max_v.y - min_v.y))
        h = max(0.001, max_v.z - min_v.z)
        sxy = 0.96 / w
        sz = min(sxy, 0.22 / h)
        cx, cy = (min_v.x + max_v.x) * 0.5, (min_v.y + max_v.y) * 0.5
        top_z = max_v.z
        for o in meshes:
            o.location = Vector(((o.location.x - cx) * sxy, (o.location.y - cy) * sxy, (o.location.z - top_z) * sz + 0.042))
            o.scale = Vector((o.scale.x * sxy, o.scale.y * sxy, o.scale.z * sz))
        export_compact_glb(os.path.join(OUT_ENV, f"tile_{tname}.glb"))


# ===========================================================================
# 2. KAYKIT HERO & MONSTER KITBASHER
# ===========================================================================
ALL_WEAPONS = {
    "1H_Sword", "1H_Sword_Offhand", "2H_Sword", "Badge_Shield", "Rectangle_Shield", "Round_Shield", "Spike_Shield",
    "1H_Axe", "1H_Axe_Offhand", "2H_Axe", "Barbarian_Round_Shield", "Mug",
    "1H_Wand", "2H_Staff", "Spellbook", "Spellbook_open",
    "1H_Crossbow", "2H_Crossbow", "Knife", "Knife_Offhand", "Throwable",
}

BASE_CHAR_PATHS = {
    "knight":       os.path.join(ADV_CHARS, "Knight.glb"),
    "barbarian":    os.path.join(ADV_CHARS, "Barbarian.glb"),
    "mage":         os.path.join(ADV_CHARS, "Mage.glb"),
    "rogue":        os.path.join(ADV_CHARS, "Rogue.glb"),
    "rogue_hooded": os.path.join(ADV_CHARS, "Rogue_Hooded.glb"),
    "skel_warrior": os.path.join(SKEL_CHARS, "Skeleton_Warrior.glb"),
    "skel_rogue":   os.path.join(SKEL_CHARS, "Skeleton_Rogue.glb"),
    "skel_mage":    os.path.join(SKEL_CHARS, "Skeleton_Mage.glb"),
    "skel_minion":  os.path.join(SKEL_CHARS, "Skeleton_Minion.glb"),
}


def build_kaykit_unit(out_key, base_char, keep_weapons=(), pose="Idle", tint=None,
                      target_h=1.05, halo_col=None, horns_col=None, wings_col=None, scale_xyz=(1, 1, 1)):
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=BASE_CHAR_PATHS[base_char])

    keep_set = set(keep_weapons)
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.name in ALL_WEAPONS and o.name not in keep_set:
            bpy.data.objects.remove(o, do_unlink=True)

    bake_pose_and_strip_rig(pose_name=pose)
    if tint:
        tint_all_images(**tint)

    normalize_scene_objects(target_height=target_h, center_xy=True, anchor_z=0.0)

    if scale_xyz != (1, 1, 1):
        for o in bpy.data.objects:
            if o.type == 'MESH':
                o.scale = Vector((o.scale.x * scale_xyz[0], o.scale.y * scale_xyz[1], o.scale.z * scale_xyz[2]))

    # Optional RPG Boss / Class signature VFX accessories (halo, horns, wings)
    if halo_col is not None:
        m_halo = get_material("acc_halo", halo_col, roughness=0.15, emission=halo_col, emission_strength=2.2)
        add_torus("acc_halo", major_r=0.24 * target_h, minor_r=0.018 * target_h, loc=(0, 0.14 * target_h, 0.88 * target_h), rot=(math.pi / 2, 0, 0), mat=m_halo)
    if horns_col is not None:
        m_horn = get_material("acc_horn", horns_col, roughness=0.35, metallic=0.6)
        for sx in (-1, 1):
            add_horn(f"acc_horn_{sx}", length=0.25 * target_h, r_base=0.036 * target_h, curve=0.10 * target_h,
                     loc=(sx * 0.12 * target_h, 0, 0.90 * target_h), rot=(0, sx * -0.85, 0), mat=m_horn)
    if wings_col is not None:
        m_w = get_material("acc_wing", wings_col, roughness=0.45, metallic=0.35)
        m_wt = get_material("acc_wing_t", halo_col or wings_col, roughness=0.25, metallic=0.75)
        add_wing("acc_wl", side=-1, span=0.58 * target_h, height=0.48 * target_h, loc=(0, 0.16 * target_h, 0.62 * target_h), mat=m_w, trim_mat=m_wt)
        add_wing("acc_wr", side=1, span=0.58 * target_h, height=0.48 * target_h, loc=(0, 0.16 * target_h, 0.62 * target_h), mat=m_w, trim_mat=m_wt)

    export_compact_glb(os.path.join(OUT_UNITS, f"{out_key}.glb"))


# All 29 Hero Classes mapped to hand-crafted KayKit Adventurers & Skeletons
KAYKIT_HEROES = {
    "warrior":          ("knight",       ("1H_Sword", "Badge_Shield"),            "Idle",         None, None, None, None),
    "paladin":          ("knight",       ("2H_Sword", "Rectangle_Shield"),        "Idle",         dict(tint_rgb=(1.0, 0.94, 0.72), val_mult=1.25), 0xfde047, None, None),
    "berserker":        ("barbarian",    ("2H_Axe",),                             "2H_Melee_Idle",None, None, None, None),
    "lancer":           ("knight",       ("2H_Sword",),                           "2H_Melee_Idle",dict(tint_rgb=(0.55, 0.85, 1.0)), None, None, None),
    "cavaleiro":        ("knight",       ("1H_Sword", "Round_Shield"),            "Idle",         dict(tint_rgb=(1.0, 0.55, 0.55)), None, None, None),
    "arcane_knight":    ("knight",       ("2H_Sword",),                           "2H_Melee_Idle",dict(tint_rgb=(0.55, 0.65, 1.0), hue_shift=0.12), 0x38bdf8, None, None),
    "void_executioner": ("knight",       ("2H_Sword",),                           "2H_Melee_Idle",dict(tint_rgb=(0.52, 0.35, 0.85), val_mult=0.68), 0xa855f7, None, None),
    "ceifador":         ("skel_rogue",   (),                                      "Idle_Combat",  dict(tint_rgb=(0.65, 0.28, 0.32), val_mult=0.72), 0xef4444, None, None),
    "archer":           ("rogue_hooded", ("2H_Crossbow",),                        "Idle",         dict(tint_rgb=(0.55, 0.95, 0.62)), None, None, None),
    "sniper":           ("rogue",        ("2H_Crossbow",),                        "Idle",         dict(tint_rgb=(0.45, 0.85, 0.82), val_mult=0.88), None, None, None),
    "canhoneiro":       ("barbarian",    ("1H_Axe", "Barbarian_Round_Shield"),    "Idle",         dict(tint_rgb=(1.0, 0.65, 0.42)), None, None, None),
    "assassin":         ("rogue_hooded", ("Knife", "Knife_Offhand"),              "Idle",         dict(tint_rgb=(0.55, 0.45, 0.72), val_mult=0.75), None, None, None),
    "shinobi_ruptura":  ("rogue_hooded", ("Knife", "Knife_Offhand"),              "Idle",         dict(tint_rgb=(0.35, 0.88, 1.0), val_mult=0.82), 0xec4899, None, None),
    "mage":             ("mage",         ("2H_Staff", "Spellbook_open"),          "Idle",         None, None, None, None),
    "ice_mage":         ("mage",         ("2H_Staff",),                           "Idle",         dict(tint_rgb=(0.62, 0.92, 1.0), val_mult=1.18), 0x7dd3fc, None, None),
    "electric_mage":    ("mage",         ("2H_Staff",),                           "Idle",         dict(tint_rgb=(0.95, 0.90, 0.45), val_mult=1.12), 0xfacc15, None, None),
    "wind_mage":        ("mage",         ("1H_Wand", "Spellbook_open"),           "Idle",         dict(tint_rgb=(0.55, 1.0, 0.78), val_mult=1.12), 0x34d399, None, None),
    "rune_mage":        ("mage",         ("2H_Staff", "Spellbook"),               "Idle",         dict(tint_rgb=(0.75, 0.55, 1.0)), 0xc084fc, None, None),
    "omnimage":         ("mage",         ("2H_Staff", "Spellbook_open"),          "Idle",         dict(tint_rgb=(1.0, 0.95, 0.88), val_mult=1.22), 0xfbbf24, None, 0x6d28d9),
    "cleric":           ("mage",         ("2H_Staff", "Spellbook"),               "Idle",         dict(tint_rgb=(1.0, 0.96, 0.82), sat_mult=0.45, val_mult=1.32), 0xfde047, None, None),
    "druid":            ("mage",         ("2H_Staff",),                           "Idle",         dict(tint_rgb=(0.48, 0.92, 0.48)), None, 0x784c2a, None),
    "xama":             ("barbarian",    ("1H_Axe",),                             "Idle",         dict(tint_rgb=(0.45, 0.92, 0.85)), 0x2dd4bf, 0xd97706, None),
    "necromancer":      ("skel_mage",    (),                                      "Idle",         dict(tint_rgb=(0.42, 0.95, 0.65), val_mult=0.82), 0x10b981, None, None),
    "invocador":        ("mage",         ("Spellbook_open", "1H_Wand"),           "Idle",         dict(tint_rgb=(0.82, 0.48, 1.0)), 0xc084fc, None, None),
    "bard":             ("rogue",        ("1H_Crossbow",),                        "Idle",         dict(tint_rgb=(1.0, 0.48, 0.55), val_mult=1.08), None, None, None),
    "cartomante":       ("rogue",        ("Throwable",),                          "Idle",         dict(tint_rgb=(0.85, 0.45, 0.92)), 0xf472b6, None, None),
    "alquimista":       ("rogue_hooded", ("Throwable",),                          "Idle",         dict(tint_rgb=(0.48, 0.95, 0.65)), None, None, None),
    "artifice":         ("knight",       ("1H_Sword",),                           "Idle",         dict(tint_rgb=(1.0, 0.72, 0.42)), 0x38bdf8, None, None),
    "dancarina_tempo":  ("rogue",        ("Knife", "Knife_Offhand"),              "Idle",         dict(tint_rgb=(0.48, 0.95, 1.0), val_mult=1.15), 0x22d3ee, None, None),
}

# Humanoid / Raider / Boss Monsters upgraded to hand-crafted KayKit models
KAYKIT_MONSTERS = {
    # Raiders & Classic Enemies
    "goblin":                  ("skel_minion",  (),                       "Idle_Combat",  dict(tint_rgb=(0.45, 0.95, 0.35), sat_mult=1.35), 0.85, None, None, None, (1.05, 1.05, 0.82)),
    "orc":                     ("barbarian",    ("2H_Axe",),              "2H_Melee_Idle",dict(tint_rgb=(0.42, 0.88, 0.38), val_mult=0.88), 1.12, None, None, None, (1.12, 1.12, 1.0)),
    "kobold_gunner":           ("skel_rogue",   (),                       "Idle_Combat",  dict(tint_rgb=(1.0, 0.55, 0.32)), 0.88, None, None, None, (1.0, 1.0, 0.86)),
    "steppe_hunter":           ("rogue_hooded", ("2H_Crossbow",),         "Idle",         dict(tint_rgb=(0.88, 0.68, 0.42)), 1.05, None, None, None, (1, 1, 1)),
    "berserker_warrior":       ("barbarian",    ("1H_Axe", "1H_Axe_Offhand"), "Idle",     dict(tint_rgb=(0.95, 0.42, 0.38)), 1.12, None, 0xd97706, None, (1.1, 1.1, 1)),
    "thorn_witch":             ("skel_mage",    (),                       "Idle",         dict(tint_rgb=(0.45, 0.85, 0.48), val_mult=0.82), 1.05, None, None, None, (1, 1, 1)),
    "storm_shaman":            ("skel_mage",    (),                       "Idle",         dict(tint_rgb=(0.48, 0.72, 1.0)), 1.08, 0xfacc15, None, None, (1, 1, 1)),
    "dark_mage":               ("skel_mage",    (),                       "Idle",         dict(tint_rgb=(0.68, 0.38, 0.95), val_mult=0.75), 1.05, None, None, None, (1, 1, 1)),
    "pyromancer":              ("mage",         ("2H_Staff",),            "Idle",         dict(tint_rgb=(1.0, 0.45, 0.25)), 1.05, 0xf97316, None, None, (1, 1, 1)),
    "cursed_blacksmith":       ("barbarian",    ("2H_Axe",),              "2H_Melee_Idle",dict(tint_rgb=(0.65, 0.45, 0.40), val_mult=0.72), 1.12, None, None, None, (1.15, 1.15, 1)),
    "fallen_knight":           ("skel_warrior", (),                       "Idle_Combat",  dict(tint_rgb=(0.55, 0.45, 0.52), val_mult=0.72), 1.10, None, None, None, (1, 1, 1)),
    "black_sun_templar":       ("knight",       ("2H_Sword",),            "2H_Melee_Idle",dict(tint_rgb=(0.45, 0.38, 0.32), val_mult=0.62), 1.12, 0xf59e0b, None, None, (1, 1, 1)),
    "doom_inquisitor":         ("skel_mage",    (),                       "Idle_Combat",  dict(tint_rgb=(0.95, 0.32, 0.32), val_mult=0.72), 1.12, 0xef4444, None, None, (1, 1, 1)),
    "chaos_praetorian":        ("knight",       ("1H_Sword", "Spike_Shield"), "Idle",     dict(tint_rgb=(0.82, 0.35, 0.85), val_mult=0.78), 1.14, None, 0xec4899, None, (1, 1, 1)),
    "celestial_slayer":        ("knight",       ("2H_Sword",),            "2H_Melee_Idle",dict(tint_rgb=(1.0, 0.96, 0.82), val_mult=1.22), 1.15, 0xfbbf24, None, 0xf8fafc, (1, 1, 1)),
    "dark_valkyrie":           ("knight",       ("1H_Sword", "Round_Shield"), "Idle",     dict(tint_rgb=(0.52, 0.38, 0.82), val_mult=0.72), 1.14, None, None, 0x3b0764, (1, 1, 1)),
    "fallen_seraph":           ("knight",       ("2H_Sword",),            "2H_Melee_Idle",dict(tint_rgb=(0.62, 0.35, 0.45), val_mult=0.75), 1.18, 0xef4444, None, 0x1e1b4b, (1, 1, 1)),
    "eclipse_herald":          ("skel_mage",    (),                       "Idle",         dict(tint_rgb=(0.45, 0.38, 0.55), val_mult=0.68), 1.12, 0xf97316, None, None, (1, 1, 1)),
    "twilight_reaper":         ("skel_rogue",   (),                       "Idle_Combat",  dict(tint_rgb=(0.55, 0.48, 0.92), val_mult=0.72), 1.12, None, None, None, (1, 1, 1)),
    "rune_blade":              ("rogue",        ("Knife", "Knife_Offhand"), "Idle",       dict(tint_rgb=(0.45, 0.75, 1.0)), 1.08, 0x38bdf8, None, None, (1, 1, 1)),
    "glyph_weaver":            ("mage",         ("Spellbook_open",),      "Idle",         dict(tint_rgb=(0.72, 0.52, 1.0)), 1.08, 0x38bdf8, None, None, (1, 1, 1)),
    "fate_scribe":             ("mage",         ("Spellbook_open", "1H_Wand"), "Idle",    dict(tint_rgb=(0.75, 0.82, 0.95)), 1.08, 0xfbbf24, None, None, (1, 1, 1)),
    "time_weaver":             ("mage",         ("2H_Staff",),            "Idle",         dict(tint_rgb=(0.42, 0.92, 0.95)), 1.08, 0xf59e0b, None, None, (1, 1, 1)),
    "cronos_cultist":          ("skel_mage",    (),                       "Idle",         dict(tint_rgb=(0.42, 0.82, 0.78)), 1.05, None, None, None, (1, 1, 1)),
    "void_cultist":            ("skel_mage",    (),                       "Idle",         dict(tint_rgb=(0.58, 0.32, 0.88), val_mult=0.68), 1.05, None, None, None, (1, 1, 1)),
    "abyssal_siren":           ("mage",         ("2H_Staff",),            "Idle",         dict(tint_rgb=(0.35, 0.82, 0.95)), 1.08, None, None, 0x0e7490, (1, 1, 1)),
    "astral_stalker":          ("rogue_hooded", ("Knife", "Knife_Offhand"), "Idle",       dict(tint_rgb=(0.42, 0.52, 0.95), val_mult=0.75), 1.08, None, None, None, (1, 1, 1)),
    # Bosses upgraded to Grand Hand-Crafted KayKit Overlords
    "valgar_butcher_boss":     ("barbarian",    ("2H_Axe",),              "2H_Melee_Idle",dict(tint_rgb=(0.95, 0.38, 0.32), val_mult=0.82), 1.48, None, 0xd97706, None, (1.18, 1.18, 1.0)),
    "astaroth_boss":           ("knight",       ("2H_Sword",),            "2H_Melee_Idle",dict(tint_rgb=(0.95, 0.32, 0.25), val_mult=0.72), 1.52, 0xf97316, 0xf59e0b, 0x450a0a, (1.12, 1.12, 1.0)),
    "eclipse_knight_boss":     ("knight",       ("2H_Sword", "Spike_Shield"), "Idle",     dict(tint_rgb=(0.38, 0.38, 0.48), val_mult=0.58), 1.50, 0xfbbf24, None, None, (1.1, 1.1, 1.0)),
    "rune_master_boss":        ("mage",         ("2H_Staff", "Spellbook_open"), "Idle",   dict(tint_rgb=(0.45, 0.68, 1.0)), 1.45, 0x38bdf8, None, None, (1.08, 1.08, 1.0)),
    "spectral_harbinger_boss": ("skel_warrior", (),                       "Idle_Combat",  dict(tint_rgb=(0.35, 0.95, 0.68), val_mult=0.78), 1.50, 0x10b981, None, 0x064e3b, (1.1, 1.1, 1.0)),
    "time_phantom_boss":       ("skel_mage",    (),                       "Idle",         dict(tint_rgb=(0.38, 0.92, 1.0)), 1.48, 0xfbbf24, None, None, (1.08, 1.08, 1.0)),
    "cataclysm_avatar":        ("barbarian",    ("2H_Axe",),              "2H_Melee_Idle",dict(tint_rgb=(1.0, 0.48, 0.22), val_mult=0.88), 1.52, 0xf97316, 0xfef08a, 0x7c2d12, (1.15, 1.15, 1.0)),
    "malakor_final_boss":      ("knight",       ("2H_Sword",),            "2H_Melee_Idle",dict(tint_rgb=(0.48, 0.28, 0.72), val_mult=0.58), 1.58, 0xfbbf24, 0xec4899, 0x18181b, (1.16, 1.16, 1.0)),
}


def build_kaykit_special_units():
    # Mimic -> KayKit Dungeon Remastered Gold Chest!
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(DUNGEON_DIR, "chest_gold.glb"))
    bpy.context.view_layer.update()
    normalize_scene_objects(target_height=0.78, center_xy=True, anchor_z=0.0)
    export_compact_glb(os.path.join(OUT_UNITS, "mimic.glb"))

    # Training Dummies -> KayKit Medieval Hexagon Target!
    target_path = os.path.join(HEX_DECOR, "props", "target.gltf")
    if os.path.exists(target_path):
        for key, tint in [
            ("training_dummy", None),
            ("training_dummy_armored", dict(tint_rgb=(0.65, 0.75, 0.90))),
            ("training_dummy_mystic", dict(tint_rgb=(0.75, 0.45, 1.0))),
        ]:
            clear_scene()
            bpy.ops.import_scene.gltf(filepath=target_path)
            bpy.context.view_layer.update()
            if tint:
                tint_all_images(**tint)
            normalize_scene_objects(target_height=0.95, center_xy=True, anchor_z=0.0)
            export_compact_glb(os.path.join(OUT_UNITS, f"{key}.glb"))


def main():
    build_kaykit_env()
    print(f"=== Upgrading {len(KAYKIT_HEROES)} Heroes with Hand-Crafted KayKit Models ===")
    for key, (base_c, weps, pose, tint, halo, horns, wings) in KAYKIT_HEROES.items():
        build_kaykit_unit(key, base_c, keep_weapons=weps, pose=pose, tint=tint,
                          target_h=1.08, halo_col=halo, horns_col=horns, wings_col=wings)

    print(f"=== Upgrading {len(KAYKIT_MONSTERS)} Humanoid Monsters & Bosses with Hand-Crafted KayKit Models ===")
    for key, (base_c, weps, pose, tint, h, halo, horns, wings, sxyz) in KAYKIT_MONSTERS.items():
        build_kaykit_unit(key, base_c, keep_weapons=weps, pose=pose, tint=tint,
                          target_h=h, halo_col=halo, horns_col=horns, wings_col=wings, scale_xyz=sxyz)

    build_kaykit_special_units()
    print("=== All KayKit CC0 Upgrades Complete! ===")


if __name__ == "__main__":
    main()

