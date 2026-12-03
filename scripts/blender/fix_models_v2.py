"""
Targeted polish pass (v2):
- Fixes goblin & kobold_gunner (uses Rogue + pointed ears/horns instead of Skeleton!)
- Fixes living casters (thorn_witch, storm_shaman, dark_mage, cronos_cultist,
  void_cultist, eclipse_herald, doom_inquisitor) to use Mage/Rogue_Hooded instead of Skeletons.
- Fixes obs_tree.glb to use single-tile tree_single_A.gltf (no overflow into adjacent tiles).
- Fixes tile_grass.glb to rich dark forest-green natural ground (no pale stone/weed stamp).
Exports to staging folder first, then caller copies in one burst.
"""
import math
import os
import sys
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from blender_utils import get_material, add_cone, add_horn, add_torus
from import_kaykit import (
    clear_scene,
    tint_all_images,
    bake_pose_and_strip_rig,
    normalize_scene_objects,
    export_compact_glb,
    ALL_WEAPONS,
    BASE_CHAR_PATHS,
    HEX_DECOR,
    HALLOWEEN_DIR,
)

STAGE_UNITS = r"C:\Users\Aluno\.gemini\antigravity\brain\45f2be36-c54c-42e3-aefd-d86df0270bb0\scratch\fix_units"
STAGE_ENV = r"C:\Users\Aluno\.gemini\antigravity\brain\45f2be36-c54c-42e3-aefd-d86df0270bb0\scratch\fix_env"


def build_fixed_unit(out_key, base_char, keep_weapons, pose="Idle", tint=None,
                     target_h=1.05, goblin_ears=False, kobold_horns=False, halo_col=None, scale_xyz=(1, 1, 1)):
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

    if goblin_ears:
        m_ear = get_material("goblin_ear", 0x4d7c0f, roughness=0.72)
        for sx in (-1, 1):
            add_cone(
                f"gob_ear_{sx}",
                r=0.055 * target_h,
                depth=0.22 * target_h,
                verts=6,
                loc=(sx * 0.22 * target_h, 0.0, 0.64 * target_h),
                rot=(0.0, sx * -1.28, sx * 0.15),
                mat=m_ear,
            )
    if kobold_horns:
        m_kh = get_material("kobold_horn", 0xd97706, roughness=0.45)
        for sx in (-1, 1):
            add_horn(
                f"kob_horn_{sx}",
                length=0.18 * target_h,
                r_base=0.03 * target_h,
                curve=0.07 * target_h,
                loc=(sx * 0.10 * target_h, 0.02 * target_h, 0.74 * target_h),
                rot=(-0.4, sx * -0.55, 0),
                mat=m_kh,
            )
    if halo_col is not None:
        m_halo = get_material("acc_halo", halo_col, roughness=0.15, emission=halo_col, emission_strength=2.0)
        add_torus("acc_halo", major_r=0.22 * target_h, minor_r=0.016 * target_h, loc=(0, 0.14 * target_h, 0.86 * target_h), rot=(math.pi / 2, 0, 0), mat=m_halo)

    export_compact_glb(os.path.join(STAGE_UNITS, f"{out_key}.glb"))


def main():
    # 1. Fix obs_tree.glb -> single lush KayKit tree fitting cleanly inside 1 tile!
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(HEX_DECOR, "nature", "tree_single_A.gltf"))
    bpy.context.view_layer.update()
    # Normalize and clamp width to <= 0.85 so it never overlaps adjacent tiles
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            min_v.x, min_v.y, min_v.z = min(min_v.x, wc.x), min(min_v.y, wc.y), min(min_v.z, wc.z)
            max_v.x, max_v.y, max_v.z = max(max_v.x, wc.x), max(max_v.y, wc.y), max(max_v.z, wc.z)
    h = max(0.001, max_v.z - min_v.z)
    w = max(0.001, max(max_v.x - min_v.x, max_v.y - min_v.y))
    scale = min(1.18 / h, 0.84 / w)
    cx, cy, cz = (min_v.x + max_v.x) * 0.5, (min_v.y + max_v.y) * 0.5, min_v.z
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * scale, (o.location.y - cy) * scale, (o.location.z - cz) * scale + 0.04))
        o.scale = o.scale * scale
    export_compact_glb(os.path.join(STAGE_ENV, "obs_tree.glb"))

    # 2. Fix tile_grass.glb -> rich deep forest green natural slab (no pale dungeon weeds stamp)
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(HALLOWEEN_DIR, "floor_dirt.gltf"))
    bpy.context.view_layer.update()
    tint_all_images(tint_rgb=(0.24, 0.72, 0.28), sat_mult=1.35, val_mult=0.72)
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
    cx, cy, top_z = (min_v.x + max_v.x) * 0.5, (min_v.y + max_v.y) * 0.5, max_v.z
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * sxy, (o.location.y - cy) * sxy, (o.location.z - top_z) * sz + 0.042))
        o.scale = Vector((o.scale.x * sxy, o.scale.y * sxy, o.scale.z * sz))
    export_compact_glb(os.path.join(STAGE_ENV, "tile_grass.glb"))

    # 3. Fix Goblin, Kobold Gunner, and Living Casters (NO skeletons for living beings!)
    fixes = [
        ("goblin",          "rogue",        ("Knife",),                      "Idle", dict(tint_rgb=(0.35, 0.92, 0.28), sat_mult=1.30, val_mult=0.80), 0.84, True,  False, None,     (1.06, 1.06, 0.80)),
        ("kobold_gunner",   "rogue",        ("1H_Crossbow",),                "Idle", dict(tint_rgb=(0.95, 0.45, 0.22), sat_mult=1.20, val_mult=0.85), 0.86, False, True,  None,     (1.04, 1.04, 0.84)),
        ("thorn_witch",     "mage",         ("2H_Staff",),                   "Idle", dict(tint_rgb=(0.35, 0.78, 0.38), val_mult=0.72),                  1.05, False, False, None,     (1, 1, 1)),
        ("storm_shaman",    "mage",         ("2H_Staff",),                   "Idle", dict(tint_rgb=(0.38, 0.65, 0.95), val_mult=0.82),                  1.08, False, False, 0xfacc15, (1, 1, 1)),
        ("dark_mage",       "mage",         ("2H_Staff", "Spellbook_open"),  "Idle", dict(tint_rgb=(0.55, 0.28, 0.85), val_mult=0.62),                  1.05, False, False, None,     (1, 1, 1)),
        ("cronos_cultist",  "rogue_hooded", ("1H_Crossbow",),                "Idle", dict(tint_rgb=(0.32, 0.78, 0.75), val_mult=0.75),                  1.05, False, False, None,     (1, 1, 1)),
        ("void_cultist",    "rogue_hooded", ("Knife",),                      "Idle", dict(tint_rgb=(0.48, 0.25, 0.78), val_mult=0.58),                  1.05, False, False, None,     (1, 1, 1)),
        ("eclipse_herald",  "mage",         ("2H_Staff",),                   "Idle", dict(tint_rgb=(0.38, 0.32, 0.48), val_mult=0.60),                  1.12, False, False, 0xf97316, (1, 1, 1)),
        ("doom_inquisitor", "rogue_hooded", ("Knife", "Knife_Offhand"),      "Idle", dict(tint_rgb=(0.88, 0.25, 0.25), val_mult=0.65),                  1.12, False, False, 0xef4444, (1, 1, 1)),
    ]
    for args in fixes:
        build_fixed_unit(*args)

    print("=== Targeted Polish v2 Complete! ===")


if __name__ == "__main__":
    main()

