"""
Bespoke Boss Sculpt: Cavaleiro do Eclipse Eterno (eclipse_knight_boss.glb)
Stage 45 Mini-Boss — Guardian of the Eternal Eclipse (Duality of Solar Light & Umbral Darkness).
- Asymmetric Split Plate Armor: Right side Ivory-Platinum & Solar Gold; Left side Obsidian & Umbral Violet
- Towering 3D Solar Eclipse Halo behind his back (Black Sun disc + blazing golden corona + violet umbral shards)
- Split Wings: Radiant Solar-Gold Feathered Wing (Right) + Jagged Obsidian-Violet Shadow Wing (Left)
- Crowned Eclipse War-Helm with split solar/umbral visor eyes & golden crescent-eclipse forehead crest
- Right hand: Colossal Solar-Eclipse Greatsword ("Alvorada do Juízo")
- Left hand: Massive Obsidian & Gold Eclipse Tower Shield ("Égide da Penumbra")
- Split Ivory-Gold / Obsidian-Violet sweeping war-cape
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from chibi_sculpt_utils import (
    MODELS_DIR,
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
    add_ribbon,
)

OUT_GLB = os.path.join(MODELS_DIR, "eclipse_knight_boss.glb")
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\3151d50f-6b9a-4e8f-86c9-08df17789699\scratch"


def add_cone(name, r1, r2, height, loc, rot=(0, 0, 0), segs=6, mat=None, smooth=False):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=height)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=smooth)


def build_eclipse_knight():
    clear_scene()

    # Duality Palette: Radiant Ivory + Solar Gold vs Pitch Obsidian + Umbral Violet
    m_ivory   = make_mat("ecl_ivory",   0xEDE9DE, roughness=0.32, metallic=0.42)
    m_gold    = make_mat("ecl_gold",    0xF5B318, roughness=0.22, metallic=0.92)
    m_obs     = make_mat("ecl_obs",     0x12101D, roughness=0.34, metallic=0.78)
    m_silver  = make_mat("ecl_silver",  0x94A3B8, roughness=0.26, metallic=0.88)
    m_cloak_l = make_mat("ecl_cloak_l", 0xF8F4E6, roughness=0.60, metallic=0.08)
    m_cloak_d = make_mat("ecl_cloak_d", 0x1A102B, roughness=0.64, metallic=0.10)
    m_solar   = make_mat("ecl_solar",   0xFDE047, roughness=0.08, metallic=0.10, emission_hex=0xF59E0B, emission_strength=3.6)
    m_void    = make_mat("ecl_void",    0xA855F7, roughness=0.08, metallic=0.10, emission_hex=0x7C3AED, emission_strength=3.6)

    # =========================================================================
    # 1. ECLIPSE BASE & SPLIT ARMORED LEGS (RIGHT = LIGHT, LEFT = DARK)
    # =========================================================================
    add_loft("ecl_base", [
        ring_ellipse((0, 0, 0.00), 0.50, 0.46, 16),
        ring_ellipse((0, 0, 0.05), 0.42, 0.38, 16),
    ], mat=m_obs, smooth=False)
    # Split solar / void crystals anchoring the base
    for sx, mc in ((-1, m_solar), (1, m_void)):
        add_crystal(f"base_cry_{sx}", (sx * 0.40, -0.10, 0.10), scale=(0.042, 0.042, 0.13), rot=(0.1, sx * 0.25, 0), mat=mc)
        add_crystal(f"base_cry2_{sx}", (sx * 0.32, 0.22, 0.08), scale=(0.032, 0.032, 0.09), rot=(-0.15, sx * 0.2, 0), mat=mc)

    for sx in (-1, 1):
        lx = sx * 0.175
        is_light = (sx < 0)
        m_main = m_ivory if is_light else m_obs
        m_tr   = m_gold if is_light else m_silver
        m_gl   = m_solar if is_light else m_void

        add_box(f"sabaton_{sx}", (0.135, 0.22, 0.10), (lx, -0.045, 0.070), bevel=0.016, mat=m_main, smooth=False)
        add_cone(f"toe_{sx}", 0.028, 0.0, 0.08, (lx, -0.175, 0.060), rot=(math.pi * 0.52, 0, 0), segs=5, mat=m_tr)
        add_loft(f"greave_{sx}", [
            ring_ellipse((lx, -0.01, 0.10), 0.082, 0.088, 10),
            ring_ellipse((lx * 1.04, 0.0, 0.33), 0.100, 0.106, 10),
        ], mat=m_main, smooth=False)
        add_box(f"shin_tr_{sx}", (0.032, 0.040, 0.22), (lx, -0.094, 0.23), bevel=0.006, mat=m_tr, smooth=False)
        add_crystal(f"knee_{sx}", (lx, -0.108, 0.36), scale=(0.050, 0.038, 0.085), mat=m_gl)
        add_loft(f"thigh_{sx}", [
            ring_ellipse((lx * 1.02, 0.0, 0.35), 0.096, 0.100, 10),
            ring_ellipse((lx * 0.88, 0.0, 0.56), 0.108, 0.110, 10),
        ], mat=m_main, smooth=False)

    # =========================================================================
    # 2. SPLIT DUALITY CUIRASS, ECLIPSE CHEST SEAL & TABARD
    # =========================================================================
    add_loft("waist", [
        ring_ellipse((0, 0, 0.52), 0.205, 0.178, 12),
        ring_ellipse((0, 0, 0.66), 0.225, 0.190, 12),
    ], mat=m_obs, smooth=False)
    add_box("belt_buckle", (0.13, 0.055, 0.10), (0, -0.198, 0.60), bevel=0.012, mat=m_gold, smooth=False)
    # Split Tabard (Right Ivory-Gold, Left Obsidian-Violet)
    add_ribbon("tabard_R", [(-0.048, -0.195, 0.56), (-0.054, -0.210, 0.36), (-0.050, -0.220, 0.16)], [0.092, 0.105, 0.072], 0.020, mat=m_cloak_l, smooth=False)
    add_ribbon("tabard_L", [( 0.048, -0.195, 0.56), ( 0.054, -0.210, 0.36), ( 0.050, -0.220, 0.16)], [0.092, 0.105, 0.072], 0.020, mat=m_cloak_d, smooth=False)

    # Armored Cuirass with Split Halves (Light Right Plate + Dark Left Plate)
    add_loft("cuirass_core", [
        ring_ellipse((0, 0, 0.64), 0.218, 0.184, 12),
        ring_ellipse((0, 0, 0.86), 0.295, 0.222, 12),
        ring_ellipse((0, 0, 1.04), 0.325, 0.232, 12),
        ring_ellipse((0, 0, 1.13), 0.232, 0.180, 12),
    ], mat=m_obs, smooth=False)
    # Prominent Ivory-Gold Breastplate Overlay on Right (-X) cleanly visible over the torso
    add_box("chest_light_plate", (0.21, 0.25, 0.37), (-0.125, -0.055, 0.88), rot=(0, 0.06, 0), bevel=0.024, mat=m_ivory, smooth=False)
    add_box("chest_dark_plate",  (0.21, 0.25, 0.37), ( 0.125, -0.055, 0.88), rot=(0, -0.06, 0), bevel=0.024, mat=m_obs, smooth=False)
    # Eclipse Emblem in Center of Chest (Black Sun + Gold Ring)
    add_sphere("chest_eclipse", r=0.078, loc=(0, -0.225, 0.90), scale=(1.0, 0.45, 1.0), segs=14, rings=10, mat=m_obs, smooth=False)
    add_ring("chest_corona", (0, -0.232, 0.90), 0.094, 0.016, segs=16, mat=m_solar)

    # Asymmetric Sovereign Pauldrons (Right = Solar Sunburst, Left = Lunar Crescent)
    # Right (-X) Solar Pauldron
    add_box("pauld_R", (0.24, 0.24, 0.16), (-0.36, 0.0, 1.06), rot=(0, 0.28, 0), bevel=0.024, mat=m_ivory, smooth=False)
    add_box("pauld_R_tr", (0.255, 0.255, 0.036), (-0.37, 0.0, 1.11), rot=(0, 0.28, 0), bevel=0.008, mat=m_gold, smooth=False)
    for k in range(3):
        a = -0.35 + k * 0.35
        add_cone(f"sun_ray_p_{k}", 0.028, 0.0, 0.19, (-0.46, math.sin(a) * 0.09, 1.18 + math.cos(a) * 0.04), rot=(a * 0.4, -0.55, 0), segs=4, mat=m_solar)

    # Left (+X) Umbral Pauldron
    add_box("pauld_L", (0.24, 0.24, 0.16), (0.36, 0.0, 1.06), rot=(0, -0.28, 0), bevel=0.024, mat=m_obs, smooth=False)
    add_box("pauld_L_tr", (0.255, 0.255, 0.036), (0.37, 0.0, 1.11), rot=(0, -0.28, 0), bevel=0.008, mat=m_silver, smooth=False)
    add_crystal("moon_spk_1", (0.47, 0.0, 1.22), scale=(0.036, 0.032, 0.13), rot=(0, 0.52, 0), mat=m_void)
    add_crystal("moon_spk_2", (0.43, 0.08, 1.19), scale=(0.028, 0.026, 0.10), rot=(-0.2, 0.38, 0), mat=m_silver)

    # =========================================================================
    # 3. CROWNED ECLIPSE WAR-HELM (SPLIT VISOR + ECLIPSE CREST)
    # =========================================================================
    add_sphere("helm_head", r=0.162, loc=(0, -0.01, 1.25), scale=(0.95, 1.05, 1.10), segs=12, rings=10, mat=m_obs, smooth=False)
    # Right half ivory face-plate
    add_box("helm_light_mask", (0.105, 0.16, 0.22), (-0.068, -0.055, 1.24), rot=(0, 0.06, 0.08), bevel=0.018, mat=m_ivory, smooth=False)
    add_box("helm_dark_mask",  (0.105, 0.16, 0.22), ( 0.068, -0.055, 1.24), rot=(0, -0.06, -0.08), bevel=0.018, mat=m_obs, smooth=False)
    # Split Visor Eyes: Solar Gold Right, Umbral Violet Left!
    add_box("eye_R", (0.065, 0.028, 0.022), (-0.060, -0.168, 1.265), rot=(0, 0.22, 0), bevel=0.004, mat=m_solar, smooth=False)
    add_box("eye_L", (0.065, 0.028, 0.022), ( 0.060, -0.168, 1.265), rot=(0, -0.22, 0), bevel=0.004, mat=m_void, smooth=False)
    # Iconic Eclipse Forehead Crest: Golden Sun Crown + Curved Crescent Horns
    add_ring("helm_eclipse_ring", (0, -0.155, 1.44), 0.082, 0.015, segs=16, mat=m_gold)
    add_sphere("helm_eclipse_disc", r=0.064, loc=(0, -0.155, 1.44), scale=(1.0, 0.35, 1.0), segs=12, rings=8, mat=m_obs, smooth=False)
    for sx, mc in ((-1, m_gold), (1, m_silver)):
        add_tube(f"helm_wing_{sx}", [(sx * 0.12, -0.02, 1.33), (sx * 0.24, 0.04, 1.44), (sx * 0.30, 0.08, 1.56)], [0.036, 0.028, 0.008], mat=mc, n=6, smooth=False)

    # =========================================================================
    # 4. TOWERING 3D SOLAR ECLIPSE HALO + ASYMMETRIC LIGHT & SHADOW WINGS
    # =========================================================================
    # Grand 3D Eclipse Disc & Corona Ring floating behind his shoulders (+Y)
    add_sphere("back_black_sun", r=0.34, loc=(0, 0.26, 1.28), scale=(1.0, 0.12, 1.0), segs=20, rings=10, mat=m_obs, smooth=False)
    add_ring("back_corona_ring", (0, 0.26, 1.28), 0.38, 0.026, segs=24, mat=m_solar)
    for k in range(10):
        a = k * math.pi * 2.0 / 10.0
        is_right = math.cos(a) < 0
        rx = math.cos(a) * 0.45
        rz = 1.28 + math.sin(a) * 0.45
        add_cone(
            f"ecl_flare_{k}", 0.028, 0.0, 0.16 if k % 2 == 0 else 0.11,
            (rx, 0.26, rz), rot=(0, math.pi * 0.5 - a, 0), segs=4,
            mat=m_solar if is_right else m_void,
        )

    # Right Wing (-X): Radiant Solar-Gold Feathered Angelic Wing
    for tier, (dz, span, w) in enumerate([(0.16, 0.86, 0.14), (0.04, 0.72, 0.12), (-0.08, 0.56, 0.10)]):
        add_ribbon(
            f"wing_light_{tier}",
            [(-0.16, 0.22, 1.06 + dz), (-0.16 - span * 0.55, 0.32, 1.18 + dz), (-0.16 - span, 0.22, 1.08 + dz)],
            [w * 0.7, w, w * 0.25], 0.018, mat=m_solar if tier == 0 else m_gold, smooth=False,
        )

    # Left Wing (+X): Jagged Obsidian & Void-Violet Shadow Wing
    add_tube("wing_dark_spar", [(0.16, 0.22, 1.08), (0.52, 0.34, 1.42), (0.90, 0.28, 1.50), (1.02, 0.16, 1.22)], [0.036, 0.030, 0.022, 0.008], mat=m_obs, n=6, smooth=False)
    for tier, (dz, span, w) in enumerate([(0.12, 0.82, 0.18), (-0.06, 0.62, 0.14)]):
        add_ribbon(
            f"wing_dark_{tier}",
            [(0.18, 0.23, 1.02 + dz), (0.18 + span * 0.55, 0.33, 1.16 + dz), (0.18 + span, 0.22, 1.00 + dz)],
            [w * 0.7, w, w * 0.20], 0.016, mat=m_void if tier == 0 else m_obs, smooth=False,
        )

    # Split Flowing War-Cape (Right Ivory-Gold, Left Obsidian-Violet)
    add_ribbon("cape_R", [(-0.10, 0.20, 1.02), (-0.14, 0.30, 0.62), (-0.18, 0.38, 0.14)], [0.22, 0.28, 0.26], 0.022, mat=m_cloak_l, smooth=False)
    add_ribbon("cape_L", [( 0.10, 0.20, 1.02), ( 0.14, 0.30, 0.62), ( 0.18, 0.38, 0.14)], [0.22, 0.28, 0.26], 0.022, mat=m_cloak_d, smooth=False)

    # =========================================================================
    # 5. ARMS, SOLAR ECLIPSE GREATSWORD (RIGHT) & ECLIPSE TOWER SHIELD (LEFT)
    # =========================================================================
    # Right Arm (Light) -> Colossal Solar Greatsword "Alvorada do Juízo"
    r_hand = Vector((-0.42, -0.22, 0.78))
    add_tube("arm_R", [(-0.31, 0.0, 1.00), (-0.40, -0.09, 0.88), (-0.42, -0.19, 0.79)], [0.088, 0.078, 0.068], mat=m_ivory, n=8, smooth=False)
    add_sphere("gaunt_R", r=0.072, loc=r_hand, segs=10, rings=8, mat=m_gold, smooth=False)

    sd = Vector((-0.20, -0.45, 0.87)).normalized()
    s_side = sd.cross(Vector((1, 0, 0))).normalized()
    add_tube("sw_hilt", [r_hand - sd * 0.24, r_hand + sd * 0.14], [0.026, 0.030], mat=m_obs, n=8, smooth=False)
    add_crystal("sw_pom", r_hand - sd * 0.28, scale=(0.044, 0.044, 0.065), mat=m_solar)
    add_tube("sw_guard", [r_hand + sd * 0.16 - s_side * 0.24, r_hand + sd * 0.16 + s_side * 0.24], [0.032, 0.032], mat=m_gold, n=8, smooth=False)
    add_crystal("sw_guard_gem", r_hand + sd * 0.17, scale=(0.048, 0.048, 0.060), mat=m_solar)
    add_tube("sw_blade", [r_hand + sd * 0.18, r_hand + sd * 0.92, r_hand + sd * 1.38], [0.078, 0.064, 0.008], mat=m_gold, n=4, smooth=False)
    add_tube("sw_blade_core", [r_hand + sd * 0.22, r_hand + sd * 0.94, r_hand + sd * 1.32], [0.042, 0.032, 0.006], mat=m_solar, n=4, smooth=False)

    # Left Arm (Dark) -> Massive Obsidian & Gold Eclipse Tower Shield "Égide da Penumbra"
    l_hand = Vector((0.42, -0.22, 0.78))
    add_tube("arm_L", [(0.31, 0.0, 1.00), (0.40, -0.09, 0.88), (0.42, -0.19, 0.79)], [0.088, 0.078, 0.068], mat=m_obs, n=8, smooth=False)
    add_sphere("gaunt_L", r=0.072, loc=l_hand, segs=10, rings=8, mat=m_silver, smooth=False)

    sh_c = l_hand + Vector((0.06, -0.12, -0.02))
    add_box("shield_body", (0.34, 0.055, 0.68), sh_c, rot=(0.08, 0.0, -0.45), bevel=0.022, mat=m_obs, smooth=False)
    add_box("shield_rim",  (0.37, 0.035, 0.71), sh_c + Vector((-0.01, 0.01, 0)), rot=(0.08, 0.0, -0.45), bevel=0.016, mat=m_gold, smooth=False)
    add_ring("shield_ecl_ring", sh_c + Vector((0.02, -0.042, 0.04)), 0.110, 0.016, segs=16, rot=(0.08, 0.0, -0.45), mat=m_gold)
    add_crystal("shield_void_gem", sh_c + Vector((0.025, -0.05, 0.04)), scale=(0.048, 0.032, 0.085), rot=(0.08, 0.0, -0.45), mat=m_void)

    # =========================================================================
    # NORMALIZE TO BOSS SCALE (target_h = 1.62) & EXPORT GLB + PREVIEWS
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
            mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    sc = 1.62 / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * sc, (o.location.y - cy) * sc, (o.location.z - mn.z) * sc))
        o.scale = o.scale * sc
    bpy.context.view_layer.update()

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=False,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
    )
    tri_count = sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons)
    print(f"[BOSS GLB] eclipse_knight_boss.glb ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 800
    scene.render.resolution_y = 720
    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.014, 0.030, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-2.4, -4.0, 3.6), 340, (1.0, 0.96, 0.88), (0.85, 0.0, -0.48))
    add_light("rim", "AREA", (2.8, 2.8, 3.2), 260, (0.75, 0.45, 1.0), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.4, -2.6, 1.6), 120, (0.95, 0.92, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 45
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    for tag, cam_loc in [
        ("front34", Vector((0.95, -3.55, 1.35))),
        ("back",    Vector((0.95,  3.55, 1.45))),
    ]:
        cam.location = cam_loc
        cam.rotation_euler = (Vector((0, 0, 0.80)) - cam_loc).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(PREVIEW_DIR, f"preview_eclipse_knight_{tag}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build_eclipse_knight()

