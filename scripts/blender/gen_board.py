"""
Lote 1: Gera todos os modelos 3D do tabuleiro (tiles, 16 obstáculos e ornamento de borda)
usando Blender 5.3 no estilo Miniatura de RPG Estilizada.
Saída: public/models/env/*.glb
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
    add_horn,
    export_glb,
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "env"))


def build_tile(terrain, base_col, top_col, accent_col=None, roughness=0.78, metallic=0.05, alpha=1.0, emissive=None):
    clear_scene()
    m_base = get_material("tile_base", base_col, roughness=0.88, metallic=0.05)
    m_top = get_material("tile_top", top_col, roughness=roughness, metallic=metallic, alpha=alpha)

    # Bedrock plinth (z from -0.22 to -0.02)
    add_box("base", size=(0.98, 0.98, 0.20), loc=(0, 0, -0.12), mat=m_base, bevel=0.015)

    # Beveled biome surface plaque (z from -0.02 to +0.045, or lower for water)
    if terrain == "water":
        add_box("water_bed", size=(0.94, 0.94, 0.04), loc=(0, 0, -0.04), mat=get_material("wbed", 0x1e3a8a, roughness=0.7), bevel=0.01)
        add_box("surface", size=(0.95, 0.95, 0.04), loc=(0, 0, -0.015), mat=m_top, bevel=0.008, smooth=True)
    else:
        add_box("surface", size=(0.95, 0.95, 0.065), loc=(0, 0, 0.012), mat=m_top, bevel=0.018)

    # Biome sculpted relief details
    if terrain == "stone" and accent_col is not None:
        m_acc = get_material("stone_flag", accent_col, roughness=0.68, metallic=0.08)
        add_box("flag1", size=(0.40, 0.42, 0.014), loc=(-0.21, 0.20, 0.046), mat=m_acc, bevel=0.006)
        add_box("flag2", size=(0.42, 0.38, 0.014), loc=(0.21, -0.21, 0.046), mat=m_acc, bevel=0.006)
        add_box("flag3", size=(0.38, 0.36, 0.012), loc=(0.22, 0.22, 0.045), mat=m_acc, bevel=0.005)
    elif terrain == "grass" and accent_col is not None:
        m_acc = get_material("grass_tuft", accent_col, roughness=0.62)
        add_cone("tuft1", r=0.045, depth=0.11, verts=5, loc=(-0.24, 0.22, 0.08), rot=(0.15, 0.1, 0.2), mat=m_acc)
        add_cone("tuft2", r=0.038, depth=0.09, verts=5, loc=(-0.18, 0.25, 0.07), rot=(-0.12, -0.15, 1.1), mat=m_acc)
        add_cone("tuft3", r=0.04, depth=0.085, verts=5, loc=(0.25, -0.22, 0.07), rot=(0.12, -0.12, 0.5), mat=m_acc)
    elif terrain == "sand" and accent_col is not None:
        m_acc = get_material("sand_ripple", accent_col, roughness=0.88)
        add_box("dune1", size=(0.74, 0.14, 0.018), loc=(0, 0.20, 0.046), rot=(0, 0, 0.12), mat=m_acc, bevel=0.008, smooth=True)
        add_box("dune2", size=(0.68, 0.12, 0.016), loc=(0.04, -0.18, 0.045), rot=(0, 0, -0.08), mat=m_acc, bevel=0.007, smooth=True)
    elif terrain == "dirt" and accent_col is not None:
        m_acc = get_material("dirt_clod", accent_col, roughness=0.92)
        add_icosphere("clod1", r=0.045, subdiv=1, scale=(1.2, 0.9, 0.5), loc=(-0.22, -0.20, 0.048), mat=m_acc, jitter=0.2, seed=1)
        add_icosphere("clod2", r=0.038, subdiv=1, scale=(1.1, 1.0, 0.45), loc=(0.24, 0.18, 0.046), mat=m_acc, jitter=0.2, seed=2)
    elif terrain == "swamp" and accent_col is not None:
        m_acc = get_material("lily", accent_col, roughness=0.55)
        add_cylinder("pad1", r1=0.11, r2=0.11, depth=0.014, verts=7, loc=(-0.20, 0.18, 0.046), mat=m_acc)
        add_cylinder("pad2", r1=0.075, r2=0.075, depth=0.014, verts=7, loc=(0.22, -0.20, 0.046), mat=m_acc)
    elif terrain == "void" and emissive is not None:
        m_em = get_material("void_rune", emissive, roughness=0.25, emission=emissive, emission_strength=1.5)
        add_box("fissure1", size=(0.56, 0.045, 0.012), loc=(0, 0, 0.046), rot=(0, 0, 0.6), mat=m_em, bevel=0.003)
        add_box("fissure2", size=(0.30, 0.035, 0.012), loc=(0.08, -0.06, 0.046), rot=(0, 0, -0.5), mat=m_em, bevel=0.003)
    elif terrain == "glitch" and emissive is not None:
        m_em1 = get_material("glitch_c", 0x06b6d4, roughness=0.2, emission=0x06b6d4, emission_strength=1.8)
        m_em2 = get_material("glitch_m", 0xec4899, roughness=0.2, emission=0xec4899, emission_strength=1.8)
        add_box("trace1", size=(0.64, 0.04, 0.012), loc=(0, 0.18, 0.046), mat=m_em1)
        add_box("trace2", size=(0.04, 0.44, 0.012), loc=(0.20, -0.04, 0.046), mat=m_em2)
        add_box("node", size=(0.09, 0.09, 0.016), loc=(-0.24, -0.22, 0.047), mat=m_em1)

    export_glb(os.path.join(OUT_DIR, f"tile_{terrain}.glb"))


def build_obstacles():
    # 1. TREE
    clear_scene()
    m_wood = get_material("wood", 0x5c3a21, roughness=0.88)
    m_leaf1 = get_material("leaf1", 0x166534, roughness=0.72)
    m_leaf2 = get_material("leaf2", 0x15803d, roughness=0.68)
    m_leaf3 = get_material("leaf3", 0x22c55e, roughness=0.65)
    # Roots
    for i in range(4):
        a = i * math.pi * 0.5 + 0.35
        add_box(f"root_{i}", size=(0.09, 0.24, 0.07), loc=(math.cos(a) * 0.12, math.sin(a) * 0.12, 0.04), rot=(0, 0, a + math.pi / 2), mat=m_wood, bevel=0.015)
    add_cylinder("trunk", r1=0.12, r2=0.075, depth=0.58, verts=8, loc=(0, 0, 0.30), mat=m_wood, smooth=False)
    # Tiered sculpted pine / canopy
    add_cone("tier1", r=0.40, depth=0.44, verts=8, loc=(0, 0, 0.62), mat=m_leaf1, smooth=False)
    add_cone("tier2", r=0.32, depth=0.40, verts=8, loc=(0, 0, 0.88), rot=(0, 0, 0.4), mat=m_leaf2, smooth=False)
    add_cone("tier3", r=0.22, depth=0.34, verts=7, loc=(0, 0, 1.12), rot=(0, 0, 0.8), mat=m_leaf3, smooth=False)
    export_glb(os.path.join(OUT_DIR, "obs_tree.glb"))

    # 2. ROCK
    clear_scene()
    m_rock = get_material("rock", 0x64748b, roughness=0.85)
    m_rock_d = get_material("rock_dark", 0x475569, roughness=0.9)
    m_moss = get_material("moss", 0x3f6212, roughness=0.82)
    add_icosphere("main_rock", r=0.34, subdiv=1, scale=(1.15, 0.95, 0.95), loc=(0, 0, 0.24), mat=m_rock, jitter=0.18, seed=11)
    add_icosphere("side_rock", r=0.22, subdiv=1, scale=(1.0, 1.1, 0.8), loc=(0.22, -0.14, 0.14), mat=m_rock_d, jitter=0.2, seed=22)
    add_icosphere("back_rock", r=0.18, subdiv=1, scale=(0.9, 1.0, 1.15), loc=(-0.20, 0.16, 0.14), mat=m_rock_d, jitter=0.16, seed=33)
    add_icosphere("moss_cap", r=0.16, subdiv=1, scale=(1.3, 1.0, 0.35), loc=(-0.03, 0.02, 0.48), mat=m_moss, jitter=0.12, seed=44)
    export_glb(os.path.join(OUT_DIR, "obs_rock.glb"))

    # 3. RUINS
    clear_scene()
    m_stone = get_material("ruin_stone", 0x94a3b8, roughness=0.82)
    m_stone_d = get_material("ruin_dark", 0x475569, roughness=0.88)
    m_moss = get_material("ruin_moss", 0x3f6212, roughness=0.8)
    add_box("base_slab", size=(0.76, 0.62, 0.09), loc=(0, 0, 0.045), mat=m_stone_d, bevel=0.02)
    add_box("col_l", size=(0.18, 0.18, 0.72), loc=(-0.24, 0, 0.42), mat=m_stone, bevel=0.02)
    add_box("col_r", size=(0.18, 0.18, 0.46), loc=(0.24, 0, 0.29), mat=m_stone, bevel=0.02)
    add_box("lintel", size=(0.56, 0.20, 0.13), loc=(-0.08, 0, 0.78), rot=(0, 0.16, 0.05), mat=m_stone, bevel=0.02)
    add_box("rubble1", size=(0.18, 0.14, 0.11), loc=(0.16, -0.18, 0.12), rot=(0.2, 0.3, 0.6), mat=m_stone_d, bevel=0.015)
    add_icosphere("vine", r=0.11, subdiv=1, scale=(1.2, 0.8, 0.5), loc=(-0.24, -0.06, 0.72), mat=m_moss, jitter=0.15, seed=7)
    export_glb(os.path.join(OUT_DIR, "obs_ruins.glb"))

    # 4. SHRINE
    clear_scene()
    m_marble = get_material("marble", 0xe2e8f0, roughness=0.45, metallic=0.05)
    m_gold = get_material("gold", 0xf59e0b, roughness=0.25, metallic=0.88)
    m_glow = get_material("shrine_glow", 0x38bdf8, roughness=0.15, emission=0x38bdf8, emission_strength=2.2)
    add_cylinder("step1", r1=0.38, r2=0.36, depth=0.09, verts=8, loc=(0, 0, 0.045), mat=m_marble, bevel=0.015, smooth=False)
    add_cylinder("step2", r1=0.28, r2=0.26, depth=0.10, verts=8, loc=(0, 0, 0.14), mat=m_marble, bevel=0.015, smooth=False)
    add_cylinder("pedestal", r1=0.16, r2=0.18, depth=0.34, verts=8, loc=(0, 0, 0.36), mat=m_marble, bevel=0.015, smooth=False)
    add_torus("ring_gold", major_r=0.20, minor_r=0.022, loc=(0, 0, 0.52), mat=m_gold)
    add_crystal_prism("orb_crystal", r=0.11, h=0.36, sides=6, tip_h=0.14, loc=(0, 0, 0.62), mat=m_glow)
    add_torus("halo", major_r=0.22, minor_r=0.016, loc=(0, 0, 0.80), rot=(0.45, 0.3, 0), mat=m_gold)
    export_glb(os.path.join(OUT_DIR, "obs_shrine.glb"))

    # 5. WALL
    clear_scene()
    m_wall = get_material("wall_stone", 0x64748b, roughness=0.8)
    m_wall_d = get_material("wall_dark", 0x334155, roughness=0.88)
    m_iron = get_material("wall_iron", 0x1e293b, roughness=0.4, metallic=0.8)
    add_box("base", size=(0.94, 0.48, 0.14), loc=(0, 0, 0.07), mat=m_wall_d, bevel=0.02)
    add_box("body", size=(0.90, 0.40, 0.58), loc=(0, 0, 0.43), mat=m_wall, bevel=0.02)
    for x in (-0.30, 0.0, 0.30):
        add_box(f"merlon_{x}", size=(0.20, 0.44, 0.16), loc=(x, 0, 0.80), mat=m_wall, bevel=0.018)
    add_box("brace", size=(0.92, 0.44, 0.05), loc=(0, 0, 0.66), mat=m_iron, bevel=0.008)
    export_glb(os.path.join(OUT_DIR, "obs_wall.glb"))

    # 6. PILLAR
    clear_scene()
    m_col = get_material("col_stone", 0xcbd5e1, roughness=0.6)
    m_trim = get_material("col_gold", 0xd97706, roughness=0.3, metallic=0.85)
    add_box("plinth", size=(0.48, 0.48, 0.12), loc=(0, 0, 0.06), mat=m_col, bevel=0.02)
    add_cylinder("base_ring", r1=0.22, r2=0.19, depth=0.08, verts=12, loc=(0, 0, 0.16), mat=m_trim)
    add_cylinder("shaft", r1=0.17, r2=0.15, depth=0.84, verts=10, loc=(0, 0, 0.62), mat=m_col, smooth=False)
    add_cylinder("cap_ring", r1=0.16, r2=0.22, depth=0.08, verts=12, loc=(0, 0, 1.08), mat=m_trim)
    add_box("capital", size=(0.48, 0.48, 0.11), loc=(0, 0, 1.17), mat=m_col, bevel=0.02)
    export_glb(os.path.join(OUT_DIR, "obs_pillar.glb"))

    # 7. ICE PILLAR
    clear_scene()
    m_ice = get_material("ice_core", 0x7dd3fc, roughness=0.15, metallic=0.1, emission=0x0ea5e9, emission_strength=0.45, alpha=0.88)
    m_ice2 = get_material("ice_bright", 0xe0f2fe, roughness=0.1, emission=0x38bdf8, emission_strength=0.65, alpha=0.92)
    add_icosphere("snow_base", r=0.32, subdiv=1, scale=(1.1, 1.1, 0.32), loc=(0, 0, 0.06), mat=m_ice2, jitter=0.12, seed=5)
    add_crystal_prism("spire_main", r=0.18, h=1.05, sides=6, tip_h=0.32, loc=(0, 0, 0.05), mat=m_ice)
    add_crystal_prism("spire_l", r=0.11, h=0.62, sides=6, tip_h=0.22, loc=(-0.18, 0.08, 0.04), rot=(0.15, -0.25, 0.4), mat=m_ice2)
    add_crystal_prism("spire_r", r=0.12, h=0.54, sides=5, tip_h=0.20, loc=(0.18, -0.10, 0.04), rot=(-0.18, 0.22, 1.0), mat=m_ice2)
    export_glb(os.path.join(OUT_DIR, "obs_ice_pillar.glb"))

    # 8. THORNS
    clear_scene()
    m_briar = get_material("briar", 0x27201c, roughness=0.85)
    m_spike = get_material("thorn_spike", 0x991b1b, roughness=0.5, emission=0x7f1d1d, emission_strength=0.35)
    m_bud = get_material("thorn_bud", 0xa855f7, roughness=0.3, emission=0xa855f7, emission_strength=1.2)
    for i in range(6):
        a = (2 * math.pi * i) / 6.0
        add_horn(f"vine_{i}", length=0.55, r_base=0.055, curve=0.24, loc=(math.cos(a) * 0.14, math.sin(a) * 0.14, 0.02), rot=(0.35, 0.15, a), mat=m_briar)
        add_cone(f"spk_{i}", r=0.032, depth=0.14, verts=5, loc=(math.cos(a) * 0.24, math.sin(a) * 0.24, 0.26), rot=(0.5, 0.2, a), mat=m_spike)
    add_icosphere("bud", r=0.08, subdiv=1, loc=(0, 0, 0.22), mat=m_bud)
    export_glb(os.path.join(OUT_DIR, "obs_thorns.glb"))

    # 9. TOMBSTONE
    clear_scene()
    m_dirt = get_material("grave_dirt", 0x3b2a1e, roughness=0.95)
    m_stone = get_material("grave_stone", 0x64748b, roughness=0.82)
    m_glow = get_material("grave_soul", 0x34d399, roughness=0.2, emission=0x10b981, emission_strength=1.8)
    add_icosphere("mound", r=0.32, subdiv=1, scale=(1.1, 1.3, 0.28), loc=(0, -0.06, 0.05), mat=m_dirt, jitter=0.1, seed=9)
    add_box("slab", size=(0.38, 0.11, 0.56), loc=(0, 0.14, 0.30), rot=(0.06, 0.04, 0.08), mat=m_stone, bevel=0.025)
    add_cylinder("arch", r1=0.19, r2=0.19, depth=0.11, verts=10, loc=(0, 0.16, 0.56), rot=(math.pi / 2 + 0.06, 0, 0.08), mat=m_stone)
    add_box("cross_v", size=(0.04, 0.03, 0.22), loc=(0, 0.08, 0.38), rot=(0.06, 0.04, 0.08), mat=m_glow)
    add_box("cross_h", size=(0.14, 0.03, 0.04), loc=(0, 0.08, 0.43), rot=(0.06, 0.04, 0.08), mat=m_glow)
    export_glb(os.path.join(OUT_DIR, "obs_tombstone.glb"))

    # 10. NOTE (Lectern + glowing parchment scroll)
    clear_scene()
    m_wood = get_material("lectern_wood", 0x6b4226, roughness=0.78)
    m_paper = get_material("parchment", 0xfef3c7, roughness=0.65, emission=0xfde68a, emission_strength=0.4)
    m_seal = get_material("wax_seal", 0xdc2626, roughness=0.35, emission=0xef4444, emission_strength=0.8)
    add_cylinder("base", r1=0.22, r2=0.18, depth=0.08, verts=8, loc=(0, 0, 0.04), mat=m_wood)
    add_cylinder("post", r1=0.06, r2=0.05, depth=0.48, verts=8, loc=(0, 0, 0.30), mat=m_wood)
    add_box("desk", size=(0.36, 0.28, 0.04), loc=(0, 0, 0.56), rot=(0.45, 0, 0), mat=m_wood, bevel=0.01)
    add_box("scroll", size=(0.28, 0.22, 0.025), loc=(0, -0.01, 0.59), rot=(0.45, 0, 0), mat=m_paper, bevel=0.006)
    add_cylinder("seal", r1=0.035, r2=0.035, depth=0.02, verts=8, loc=(0, -0.04, 0.60), rot=(0.45, 0, 0), mat=m_seal)
    export_glb(os.path.join(OUT_DIR, "obs_note.glb"))

    # 11-14. ELEMENTAL CRYSTALS
    crystals = [
        ("crystal_fire", 0xf97316, 0xfef08a, 0x292524),
        ("crystal_ice", 0x38bdf8, 0xe0f2fe, 0x334155),
        ("crystal_wind", 0x34d399, 0xa7f3d0, 0x1e293b),
        ("crystal_lightning", 0xfacc15, 0xfef9c3, 0x1e1b4b),
    ]
    for cname, col, core_col, base_col in crystals:
        clear_scene()
        m_base = get_material(f"{cname}_b", base_col, roughness=0.88)
        m_c1 = get_material(f"{cname}_1", col, roughness=0.15, metallic=0.15, emission=col, emission_strength=1.4)
        m_c2 = get_material(f"{cname}_2", core_col, roughness=0.1, emission=core_col, emission_strength=2.0)
        add_icosphere("rock_base", r=0.28, subdiv=1, scale=(1.1, 1.1, 0.38), loc=(0, 0, 0.07), mat=m_base, jitter=0.15, seed=13)
        add_crystal_prism("main", r=0.14, h=0.86, sides=6, tip_h=0.26, loc=(0, 0, 0.08), mat=m_c1)
        add_crystal_prism("sub1", r=0.09, h=0.52, sides=6, tip_h=0.18, loc=(-0.16, 0.08, 0.06), rot=(0.2, -0.32, 0.3), mat=m_c2)
        add_crystal_prism("sub2", r=0.09, h=0.46, sides=5, tip_h=0.16, loc=(0.15, -0.10, 0.06), rot=(-0.25, 0.28, 1.2), mat=m_c1)
        add_torus("ring", major_r=0.24, minor_r=0.015, loc=(0, 0, 0.50), rot=(0.35, 0.2, 0), mat=m_c2)
        export_glb(os.path.join(OUT_DIR, f"obs_{cname}.glb"))

    # 15. TIME PORTAL
    clear_scene()
    m_bronze = get_material("chrono_bronze", 0xb45309, roughness=0.3, metallic=0.85)
    m_dark = get_material("chrono_dark", 0x0f172a, roughness=0.5, metallic=0.6)
    m_vortex = get_material("chrono_vortex", 0x22d3ee, roughness=0.1, emission=0x06b6d4, emission_strength=2.6, alpha=0.82)
    add_box("base", size=(0.68, 0.34, 0.10), loc=(0, 0, 0.05), mat=m_dark, bevel=0.02)
    add_torus("outer_ring", major_r=0.40, minor_r=0.055, major_segs=18, loc=(0, 0, 0.52), rot=(math.pi / 2, 0, 0), mat=m_bronze)
    add_torus("inner_ring", major_r=0.31, minor_r=0.025, major_segs=16, loc=(0, 0, 0.52), rot=(math.pi / 2, 0, 0), mat=m_dark)
    add_cylinder("vortex", r1=0.29, r2=0.29, depth=0.03, verts=16, loc=(0, 0, 0.52), rot=(math.pi / 2, 0, 0), mat=m_vortex)
    # Clock hands
    add_box("hand1", size=(0.03, 0.03, 0.22), loc=(0, -0.025, 0.60), mat=m_bronze)
    add_box("hand2", size=(0.16, 0.03, 0.03), loc=(0.06, -0.025, 0.52), mat=m_bronze)
    export_glb(os.path.join(OUT_DIR, "obs_time_portal.glb"))

    # 16. GLITCH PILLAR
    clear_scene()
    m_obs = get_material("glitch_obs", 0x090d1a, roughness=0.35, metallic=0.7)
    m_cyan = get_material("glitch_c", 0x06b6d4, roughness=0.15, emission=0x06b6d4, emission_strength=2.4)
    m_mag = get_material("glitch_m", 0xec4899, roughness=0.15, emission=0xec4899, emission_strength=2.4)
    add_box("base", size=(0.46, 0.46, 0.12), loc=(0, 0, 0.06), mat=m_obs, bevel=0.015)
    add_box("seg1", size=(0.30, 0.30, 0.36), loc=(0, 0, 0.30), mat=m_obs, bevel=0.01)
    add_box("seg2", size=(0.28, 0.28, 0.30), loc=(0.05, -0.03, 0.66), rot=(0, 0, 0.18), mat=m_obs, bevel=0.01)
    add_box("seg3", size=(0.24, 0.24, 0.24), loc=(-0.04, 0.04, 0.98), rot=(0, 0, -0.22), mat=m_obs, bevel=0.01)
    add_box("strip1", size=(0.34, 0.34, 0.04), loc=(0, 0, 0.48), mat=m_cyan)
    add_box("strip2", size=(0.32, 0.32, 0.04), loc=(0.05, -0.03, 0.82), mat=m_mag)
    add_box("voxel1", size=(0.10, 0.10, 0.10), loc=(0.24, 0.18, 0.72), mat=m_cyan)
    add_box("voxel2", size=(0.08, 0.08, 0.08), loc=(-0.22, -0.16, 0.90), mat=m_mag)
    export_glb(os.path.join(OUT_DIR, "obs_glitch_pillar.glb"))

    # 17. BOARD CORNER ORNAMENT (Tabletop Diorama Brass Finial)
    clear_scene()
    m_wood = get_material("frame_wood", 0x1c1410, roughness=0.75)
    m_brass = get_material("frame_brass", 0xd97706, roughness=0.28, metallic=0.88)
    m_amber = get_material("frame_amber", 0xfbbf24, roughness=0.15, emission=0xf59e0b, emission_strength=1.8)
    add_box("corner_post", size=(0.34, 0.34, 0.46), loc=(0, 0, -0.08), mat=m_wood, bevel=0.025)
    add_box("brass_cap", size=(0.38, 0.38, 0.08), loc=(0, 0, 0.17), mat=m_brass, bevel=0.018)
    add_crystal_prism("lantern", r=0.09, h=0.24, sides=6, tip_h=0.08, loc=(0, 0, 0.21), mat=m_amber)
    export_glb(os.path.join(OUT_DIR, "board_corner.glb"))


def main():
    print("=== Generating Lote 1: Board Tiles & Environment Props ===")
    tiles = [
        ("grass", 0x261d15, 0x387d46, 0x4ade80, 0.82, 0.04, 1.0, None),
        ("stone", 0x1e293b, 0x334155, 0x475569, 0.68, 0.08, 1.0, None),
        ("sand", 0x5c4328, 0xd4a556, 0xe6be73, 0.88, 0.02, 1.0, None),
        ("dirt", 0x1f1610, 0x4e3526, 0x6b4935, 0.92, 0.02, 1.0, None),
        ("water", 0x0f172a, 0x2563eb, None, 0.15, 0.35, 0.84, None),
        ("swamp", 0x1a261d, 0x2d4834, 0x166534, 0.72, 0.08, 1.0, None),
        ("void", 0x070a14, 0x171228, None, 0.42, 0.35, 1.0, 0xa855f7),
        ("glitch", 0x050814, 0x11182c, None, 0.35, 0.45, 1.0, 0x06b6d4),
    ]
    for args in tiles:
        build_tile(*args)
    build_obstacles()
    print("=== Lote 1 Complete! ===")


if __name__ == "__main__":
    main()

