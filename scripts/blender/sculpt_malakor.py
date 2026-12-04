"""
Bespoke Ultimate Final Boss Sculpt: Malakor, O Fim de Todas as Eras (malakor_final_boss.glb)
Stage 50 Final Boss (30,000 HP, 4 Eras) — Apocalyptic God-Emperor of the End of All Eras.
- Levitating above a shattered obsidian & molten-gold clockwork rift vortex
- Pitch-black Void Obsidian + Apocalyptic Crimson + Molten Imperial Gold god-armor
- Exposed Supernova Star Chest Core caged by orbiting celestial gold rings
- 6-Winged Seraph-Demon Silhouette (2 colossal crimson-flame wings + 2 molten-gold blade wings + 2 void wings)
- Shattered Cosmic Clockwork Halo + THE 4 ORBS OF THE ERAS (Ember, Blood, Void, Astral) orbiting behind him
- God-Emperor Apocalyptic Crown + Massive Swept Obsidian Horns + Blazing Supernova Visor
- Right hand: Colossal "Foice do Fim das Eras" (Apocalyptic Crescent Halberd-Scythe with Hourglass finial)
- Left hand: Sovereign Claw trailing blazing "Correntes do Eclipse" (Chains of Fate)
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

OUT_GLB = os.path.join(MODELS_DIR, "malakor_final_boss.glb")
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\3151d50f-6b9a-4e8f-86c9-08df17789699\scratch"


def add_cone(name, r1, r2, height, loc, rot=(0, 0, 0), segs=6, mat=None, smooth=False):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=height)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=smooth)


def build_malakor():
    clear_scene()

    # Apocalyptic Final Boss Palette: Void Obsidian + Imperial Crimson + Molten Gold + 4 Era Orbs
    m_obs      = make_mat("mal_obsidian", 0x0D0B12, roughness=0.30, metallic=0.80)
    m_plate    = make_mat("mal_plate",    0x1F121A, roughness=0.36, metallic=0.72)
    m_crimson  = make_mat("mal_crimson",  0x991B1B, roughness=0.42, metallic=0.28)
    m_gold     = make_mat("mal_gold",     0xF5B318, roughness=0.20, metallic=0.94)
    m_nova     = make_mat("mal_nova",     0xEF4444, roughness=0.06, metallic=0.10, emission_hex=0xDC2626, emission_strength=4.0)
    m_solar    = make_mat("mal_solar",    0xFEF08A, roughness=0.06, metallic=0.10, emission_hex=0xF59E0B, emission_strength=3.8)
    # 4 Era Orb Materials
    m_era1     = make_mat("mal_era1_ember", 0xFB923C, roughness=0.08, emission_hex=0xF97316, emission_strength=3.8)
    m_era2     = make_mat("mal_era2_blood", 0xFB7185, roughness=0.08, emission_hex=0xE11D48, emission_strength=3.8)
    m_era3     = make_mat("mal_era3_void",  0xC084FC, roughness=0.08, emission_hex=0x9333EA, emission_strength=3.8)
    m_era4     = make_mat("mal_era4_chaos", 0x67E8F9, roughness=0.08, emission_hex=0x06B6D4, emission_strength=3.8)

    # =========================================================================
    # 1. SHATTERED CLOCKWORK & RIFT VORTEX BASE + LEVITATING GOD-ROBES
    # =========================================================================
    add_loft("vortex_base", [
        ring_ellipse((0, 0, 0.00), 0.62, 0.58, 18, wave_amp=0.08, wave_freq=6),
        ring_ellipse((0, 0, 0.07), 0.48, 0.44, 18, wave_amp=0.06, wave_freq=6),
    ], mat=m_obs, smooth=False)
    # Flat horizontal golden clockwork ring sitting cleanly on top of the vortex base
    add_loft("base_clock_ring", [
        ring_ellipse((0, 0, 0.068), 0.48, 0.44, 24),
        ring_ellipse((0, 0, 0.088), 0.45, 0.41, 24),
    ], mat=m_gold, cap_start=False, cap_end=False, smooth=False)
    for k in range(8):
        a = k * math.pi / 4.0
        add_box(f"gear_tooth_{k}", (0.065, 0.055, 0.032), (math.cos(a) * 0.50, math.sin(a) * 0.46, 0.075), rot=(0, 0, a), bevel=0.005, mat=m_gold, smooth=False)
        if k % 2 == 0:
            add_crystal(f"base_spike_{k}", (math.cos(a) * 0.44, math.sin(a) * 0.40, 0.14), scale=(0.038, 0.038, 0.14), rot=(math.sin(a) * 0.2, -math.cos(a) * 0.2, a), mat=m_nova)

    # Levitating Armored Greaves & Sweeping Tattered Lower God-Robes (floating slightly above base!)
    add_loft("lower_robe", [
        ring_ellipse((0, 0, 0.14), 0.34, 0.30, 14, wave_amp=0.10, wave_freq=7),
        ring_ellipse((0, 0, 0.42), 0.26, 0.23, 14, wave_amp=0.05, wave_freq=7),
        ring_ellipse((0, 0, 0.66), 0.22, 0.19, 14),
    ], mat=m_plate, smooth=False)
    for sx in (-1, 1):
        lx = sx * 0.165
        add_loft(f"greave_{sx}", [
            ring_ellipse((lx, -0.04, 0.18), 0.078, 0.084, 10),
            ring_ellipse((lx, -0.02, 0.52), 0.098, 0.104, 10),
        ], mat=m_obs, smooth=False)
        add_crystal(f"knee_{sx}", (lx, -0.11, 0.46), scale=(0.048, 0.036, 0.095), mat=m_gold)

    # Imperial Crimson & Molten-Gold Front War-Tabard
    add_ribbon("front_tabard", [(0, -0.20, 0.64), (0, -0.24, 0.40), (0, -0.27, 0.16)], [0.18, 0.22, 0.12], 0.022, mat=m_crimson, smooth=False)
    add_ribbon("front_tabard_gold", [(0, -0.214, 0.62), (0, -0.254, 0.40), (0, -0.284, 0.19)], [0.045, 0.045, 0.020], 0.012, mat=m_gold, smooth=False)

    # =========================================================================
    # 2. GOD-EMPEROR TORSO, SUPERNOVA STAR CORE & CATHEDRAL PAULDRONS
    # =========================================================================
    add_box("belt_buckle", (0.16, 0.068, 0.12), (0, -0.21, 0.68), bevel=0.014, mat=m_gold, smooth=False)
    add_crystal("belt_gem", (0, -0.25, 0.68), scale=(0.036, 0.024, 0.054), mat=m_nova)

    add_loft("cuirass", [
        ring_ellipse((0, 0, 0.68), 0.230, 0.195, 12),
        ring_ellipse((0, 0, 0.94), 0.335, 0.245, 12),
        ring_ellipse((0, 0, 1.14), 0.375, 0.260, 12),
        ring_ellipse((0, 0, 1.24), 0.255, 0.200, 12),
    ], mat=m_obs, smooth=False)

    # Blazing Supernova Chest Core caged in Golden Celestial Gyro-Rings!
    add_sphere("supernova_core", r=0.102, loc=(0, -0.235, 0.98), scale=(1.0, 0.68, 1.12), segs=14, rings=10, mat=m_solar, smooth=False)
    add_ring("core_ring_1", (0, -0.252, 0.98), 0.128, 0.018, segs=16, rot=(0.2, 0.3, 0), mat=m_gold)
    add_ring("core_ring_2", (0, -0.252, 0.98), 0.148, 0.014, segs=16, rot=(-0.3, -0.4, 0.4), mat=m_nova)

    # Towering Layered Imperial Pauldrons with Molten-Gold Spires
    for sx in (-1, 1):
        px = sx * 0.42
        add_box(f"pauld_lo_{sx}", (0.28, 0.28, 0.18), (px, 0.0, 1.10), rot=(0, sx * -0.26, 0), bevel=0.024, mat=m_plate, smooth=False)
        add_box(f"pauld_hi_{sx}", (0.30, 0.26, 0.16), (px * 1.04, 0.0, 1.22), rot=(0, sx * -0.38, 0), bevel=0.024, mat=m_obs, smooth=False)
        add_box(f"pauld_gold_{sx}", (0.315, 0.275, 0.042), (px * 1.05, 0.0, 1.26), rot=(0, sx * -0.38, 0), bevel=0.008, mat=m_gold, smooth=False)
        add_cone(f"pauld_spire_{sx}", 0.052, 0.0, 0.34, (sx * 0.56, 0.0, 1.38), rot=(0, sx * 0.44, 0), segs=5, mat=m_gold)
        add_crystal(f"pauld_gem_{sx}", (sx * 0.45, -0.13, 1.18), scale=(0.038, 0.028, 0.072), mat=m_nova)

    # =========================================================================
    # 3. GOD-EMPEROR HELM, TRI-TIERED APOCALYPTIC CROWN & SWEPT HORNS
    # =========================================================================
    add_sphere("helm_head", r=0.172, loc=(0, -0.01, 1.36), scale=(0.94, 1.06, 1.14), segs=12, rings=10, mat=m_obs, smooth=False)
    add_box("helm_jaw", (0.19, 0.19, 0.13), (0, -0.06, 1.27), bevel=0.022, mat=m_gold, smooth=False)
    # Blazing Supernova Visor Slit + Forehead Star
    add_box("visor_slit", (0.185, 0.032, 0.028), (0, -0.176, 1.375), bevel=0.004, mat=m_nova, smooth=False)
    add_crystal("forehead_star", (0, -0.184, 1.44), scale=(0.024, 0.018, 0.048), mat=m_solar)

    # Tri-Tiered Apocalyptic God-Emperor Crown (7 Gold Spires)
    add_loft("crown_band", [
        ring_ellipse((0, -0.01, 1.465), 0.185, 0.195, 16),
        ring_ellipse((0, -0.01, 1.515), 0.196, 0.206, 16),
    ], mat=m_gold, cap_start=False, cap_end=False, smooth=False)
    for k, (ang, h_sp) in enumerate([(-1.2, 0.16), (-0.8, 0.22), (-0.4, 0.26), (0.0, 0.36), (0.4, 0.26), (0.8, 0.22), (1.2, 0.16)]):
        cx = math.sin(ang) * 0.19
        cy = -math.cos(ang) * 0.20 - 0.01
        add_cone(f"crown_sp_{k}", 0.026, 0.0, h_sp, (cx, cy, 1.51 + h_sp * 0.45), rot=(-0.18 * math.cos(ang), 0.18 * math.sin(ang), 0), segs=4, mat=m_gold if k % 2 == 0 else m_nova)

    # Massive Swept Apocalyptic Obsidian Horns
    for sx in (-1, 1):
        add_tube(
            f"horn_main_{sx}",
            [(sx * 0.15, 0.02, 1.44), (sx * 0.34, 0.08, 1.58), (sx * 0.48, 0.04, 1.78), (sx * 0.42, -0.08, 1.98)],
            [0.058, 0.046, 0.030, 0.008], mat=m_obs, n=8, smooth=False,
        )
        add_ring(f"horn_band_{sx}", (sx * 0.34, 0.08, 1.58), 0.052, 0.012, segs=10, rot=(0.4, sx * 0.6, 0), mat=m_gold)

    # =========================================================================
    # 4. 6-WINGED SERAPH-DEMON WINGS + SHATTERED CLOCKWORK HALO + 4 ERA ORBS!
    # =========================================================================
    # Shattered Cosmic Clockwork Halo behind head/shoulders (+Y)
    add_ring("cosmic_halo", (0, 0.28, 1.48), 0.54, 0.024, segs=24, mat=m_gold)
    add_ring("cosmic_halo_in", (0, 0.28, 1.48), 0.42, 0.014, segs=18, mat=m_nova)

    # THE 4 ORBS OF THE ERAS (Ember, Blood, Void, Astral) orbiting in a grand arc!
    era_specs = [
        ("era1_abismo", -0.68, 0.22, 1.76, m_era1),
        ("era2_sangue", -0.34, 0.24, 2.04, m_era2),
        ("era3_vazio",   0.34, 0.24, 2.04, m_era3),
        ("era4_caos",    0.68, 0.22, 1.76, m_era4),
    ]
    for ename, ex, ey, ez, emat in era_specs:
        add_sphere(f"orb_{ename}", r=0.095, loc=(ex, ey, ez), segs=14, rings=10, mat=emat, smooth=False)
        add_ring(f"orb_ring_{ename}", (ex, ey, ez), 0.135, 0.012, segs=14, rot=(0.5, 0.4, 0.2), mat=m_gold)

    # 6 Towering Wings (3 Pairs: Upper Crimson-Obsidian, Middle Molten-Gold Blades, Lower Void Wings)
    for sx in (-1, 1):
        # Pair 1 (Upper Colossal Crimson-Flame Wings)
        add_tube(f"w1_spar_{sx}", [(sx * 0.16, 0.24, 1.18), (sx * 0.56, 0.38, 1.64), (sx * 1.02, 0.30, 1.82), (sx * 1.22, 0.14, 1.48)], [0.046, 0.038, 0.026, 0.010], mat=m_obs, n=6, smooth=False)
        add_ribbon(f"w1_mem_{sx}", [(sx * 0.20, 0.26, 1.12), (sx * 0.62, 0.38, 1.46), (sx * 1.10, 0.22, 1.46)], [0.28, 0.42, 0.18], 0.018, mat=m_nova, smooth=False)
        # Pair 2 (Middle Molten-Gold Seraphic Blade-Wings)
        add_ribbon(f"w2_gold_{sx}", [(sx * 0.18, 0.25, 0.98), (sx * 0.60, 0.36, 1.06), (sx * 0.96, 0.22, 0.92)], [0.18, 0.24, 0.08], 0.018, mat=m_gold, smooth=False)
        # Pair 3 (Lower Dark Void Wings)
        add_ribbon(f"w3_void_{sx}", [(sx * 0.16, 0.24, 0.78), (sx * 0.48, 0.34, 0.62), (sx * 0.72, 0.22, 0.38)], [0.16, 0.22, 0.08], 0.016, mat=m_crimson, smooth=False)

    # Grand Royal Obsidian & Crimson War-Cape
    add_ribbon("cape_outer", [(0, 0.24, 1.16), (0, 0.36, 0.72), (0, 0.44, 0.28), (0, 0.48, 0.08)], [0.46, 0.58, 0.68, 0.56], 0.026, mat=m_obs, smooth=False)
    add_ribbon("cape_inner", [(0, 0.224, 1.12), (0, 0.344, 0.72), (0, 0.424, 0.30), (0, 0.464, 0.12)], [0.38, 0.50, 0.58, 0.48], 0.014, mat=m_crimson, smooth=False)

    # =========================================================================
    # 5. ARMS, "FOICE DO FIM DAS ERAS" HALBERD-SCYTHE & "CORRENTES DO ECLIPSE"
    # =========================================================================
    # Right Arm -> Colossal Apocalyptic Halberd-Scythe ("Foice do Fim das Eras")
    r_hand = Vector((-0.48, -0.24, 0.86))
    add_tube("arm_R", [(-0.35, 0.0, 1.08), (-0.45, -0.10, 0.96), (-0.48, -0.21, 0.87)], [0.100, 0.088, 0.076], mat=m_plate, n=8, smooth=False)
    add_sphere("gaunt_R", r=0.082, loc=r_hand, segs=10, rings=8, mat=m_gold, smooth=False)

    sd = Vector((-0.14, -0.28, 0.95)).normalized()
    add_tube("scythe_shaft", [r_hand - sd * 0.78, r_hand + sd * 1.18], [0.030, 0.034], mat=m_obs, n=8, smooth=False)
    add_crystal("scythe_butt", r_hand - sd * 0.84, scale=(0.048, 0.048, 0.095), mat=m_gold)
    # Hourglass finial at top of scythe head
    top_p = r_hand + sd * 1.16
    add_cone("hg_top", 0.068, 0.010, 0.11, top_p + sd * 0.06, rot=(0.28, -0.14, 0), segs=6, mat=m_gold)
    add_cone("hg_bot", 0.010, 0.068, 0.11, top_p - sd * 0.05, rot=(0.28, -0.14, 0), segs=6, mat=m_gold)
    add_sphere("hg_core", r=0.042, loc=top_p, segs=10, rings=8, mat=m_solar, smooth=False)
    # Massive Curved Crimson-Supernova Crescent Scythe Blade sweeping outward!
    blade_pts = [
        top_p + Vector((0.02, -0.02, 0.02)),
        top_p + Vector((-0.28, -0.16, 0.14)),
        top_p + Vector((-0.58, -0.26, 0.02)),
        top_p + Vector((-0.76, -0.24, -0.28)),
    ]
    add_ribbon("scythe_blade_obs", blade_pts, [0.13, 0.18, 0.14, 0.02], 0.024, mat=m_obs, smooth=False)
    add_ribbon("scythe_blade_nova", [p + Vector((0, -0.02, -0.05)) for p in blade_pts], [0.07, 0.10, 0.08, 0.01], 0.016, mat=m_nova, smooth=False)

    # Left Arm -> Sovereign Command Claw trailing blazing "Correntes do Eclipse" (Chains of Fate)
    l_hand = Vector((0.48, -0.28, 1.02))
    add_tube("arm_L", [(0.35, 0.0, 1.08), (0.45, -0.12, 1.02), (0.48, -0.24, 1.02)], [0.100, 0.088, 0.076], mat=m_plate, n=8, smooth=False)
    add_sphere("gaunt_L", r=0.082, loc=l_hand, segs=10, rings=8, mat=m_gold, smooth=False)
    # Clawed fingers + Supernova Judgment Sigil in palm
    for i, ang in enumerate((-0.45, 0.0, 0.45)):
        add_tube(f"l_claw_{i}", [l_hand + Vector((ang * 0.10, -0.06, 0.0)), l_hand + Vector((ang * 0.18, -0.18, 0.06))], [0.022, 0.005], mat=m_obs, n=6, smooth=False)
    add_sphere("judgment_orb", r=0.088, loc=l_hand + Vector((0.06, -0.16, 0.14)), segs=12, rings=8, mat=m_nova, smooth=False)
    # Trailing Golden-Crimson Chains ("Correntes do Eclipse") hanging from left wrist!
    for k in range(6):
        cz = 0.94 - k * 0.11
        cx = 0.50 + math.sin(k * 0.65) * 0.05
        cy = -0.28 - k * 0.02
        rot_y = (math.pi * 0.5) if (k % 2 == 0) else 0.0
        add_ring(f"chain_link_{k}", (cx, cy, cz), 0.044, 0.012, segs=10, rot=(0.15, rot_y, 0.1), mat=m_gold if k % 2 == 0 else m_nova)

    # =========================================================================
    # NORMALIZE TO FINAL BOSS SCALE (target_h = 1.72) & EXPORT GLB + PREVIEWS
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
    sc = 1.72 / h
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
    print(f"[BOSS GLB] malakor_final_boss.glb ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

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
        bg.inputs["Color"].default_value = (0.018, 0.010, 0.022, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-2.6, -4.2, 3.8), 360, (1.0, 0.94, 0.88), (0.85, 0.0, -0.48))
    add_light("rim", "AREA", (2.8, 2.8, 3.4), 300, (1.0, 0.35, 0.28), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.4, -2.6, 1.6), 130, (1.0, 0.86, 0.78))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 45
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    for tag, cam_loc in [
        ("front34", Vector((0.95, -3.75, 1.40))),
        ("back",    Vector((0.95,  3.75, 1.50))),
    ]:
        cam.location = cam_loc
        cam.rotation_euler = (Vector((0, 0, 0.86)) - cam_loc).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(PREVIEW_DIR, f"preview_malakor_{tag}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build_malakor()

