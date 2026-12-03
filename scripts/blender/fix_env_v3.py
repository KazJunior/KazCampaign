"""
Targeted environment fix (v3):
- Replaces tile_stone.glb (which had tiny candles on every tile!) with clean
  undecorated floor_tile_small.gltf.glb tinted visible slate-stone.
- Replaces tile_swamp.glb and tile_void.glb with clean undecorated slabs.
- Replaces obs_rock.glb with single centered rock_single_A.gltf (no stray satellite rocks!).
- Replaces obs_ruins.glb with single centered rubble_large.gltf.glb fitting strictly in 1 tile.
"""
import os
import sys
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from import_kaykit import (
    clear_scene,
    tint_all_images,
    export_compact_glb,
    DUNGEON_DIR,
    HEX_DECOR,
    HALLOWEEN_DIR,
)

STAGE_ENV = r"C:\Users\Aluno\.gemini\antigravity\brain\45f2be36-c54c-42e3-aefd-d86df0270bb0\scratch\fix_env_v3"


def fit_tile(src_path, out_name, tint=None):
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=src_path)
    bpy.context.view_layer.update()
    if tint:
        tint_all_images(**tint)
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
    export_compact_glb(os.path.join(STAGE_ENV, out_name))


def fit_prop(src_path, out_name, max_w=0.78, max_h=0.88):
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=src_path)
    bpy.context.view_layer.update()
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
    s = min(max_w / w, max_h / h)
    cx, cy, cz = (min_v.x + max_v.x) * 0.5, (min_v.y + max_v.y) * 0.5, min_v.z
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * s, (o.location.y - cy) * s, (o.location.z - cz) * s + 0.04))
        o.scale = o.scale * s
    export_compact_glb(os.path.join(STAGE_ENV, out_name))


def main():
    # Clean tiles (ZERO candles / ZERO repetitive clutter!)
    fit_tile(os.path.join(DUNGEON_DIR, "floor_tile_small.gltf.glb"), "tile_stone.glb", dict(tint_rgb=(0.68, 0.75, 0.88), val_mult=1.35))
    fit_tile(os.path.join(HALLOWEEN_DIR, "floor_dirt.gltf"), "tile_swamp.glb", dict(tint_rgb=(0.25, 0.52, 0.34), val_mult=0.72))
    fit_tile(os.path.join(DUNGEON_DIR, "floor_tile_small.gltf.glb"), "tile_void.glb", dict(tint_rgb=(0.38, 0.28, 0.65), val_mult=0.70))

    # Single-tile strictly bounded rock & ruins (no stray satellite meshes!)
    fit_prop(os.path.join(HEX_DECOR, "nature", "rock_single_A.gltf"), "obs_rock.glb", max_w=0.76, max_h=0.62)
    fit_prop(os.path.join(DUNGEON_DIR, "rubble_large.gltf.glb"), "obs_ruins.glb", max_w=0.80, max_h=0.78)
    print("=== Env Fix v3 Complete! ===")


if __name__ == "__main__":
    main()

