"""
Bespoke High-Craft Tabletop Miniature Sculptor — All 15 Player Summons (Blender 5.3)
Matches the exact sculpted chibi / stylized miniature standard of the 29 redesigned hero classes:
- Smooth bevelled / lofted PBR anatomy & hardware + crisp faceted crystals/flames + glowing emissives
- Universal orientation: -Y = FRONT (+Z in Three.js), +Y = BACK, +Z = UP (grounded at Z = 0.0)
- Rig-friendly part names (base_*, boot_-1/1, leg_-1/1, body/torso, arm_R/L, head/eye_*/ear_*, tail/cape)

15 Summons across 5 Classes:
  [Invocador]
    1. summon_lobo_astral      (Lobo Astral)
    2. summon_guardiao_rocha   (Guardião de Rocha)
    3. summon_espirito_chamas  (Espírito de Chamas)
    4. astral_rabbit           (Coelho Lunar)
    5. summon_tita_behemoth    (Titã Behemoth)
  [Necromante]
    6. skeleton                (Esqueleto Reanimado / Servo)
  [Xamã]
    7. totem_cura              (Totem da Nascente)
    8. totem_trovao            (Totem do Trovão)
    9. totem_pedra             (Totem Guardião)
  [Artífice]
   10. torreta_balista         (Torreta Balista)
   11. bobina_tesla            (Bobina Voltaica)
   12. drone_medico            (Drone Reparador)
  [Canhoneiro]
   13. barril_polvora          (Barril de Pólvora)
   14. barril_polvora_shrapnel (Barril de Estilhaços)
   15. barril_polvora_gravity  (Barril Gravitacional)
"""
import math
import os
import sys
import bmesh
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
import chibi_sculpt_utils as cu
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
    add_ribbon,
    finalize_and_preview,
)

# Output preview renders into current workspace scratch directory for visual QA
cu.PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\f11b8c3e-b780-40c3-86e2-075def3a2669\scratch\summon_previews"


def _add_blade(name, hand, direction, length, width, mat_grip, mat_guard, mat_blade):
    d = Vector(direction).normalized()
    ref = Vector((0, 1, 0)) if abs(d.y) < 0.85 else Vector((1, 0, 0))
    side = d.cross(ref).normalized()
    fwd = side.cross(d).normalized()
    h = Vector(hand)
    add_tube(name + "_grip", [h - d * 0.08, h + d * 0.06], [0.018, 0.020], mat=mat_grip, n=8)
    add_sphere(name + "_pom", r=0.028, loc=h - d * 0.10, mat=mat_guard)
    add_tube(
        name + "_guard",
        [h + d * 0.07 - side * (width * 2.1), h + d * 0.07 + side * (width * 2.1)],
        [0.020, 0.020],
        mat=mat_guard,
        n=8,
    )
    bm = bmesh.new()
    rings = []
    for t, w, th in [
        (0.0, width, width * 0.34),
        (0.22, width * 1.05, width * 0.34),
        (0.76, width * 0.80, width * 0.24),
        (1.0, 0.004, 0.003),
    ]:
        p = h + d * (0.08 + t * length)
        rings.append([
            bm.verts.new(p + side * w),
            bm.verts.new(p + fwd * th),
            bm.verts.new(p - side * w),
            bm.verts.new(p - fwd * th),
        ])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    bm.faces.new((rings[0][3], rings[0][2], rings[0][1], rings[0][0]))
    bm.faces.new((rings[-1][0], rings[-1][1], rings[-1][2], rings[-1][3]))
    link_bm(name + "_blade", bm, mat_blade, smooth=False)


# ==============================================================================
# 1. INVOCADOR — LOBO ASTRAL (summon_lobo_astral)
# ==============================================================================
def sculpt_summon_lobo_astral():
    clear_scene()
    m_fur   = make_mat("wolf_fur",   0x1E3A4C, roughness=0.58, metallic=0.10)
    m_chest = make_mat("wolf_chest", 0xD1FAE5, roughness=0.52, metallic=0.05)
    m_mane  = make_mat("wolf_mane",  0x059669, roughness=0.40, metallic=0.14)
    m_gold  = make_mat("wolf_gold",  0xF59E0B, roughness=0.24, metallic=0.90)
    m_glow  = make_mat("wolf_glow",  0x34D399, roughness=0.08, emission_hex=0x10B981, emission_strength=3.2)
    m_eye   = make_mat("wolf_eye",   0x0B1512, roughness=0.12)
    m_catch = make_mat("wolf_catch", 0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.6)
    m_paw   = make_mat("wolf_paw",   0x0F172A, roughness=0.45, metallic=0.22)

    # Athletic compact mystic wolf body (fits 1x1 tile cleanly, heroic stance)
    add_loft("body_torso", [
        ring_ellipse((0,  0.30, 0.36), 0.135, 0.145, 16, rot=(math.pi * 0.5, 0, 0)),
        ring_ellipse((0,  0.10, 0.38), 0.170, 0.175, 16, rot=(math.pi * 0.5, 0, 0)),
        ring_ellipse((0, -0.14, 0.43), 0.205, 0.215, 16, rot=(math.pi * 0.5, 0, 0)),
        ring_ellipse((0, -0.30, 0.48), 0.165, 0.170, 16, rot=(math.pi * 0.5, 0, 0)),
    ], mat=m_fur)

    # Soft pale-mint chest fur puff + gilded astral collar with emerald crystal
    add_sphere("body_chest_puff", r=0.175, loc=(0, -0.25, 0.43), scale=(1.02, 0.85, 1.05), mat=m_chest)
    add_ring("body_collar", (0, -0.26, 0.49), 0.185, 0.022, segs=18, rot=(0.45, 0, 0), mat=m_gold)
    add_crystal("body_collar_gem", (0, -0.40, 0.43), scale=(0.042, 0.025, 0.068), rot=(0.25, 0, 0), mat=m_glow)

    # Sweeping emerald astral mane tufts along shoulders & neck
    for k, (sx, my, mz, rz) in enumerate([
        ( 0.0, -0.20, 0.62, 0.0),
        ( 0.0, -0.04, 0.59, 0.0),
        ( 0.0,  0.12, 0.54, 0.0),
        (-1.0, -0.24, 0.53, 0.4),
        ( 1.0, -0.24, 0.53, -0.4),
    ]):
        add_crystal(
            f"body_mane_{k}",
            (sx * 0.16, my, mz),
            scale=(0.055, 0.042, 0.125 - k * 0.01),
            rot=(-0.45, sx * 0.35, rz),
            mat=m_glow if k == 0 else m_mane,
        )

    # Expressive Stylized Chibi-Heroic Wolf Head
    add_sphere("head_cranium", r=0.188, loc=(0, -0.36, 0.61), scale=(1.05, 0.98, 0.92), segs=20, rings=14, mat=m_fur)
    # Cheek fur tufts
    for sx in (-1, 1):
        add_crystal(f"head_cheek_{sx}", (sx * 0.18, -0.36, 0.57), scale=(0.052, 0.042, 0.092), rot=(0.15, sx * 1.15, 0), mat=m_chest)
    # Sculpted snout & dark nose
    add_loft("head_snout", [
        ring_ellipse((0, -0.46, 0.59), 0.105, 0.088, 14, rot=(math.pi * 0.5, 0, 0)),
        ring_ellipse((0, -0.58, 0.56), 0.068, 0.058, 14, rot=(math.pi * 0.5, 0, 0)),
        ring_ellipse((0, -0.63, 0.55), 0.040, 0.036, 14, rot=(math.pi * 0.5, 0, 0)),
    ], mat=m_chest)
    add_sphere("head_nose", r=0.034, loc=(0, -0.642, 0.568), scale=(1.15, 0.85, 0.78), mat=m_paw)
    # Forehead golden moon-rune gem
    add_crystal("head_rune", (0, -0.525, 0.695), scale=(0.026, 0.015, 0.046), rot=(0.25, 0, 0), mat=m_glow)

    # Big glowing emerald eyes + crisp white catchlight + tall pointed ears
    for sx in (-1, 1):
        add_sphere(f"eye_base_{sx}", r=0.036, loc=(sx * 0.086, -0.505, 0.642), scale=(0.95, 0.55, 1.05), mat=m_eye)
        add_sphere(f"eye_iris_{sx}", r=0.024, loc=(sx * 0.086, -0.522, 0.638), scale=(0.95, 0.40, 0.90), mat=m_glow)
        add_sphere(f"eye_catch_{sx}", r=0.010, loc=(sx * 0.076, -0.530, 0.654), mat=m_catch)
        # Outer ear + glowing inner ear
        add_crystal(f"ear_out_{sx}", (sx * 0.115, -0.34, 0.79), scale=(0.056, 0.044, 0.145), rot=(-0.15, sx * 0.22, 0), mat=m_fur)
        add_crystal(f"ear_in_{sx}",  (sx * 0.115, -0.365, 0.785), scale=(0.032, 0.022, 0.095), rot=(-0.15, sx * 0.22, 0), mat=m_glow)

    # 4 Agile Legs with golden ankle cuffs & dark paws
    legs_spec = [
        ("leg_-1_f", "boot_-1_f", -0.145, -0.22, -0.26),
        ("leg_1_f",  "boot_1_f",   0.145, -0.22, -0.19),
        ("leg_-1_b", "boot_-1_b", -0.140,  0.24,  0.22),
        ("leg_1_b",  "boot_1_b",   0.140,  0.24,  0.29),
    ]
    for lname, pname, lx, y0, y1 in legs_spec:
        add_tube(lname, [(lx, y0, 0.36), (lx * 1.06, (y0 + y1) * 0.5 + 0.02, 0.20), (lx, y1, 0.05)], [0.068, 0.052, 0.044], mat=m_fur, n=12)
        add_ring(pname + "_cuff", (lx, y1, 0.095), 0.050, 0.012, segs=12, rot=(0, 0, 0), mat=m_gold)
        add_sphere(pname, r=0.058, loc=(lx, y1 - 0.025, 0.042), scale=(0.95, 1.25, 0.72), mat=m_paw)

    # Lush Flowing Astral Tail (curves upward & glowing emerald tip)
    add_tube(
        "tail_main",
        [(0, 0.30, 0.38), (0, 0.44, 0.44), (0, 0.50, 0.60), (0, 0.44, 0.74)],
        [0.068, 0.095, 0.082, 0.022],
        mat=m_mane,
        n=12,
    )
    add_crystal("tail_tip", (0, 0.43, 0.78), scale=(0.052, 0.052, 0.105), rot=(0.35, 0, 0), mat=m_glow)

    # Orbiting Golden Summoning Halo behind shoulders
    add_ring("cape_astral_ring", (0, 0.08, 0.62), 0.27, 0.014, segs=22, rot=(1.35, 0, 0), mat=m_gold)

    finalize_and_preview("summon_lobo_astral", target_h=0.92, rim_color=(0.20, 1.0, 0.70))


# ==============================================================================
# 2. INVOCADOR — GUARDIÃO DE ROCHA (summon_guardiao_rocha)
# ==============================================================================
def sculpt_summon_guardiao_rocha():
    clear_scene()
    m_stone = make_mat("grd_stone", 0x475569, roughness=0.72, metallic=0.12)
    m_dark  = make_mat("grd_slate", 0x1E293B, roughness=0.62, metallic=0.22)
    m_moss  = make_mat("grd_moss",  0x047857, roughness=0.75, metallic=0.05)
    m_gold  = make_mat("grd_gold",  0xF59E0B, roughness=0.24, metallic=0.88)
    m_core  = make_mat("grd_core",  0x34D399, roughness=0.08, emission_hex=0x10B981, emission_strength=3.4)

    # Heavy Pillars Legs & Runic Boots
    for sx in (-1, 1):
        lx = sx * 0.145
        add_box(f"boot_{sx}", (0.155, 0.20, 0.10), (lx, -0.02, 0.05), bevel=0.024, mat=m_dark)
        add_box(f"leg_{sx}",  (0.135, 0.145, 0.24), (lx, 0.0, 0.20), bevel=0.026, mat=m_stone)
        add_box(f"knee_{sx}", (0.145, 0.05, 0.075), (lx, -0.075, 0.24), bevel=0.012, mat=m_gold)

    # Broad Armored Runic Sentinel Torso (noble guardian silhouette)
    add_loft("torso_waist", [
        ring_ellipse((0, 0, 0.28), 0.22, 0.18, 8),
        ring_ellipse((0, 0, 0.44), 0.29, 0.22, 8),
        ring_ellipse((0, 0, 0.64), 0.34, 0.25, 8),
        ring_ellipse((0, 0, 0.74), 0.24, 0.19, 8),
    ], mat=m_stone, smooth=False)

    # Gilded Waist Belt + Central Emerald Crystal Core embedded in chest
    add_box("belt_band", (0.48, 0.38, 0.08), (0, 0, 0.34), bevel=0.018, mat=m_dark)
    add_box("belt_buckle", (0.12, 0.05, 0.09), (0, -0.19, 0.34), bevel=0.012, mat=m_gold)
    add_ring("torso_core_frame", (0, -0.235, 0.55), 0.115, 0.022, segs=8, rot=(math.pi * 0.5, 0, math.pi / 8), mat=m_gold, smooth=False)
    add_crystal("torso_core_gem", (0, -0.245, 0.55), scale=(0.075, 0.045, 0.105), mat=m_core)

    # Mossy ancient shoulder mantles + floating rune crystals
    for sx in (-1, 1):
        add_box(f"pauld_{sx}", (0.22, 0.25, 0.20), (sx * 0.34, 0.0, 0.66), rot=(0, sx * -0.22, 0), bevel=0.035, mat=m_stone, smooth=False)
        add_box(f"pauld_trim_{sx}", (0.23, 0.26, 0.045), (sx * 0.34, 0.0, 0.74), rot=(0, sx * -0.22, 0), bevel=0.012, mat=m_moss)
        add_crystal(f"pauld_crys_{sx}", (sx * 0.39, 0.02, 0.84), scale=(0.048, 0.042, 0.115), rot=(0, sx * 0.25, 0), mat=m_core)

    # Massive Runic Arms & Stone Gauntlet Fists
    for sx, tag in ((-1, "R"), (1, "L")):
        add_tube(f"arm_{tag}", [(sx * 0.34, 0.0, 0.60), (sx * 0.42, -0.08, 0.42), (sx * 0.38, -0.18, 0.26)], [0.092, 0.102, 0.115], mat=m_dark, n=8, smooth=False)
        add_box(f"hand_{tag}", (0.17, 0.19, 0.17), (sx * 0.38, -0.20, 0.24), bevel=0.028, mat=m_stone, smooth=False)
        add_ring(f"gaunt_{tag}_band", (sx * 0.38, -0.17, 0.33), 0.112, 0.018, segs=8, rot=(0.25, 0, 0), mat=m_gold, smooth=False)
        add_crystal(f"hand_{tag}_rune", (sx * 0.47, -0.20, 0.24), scale=(0.022, 0.045, 0.055), mat=m_core)

    # Sculpted Monolith Guardian Head with Golden Crown Crest & Glowing Visor Eyes
    add_box("head_block", (0.28, 0.25, 0.26), (0, -0.02, 0.86), bevel=0.042, mat=m_stone, smooth=False)
    add_box("head_visor_slit", (0.22, 0.05, 0.075), (0, -0.135, 0.865), bevel=0.010, mat=m_dark)
    for sx in (-1, 1):
        add_crystal(f"eye_{sx}", (sx * 0.062, -0.158, 0.865), scale=(0.036, 0.016, 0.024), mat=m_core)
    add_box("head_crest", (0.075, 0.22, 0.10), (0, -0.02, 1.01), bevel=0.016, mat=m_gold)
    add_crystal("head_crown_gem", (0, -0.145, 0.96), scale=(0.034, 0.022, 0.055), mat=m_core)

    # Back Stone Shield-Monolith with floating rune ring
    add_box("cape_monolith", (0.30, 0.09, 0.38), (0, 0.22, 0.56), bevel=0.024, mat=m_dark)
    add_ring("cape_halo", (0, 0.27, 0.62), 0.20, 0.018, segs=12, rot=(math.pi * 0.5, 0, 0), mat=m_gold)

    finalize_and_preview("summon_guardiao_rocha", target_h=1.08, rim_color=(0.25, 0.95, 0.65))


# ==============================================================================
# 3. INVOCADOR — ESPÍRITO DE CHAMAS (summon_espirito_chamas)
# ==============================================================================
def sculpt_summon_espirito_chamas():
    clear_scene()
    m_core  = make_mat("flm_core",  0xFEF08A, roughness=0.08, emission_hex=0xFACC15, emission_strength=2.8)
    m_flame = make_mat("flm_mid",   0xEA580C, roughness=0.20, emission_hex=0xEA580C, emission_strength=1.4)
    m_deep  = make_mat("flm_deep",  0xB91C1C, roughness=0.28, emission_hex=0x991B1B, emission_strength=1.1)
    m_gold  = make_mat("flm_gold",  0xF59E0B, roughness=0.22, metallic=0.92)
    m_dark  = make_mat("flm_obs",   0x1C1917, roughness=0.45, metallic=0.45)

    # Grounded charred-ember stone pedestal ring (keeps silhouette floating above Z=0)
    add_ring("base_ember_ring", (0, 0, 0.05), 0.20, 0.032, segs=12, rot=(0, 0, 0), mat=m_dark, smooth=False)
    for k in range(5):
        a = k * (2.0 * math.pi / 5.0)
        add_crystal(f"base_coal_{k}", (math.cos(a) * 0.19, math.sin(a) * 0.19, 0.06), scale=(0.042, 0.042, 0.055), mat=m_flame)

    # Swirling tapered elemental flame tail & body
    add_loft("body_flame_tail", [
        ring_ellipse((0,  0.04, 0.12), 0.035, 0.035, 16),
        ring_ellipse((0,  0.02, 0.26), 0.110, 0.105, 16, wave_amp=0.08, wave_freq=5),
        ring_ellipse((0,  0.00, 0.44), 0.195, 0.185, 16, wave_amp=0.07, wave_freq=5),
        ring_ellipse((0, -0.01, 0.62), 0.215, 0.200, 16, wave_amp=0.05, wave_freq=5),
        ring_ellipse((0,  0.00, 0.76), 0.145, 0.135, 16),
    ], mat=m_flame)

    # Glowing solar heart + ornate gilded astrolabe ring around waist
    add_sphere("body_solar_core", r=0.145, loc=(0, -0.02, 0.56), mat=m_core)
    add_ring("body_ring_1", (0, 0, 0.50), 0.30, 0.018, segs=24, rot=(0.32, 0.25, 0), mat=m_gold)
    add_ring("body_ring_2", (0, 0, 0.52), 0.26, 0.014, segs=24, rot=(-0.38, -0.28, 0), mat=m_gold)

    # Expressive Flame Spirit Head & Crown of 5 Dancing Fire Tongues
    add_sphere("head_wisp", r=0.185, loc=(0, -0.01, 0.68), scale=(1.04, 0.96, 1.05), segs=20, rings=14, mat=m_flame)
    # Dark obsidian smiling visor mask protruding cleanly in front (-Y) so glowing golden eyes pop!
    add_sphere("head_face_mask", r=0.148, loc=(0, -0.118, 0.665), scale=(0.94, 0.56, 0.76), segs=18, rings=12, mat=m_dark)
    for sx in (-1, 1):
        add_crystal(f"eye_{sx}", (sx * 0.064, -0.202, 0.675), scale=(0.036, 0.018, 0.044), rot=(0, sx * -0.18, 0), mat=m_core)

    # Flame crown & fiery crest plumes
    for k, (fx, fy, fz, fh, ry) in enumerate([
        ( 0.00,  0.02, 0.96, 0.22,  0.0),
        (-0.11,  0.04, 0.90, 0.16,  0.28),
        ( 0.11,  0.04, 0.90, 0.16, -0.28),
        (-0.18,  0.06, 0.80, 0.12,  0.52),
        ( 0.18,  0.06, 0.80, 0.12, -0.52),
    ]):
        add_crystal(f"head_plume_{k}", (fx, fy, fz), scale=(0.055, 0.048, fh), rot=(0.22, ry, 0), mat=m_core if k == 0 else m_deep)

    # Floating Flame-Wisp Hands cradling miniature solar fireballs
    for sx, tag in ((-1, "R"), (1, "L")):
        add_tube(f"arm_{tag}", [(sx * 0.21, 0.0, 0.56), (sx * 0.31, -0.08, 0.52), (sx * 0.32, -0.17, 0.56)], [0.058, 0.048, 0.036], mat=m_deep, n=10)
        add_sphere(f"hand_{tag}_orb", r=0.068, loc=(sx * 0.33, -0.19, 0.59), mat=m_core)
        add_ring(f"hand_{tag}_cuff", (sx * 0.30, -0.13, 0.54), 0.055, 0.012, segs=12, rot=(0.8, sx * 0.5, 0), mat=m_gold)

    finalize_and_preview("summon_espirito_chamas", target_h=1.02, rim_color=(1.0, 0.55, 0.15))


# ==============================================================================
# 4. INVOCADOR — COELHO LUNAR (astral_rabbit)
# ==============================================================================
def sculpt_astral_rabbit():
    clear_scene()
    m_fur   = make_mat("rab_pearl", 0xF8FAFC, roughness=0.52, metallic=0.04)
    m_pink  = make_mat("rab_pink",  0xF9A8D4, roughness=0.55)
    m_blush = make_mat("rab_blush", 0xF472B6, roughness=0.60)
    m_scarf = make_mat("rab_vio",   0x6D28D9, roughness=0.45, metallic=0.14)
    m_gold  = make_mat("rab_gold",  0xF59E0B, roughness=0.22, metallic=0.90)
    m_moon  = make_mat("rab_moon",  0xFDE68A, roughness=0.08, emission_hex=0xFACC15, emission_strength=3.0)
    m_star  = make_mat("rab_star",  0xF472B6, roughness=0.08, emission_hex=0xEC4899, emission_strength=2.8)
    m_eye   = make_mat("rab_eye",   0x1E102E, roughness=0.12)
    m_catch = make_mat("rab_catch", 0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.6)

    # Plump Adorable Chibi Rabbit Feet & Rounded Body
    for sx in (-1, 1):
        add_sphere(f"boot_{sx}", r=0.078, loc=(sx * 0.115, -0.045, 0.052), scale=(0.95, 1.45, 0.68), mat=m_fur)
        add_sphere(f"boot_{sx}_pad", r=0.045, loc=(sx * 0.115, -0.105, 0.042), scale=(0.85, 0.55, 0.65), mat=m_pink)

    add_loft("body_belly", [
        ring_ellipse((0, 0, 0.06), 0.175, 0.170, 18),
        ring_ellipse((0, 0, 0.21), 0.225, 0.215, 18),
        ring_ellipse((0, 0, 0.36), 0.195, 0.188, 18),
        ring_ellipse((0, 0, 0.45), 0.145, 0.140, 18),
    ], mat=m_fur)

    # Cozy Celestial Violet Scarf & Golden Crescent Moon Clasp
    add_ring("body_scarf", (0, 0, 0.445), 0.165, 0.042, segs=18, rot=(0, 0, 0), mat=m_scarf)
    add_ribbon("cape_scarf_l", [(0.08, 0.15, 0.43), (0.14, 0.25, 0.31), (0.18, 0.30, 0.18)], [0.075, 0.085, 0.045], 0.022, mat=m_scarf, side_vec=(1, 0, 0))
    add_ribbon("cape_scarf_r", [(-0.07, 0.15, 0.43), (-0.11, 0.24, 0.33), (-0.13, 0.28, 0.22)], [0.065, 0.075, 0.038], 0.022, mat=m_scarf, side_vec=(1, 0, 0))
    add_ring("body_moon_brooch", (0, -0.195, 0.425), 0.048, 0.013, segs=14, rot=(math.pi * 0.5, 0, 0), mat=m_gold)
    add_crystal("body_moon_gem", (0, -0.205, 0.425), scale=(0.025, 0.016, 0.035), mat=m_moon)

    # Cute Chubby Paws cradling a Glowing Starlight Healing Orb!
    for sx, tag in ((-1, "R"), (1, "L")):
        add_tube(f"arm_{tag}", [(sx * 0.17, -0.02, 0.38), (sx * 0.18, -0.14, 0.33), (sx * 0.11, -0.21, 0.31)], [0.058, 0.052, 0.048], mat=m_fur, n=12)
        add_sphere(f"hand_{tag}", r=0.052, loc=(sx * 0.095, -0.225, 0.31), mat=m_fur)
    add_sphere("hand_L_starorb", r=0.075, loc=(0, -0.265, 0.32), mat=m_star)
    add_ring("hand_L_orbring", (0, -0.265, 0.32), 0.105, 0.010, segs=16, rot=(0.45, 0.35, 0), mat=m_moon)

    # Big Expressive Chibi Rabbit Head
    add_sphere("head_main", r=0.225, loc=(0, -0.01, 0.64), scale=(1.08, 0.98, 0.92), segs=24, rings=18, mat=m_fur)
    # Tiny pink bunny nose + cheek blush + huge sparkly eyes!
    add_sphere("head_nose", r=0.026, loc=(0, -0.228, 0.620), scale=(1.25, 0.80, 0.80), mat=m_pink)
    add_crystal("head_crescent", (0, -0.218, 0.728), scale=(0.036, 0.014, 0.048), mat=m_moon)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.040, loc=(sx * 0.088, -0.200, 0.648), scale=(0.92, 0.55, 1.15), mat=m_eye)
        add_sphere(f"eye_iris_{sx}", r=0.024, loc=(sx * 0.088, -0.216, 0.635), scale=(0.90, 0.40, 0.85), mat=m_star)
        add_sphere(f"eye_catch_{sx}", r=0.013, loc=(sx * 0.076, -0.222, 0.664), mat=m_catch)
        add_sphere(f"blush_{sx}", r=0.034, loc=(sx * 0.138, -0.188, 0.602), scale=(1.20, 0.35, 0.62), mat=m_blush)

    # Tall Graceful Bunny Ears (one perked, one gently tipped for maximum charm!)
    add_tube(
        "ear_L",
        [(0.095, 0.0, 0.80), (0.145, 0.01, 0.98), (0.165, 0.03, 1.14), (0.155, 0.04, 1.22)],
        [0.056, 0.068, 0.054, 0.018],
        mat=m_fur,
        n=12,
    )
    add_tube(
        "ear_L_in",
        [(0.095, -0.028, 0.83), (0.142, -0.018, 0.99), (0.158, 0.002, 1.13)],
        [0.030, 0.038, 0.022],
        mat=m_pink,
        n=10,
    )
    add_tube(
        "ear_R",
        [(-0.095, 0.0, 0.80), (-0.150, 0.01, 0.97), (-0.215, -0.02, 1.09), (-0.255, -0.06, 1.04)],
        [0.056, 0.068, 0.054, 0.020],
        mat=m_fur,
        n=12,
    )
    add_tube(
        "ear_R_in",
        [(-0.095, -0.028, 0.83), (-0.148, -0.018, 0.97), (-0.205, -0.042, 1.06)],
        [0.030, 0.038, 0.022],
        mat=m_pink,
        n=10,
    )

    # Fluffy Cotton Tail & Floating Golden Lunar Halo behind head
    add_sphere("tail_puff", r=0.092, loc=(0, 0.23, 0.19), mat=m_fur)
    add_ring("head_lunar_halo", (0, 0.14, 0.78), 0.22, 0.015, segs=24, rot=(1.32, 0, 0), mat=m_moon)

    finalize_and_preview("astral_rabbit", target_h=0.95, rim_color=(1.0, 0.60, 0.88))


# ==============================================================================
# 5. INVOCADOR — TITÃ BEHEMOTH (summon_tita_behemoth)
# ==============================================================================
def sculpt_summon_tita_behemoth():
    clear_scene()
    m_obs   = make_mat("beh_obs",   0x1F1A1D, roughness=0.58, metallic=0.28)
    m_rock  = make_mat("beh_rock",  0x44403C, roughness=0.72, metallic=0.14)
    m_gold  = make_mat("beh_gold",  0xD97706, roughness=0.25, metallic=0.90)
    m_magma = make_mat("beh_magma", 0xDC2626, roughness=0.16, emission_hex=0xFF4500, emission_strength=2.0)
    m_hot   = make_mat("beh_hot",   0xFEF08A, roughness=0.08, emission_hex=0xFACC15, emission_strength=2.8)

    # Colossal Stomping Titan Legs
    for sx in (-1, 1):
        lx = sx * 0.175
        add_box(f"boot_{sx}", (0.19, 0.24, 0.11), (lx, -0.02, 0.055), bevel=0.026, mat=m_obs)
        add_box(f"leg_{sx}",  (0.165, 0.175, 0.28), (lx, 0.0, 0.22), bevel=0.028, mat=m_rock)
        add_crystal(f"knee_{sx}", (lx, -0.10, 0.25), scale=(0.045, 0.032, 0.068), mat=m_magma)

    # Massive Hulking Volcanic Behemoth Torso
    add_loft("torso_body", [
        ring_ellipse((0, 0, 0.30), 0.25, 0.21, 8),
        ring_ellipse((0, -0.02, 0.52), 0.36, 0.29, 8),
        ring_ellipse((0, -0.04, 0.76), 0.42, 0.32, 8),
        ring_ellipse((0, -0.02, 0.90), 0.28, 0.24, 8),
    ], mat=m_obs, smooth=False)

    # Glowing Volcanic Furnace Core on Chest + Gilded Rib Plates
    add_sphere("torso_furnace", r=0.155, loc=(0, -0.24, 0.62), scale=(1.05, 0.65, 1.10), mat=m_magma)
    add_crystal("torso_core_hot", (0, -0.32, 0.62), scale=(0.068, 0.035, 0.105), mat=m_hot)
    for rz in (0.54, 0.63, 0.71):
        add_box(f"torso_rib_{int(rz*100)}", (0.34, 0.05, 0.035), (0, -0.29, rz), bevel=0.008, mat=m_gold)

    # Colossal Armored Volcano Pauldrons with Erupting Magma Spires
    for sx in (-1, 1):
        add_box(f"pauld_{sx}", (0.28, 0.30, 0.24), (sx * 0.42, -0.02, 0.80), rot=(0, sx * -0.24, 0), bevel=0.038, mat=m_rock, smooth=False)
        add_box(f"pauld_trim_{sx}", (0.29, 0.31, 0.05), (sx * 0.42, -0.02, 0.69), rot=(0, sx * -0.24, 0), bevel=0.012, mat=m_gold)
        add_crystal(f"pauld_spire_{sx}", (sx * 0.46, 0.02, 0.99), scale=(0.068, 0.060, 0.175), rot=(0.12, sx * 0.26, 0), mat=m_magma)

    # Giant Crushing Arms & Incandescent Magma Fists
    for sx, tag in ((-1, "R"), (1, "L")):
        add_tube(f"arm_{tag}", [(sx * 0.40, -0.02, 0.72), (sx * 0.50, -0.10, 0.50), (sx * 0.44, -0.24, 0.30)], [0.115, 0.128, 0.145], mat=m_obs, n=8, smooth=False)
        add_box(f"hand_{tag}", (0.21, 0.23, 0.21), (sx * 0.44, -0.26, 0.26), bevel=0.032, mat=m_rock, smooth=False)
        add_ring(f"gaunt_{tag}", (sx * 0.45, -0.22, 0.38), 0.135, 0.022, segs=8, rot=(0.35, 0, 0), mat=m_gold, smooth=False)
        for k in range(3):
            add_crystal(f"hand_{tag}_knk_{k}", (sx * (0.37 + k * 0.065), -0.37, 0.25), scale=(0.026, 0.036, 0.042), mat=m_magma)

    # Fierce Horned Behemoth Head with Molten Jaw & Blazing Eyes
    add_box("head_skull", (0.30, 0.28, 0.26), (0, -0.14, 0.96), bevel=0.044, mat=m_obs, smooth=False)
    add_box("head_brow", (0.32, 0.14, 0.085), (0, -0.22, 1.04), rot=(0.18, 0, 0), bevel=0.018, mat=m_gold)
    add_box("head_jaw", (0.22, 0.14, 0.075), (0, -0.24, 0.85), bevel=0.015, mat=m_rock)
    add_box("head_maw_glow", (0.16, 0.06, 0.040), (0, -0.26, 0.89), bevel=0.008, mat=m_magma)
    for sx in (-1, 1):
        add_crystal(f"eye_{sx}", (sx * 0.082, -0.285, 0.975), scale=(0.040, 0.018, 0.026), rot=(0, sx * -0.22, 0), mat=m_hot)
        # Sweeping Titan Bull-Horns
        add_tube(
            f"horn_{sx}",
            [(sx * 0.13, -0.12, 1.04), (sx * 0.26, -0.16, 1.14), (sx * 0.30, -0.26, 1.24), (sx * 0.24, -0.32, 1.32)],
            [0.056, 0.046, 0.032, 0.010],
            mat=m_gold,
            n=8,
        )

    # Dorsal Volcanic Spines on Back (+Y)
    for k, (sz, sh) in enumerate([(0.84, 0.16), (0.64, 0.14), (0.46, 0.11)]):
        add_crystal(f"cape_spine_{k}", (0, 0.28, sz), scale=(0.065, 0.055, sh), rot=(-0.65, 0, 0), mat=m_magma if k < 2 else m_rock)

    finalize_and_preview("summon_tita_behemoth", target_h=1.18, rim_color=(1.0, 0.42, 0.12))


# ==============================================================================
# 6. NECROMANTE — ESQUELETO REANIMADO / SERVO (skeleton)
# ==============================================================================
def sculpt_skeleton():
    clear_scene()
    m_bone  = make_mat("skl_bone",  0xEFECE4, roughness=0.52, metallic=0.04)
    m_shade = make_mat("skl_shade", 0xCBC5B9, roughness=0.60, metallic=0.05)
    m_dark  = make_mat("skl_void",  0x120A1E, roughness=0.85)
    m_iron  = make_mat("skl_iron",  0x334155, roughness=0.36, metallic=0.82)
    m_plum  = make_mat("skl_plum",  0x581C87, roughness=0.58, metallic=0.10)
    m_soul  = make_mat("skl_soul",  0xE879F9, roughness=0.08, emission_hex=0xC026D3, emission_strength=3.4)

    # Chibi Skeleton Legs & Iron-Capped Greave Boots
    for sx in (-1, 1):
        lx = sx * 0.098
        add_sphere(f"boot_{sx}", r=0.058, loc=(lx, -0.025, 0.046), scale=(0.92, 1.28, 0.72), mat=m_iron)
        add_tube(f"leg_{sx}", [(lx, 0, 0.06), (lx, 0, 0.25)], [0.032, 0.034], mat=m_bone, n=10)
        add_sphere(f"knee_{sx}", r=0.042, loc=(lx, -0.01, 0.155), mat=m_shade)

    # Pelvis + Sculpted Spine + Ribcage with Glowing Necromantic Soul Core inside!
    add_box("body_pelvis", (0.21, 0.14, 0.075), (0, 0, 0.27), bevel=0.022, mat=m_bone)
    add_tube("body_spine", [(0, 0.02, 0.28), (0, 0.02, 0.54)], [0.036, 0.038], mat=m_shade, n=10)
    add_sphere("body_soul_core", r=0.078, loc=(0, -0.01, 0.41), mat=m_soul)
    for rz, rx in [(0.34, 0.125), (0.40, 0.148), (0.46, 0.152)]:
        add_ring(f"body_rib_{int(rz*100)}", (0, 0, rz), rx, 0.019, segs=16, rot=(0, 0, 0), mat=m_bone)
    # Tattered Necromancer Plum Waist Tabard & Shoulder Capelet
    add_box("body_tabard", (0.12, 0.028, 0.22), (0, -0.105, 0.18), rot=(0.12, 0, 0), bevel=0.008, mat=m_plum)
    add_ribbon("cape_tatter", [(0, 0.12, 0.48), (0, 0.20, 0.30), (0, 0.24, 0.12)], [0.22, 0.28, 0.18], 0.024, mat=m_plum, side_vec=(1, 0, 0))

    # Asymmetric Battered Iron Pauldron on Left Shoulder
    add_sphere("pauld_1", r=0.095, loc=(0.20, 0.0, 0.48), scale=(1.1, 1.0, 0.80), mat=m_iron)
    add_crystal("pauld_1_spk", (0.25, 0.0, 0.55), scale=(0.022, 0.022, 0.062), rot=(0, 0.45, 0), mat=m_iron)

    # Bony Arms: Right Arm holding Necromantic Scimitar/Blade; Left Arm holding Cracked Iron Buckler
    r_hand = Vector((-0.26, -0.16, 0.36))
    l_hand = Vector(( 0.26, -0.16, 0.38))
    add_tube("arm_R", [(-0.16, 0, 0.47), (-0.23, -0.07, 0.41), (-0.25, -0.14, 0.36)], [0.032, 0.028, 0.028], mat=m_bone, n=10)
    add_sphere("hand_R", r=0.042, loc=r_hand, mat=m_bone)
    _add_blade("sword_R", r_hand, (-0.12, -0.45, 0.88), length=0.44, width=0.052, mat_grip=m_plum, mat_guard=m_iron, mat_blade=m_iron)
    add_crystal("sword_R_rune", r_hand + Vector((-0.03, -0.10, 0.22)), scale=(0.018, 0.012, 0.045), mat=m_soul)

    add_tube("arm_L", [(0.16, 0, 0.47), (0.23, -0.07, 0.42), (0.25, -0.14, 0.38)], [0.032, 0.028, 0.028], mat=m_bone, n=10)
    add_sphere("hand_L", r=0.042, loc=l_hand, mat=m_bone)
    # Round Battered Iron Buckler with glowing magenta soul boss
    sh_c = l_hand + Vector((0.05, -0.06, 0.01))
    add_loft("shield_L_disc", [
        ring_ellipse(sh_c + Vector((0, 0.02, 0)), 0.145, 0.145, 14, rot=(math.pi * 0.5, 0, -0.35)),
        ring_ellipse(sh_c + Vector((0, -0.02, 0)), 0.140, 0.140, 14, rot=(math.pi * 0.5, 0, -0.35)),
    ], mat=m_iron)
    add_ring("shield_L_rim", sh_c + Vector((0, -0.015, 0)), 0.145, 0.018, segs=14, rot=(math.pi * 0.5, 0, -0.35), mat=m_plum)
    add_crystal("shield_L_boss", sh_c + Vector((0.01, -0.042, 0)), scale=(0.038, 0.022, 0.046), mat=m_soul)

    # Iconic Expressive Chibi Skull Head! (Rounded cranium + sculpted cheekbones + jaw + glowing soul eyes)
    add_sphere("head_cranium", r=0.215, loc=(0, 0, 0.72), scale=(1.02, 0.98, 0.94), segs=22, rings=16, mat=m_bone)
    add_box("head_jaw", (0.19, 0.15, 0.10), (0, -0.095, 0.575), bevel=0.032, mat=m_bone)
    # Teeth ridges
    for tx in (-0.055, -0.018, 0.018, 0.055):
        add_box(f"head_tooth_{int(tx*1000)}", (0.026, 0.024, 0.038), (tx, -0.172, 0.585), bevel=0.004, mat=m_shade)
    # Dark nasal cavity + dark sockets + blazing magenta soul pupils!
    add_crystal("head_nasal", (0, -0.212, 0.652), scale=(0.024, 0.016, 0.034), mat=m_dark)
    for sx in (-1, 1):
        add_sphere(f"head_sock_{sx}", r=0.056, loc=(sx * 0.076, -0.182, 0.708), scale=(1.02, 0.55, 1.05), mat=m_dark)
        add_sphere(f"eye_{sx}", r=0.028, loc=(sx * 0.076, -0.206, 0.708), scale=(0.95, 0.45, 0.95), mat=m_soul)
    # Small battered iron skullcap helmet rim
    add_sphere("helm_cap", r=0.224, loc=(0, 0.015, 0.785), scale=(1.03, 0.98, 0.66), segs=18, rings=10, mat=m_iron)
    add_ring("helm_rim", (0, 0.008, 0.775), 0.222, 0.018, segs=18, rot=(0.06, 0, 0), mat=m_plum)

    finalize_and_preview("skeleton", target_h=0.98, rim_color=(0.88, 0.35, 1.0))


# ==============================================================================
# 7. XAMÃ — TOTEM DA NASCENTE (totem_cura)
# ==============================================================================
def sculpt_totem_cura():
    clear_scene()
    m_wood  = make_mat("tot_wood",  0x6B4226, roughness=0.76)
    m_stone = make_mat("tot_stone", 0x475569, roughness=0.72, metallic=0.10)
    m_bone  = make_mat("tot_bone",  0xFEF3C7, roughness=0.48)
    m_jade  = make_mat("tot_jade",  0x0D9488, roughness=0.42, metallic=0.16)
    m_glow  = make_mat("tot_heal",  0x34D399, roughness=0.08, emission_hex=0x10B981, emission_strength=3.4)
    m_gold  = make_mat("tot_gold",  0xF59E0B, roughness=0.26, metallic=0.86)

    # Mossy octagonal carved stone plinth (stays grounded via base_ prefix)
    add_loft("base_plinth", [
        ring_ellipse((0, 0, 0.00), 0.30, 0.30, 8),
        ring_ellipse((0, 0, 0.10), 0.27, 0.27, 8),
        ring_ellipse((0, 0, 0.16), 0.21, 0.21, 8),
    ], mat=m_stone, smooth=False)
    add_ring("base_moss_ring", (0, 0, 0.115), 0.255, 0.022, segs=16, rot=(0, 0, 0), mat=m_jade)

    # Carved Spiritwood Totem Column with banded trim
    add_loft("body_pillar", [
        ring_ellipse((0, 0, 0.14), 0.165, 0.165, 12),
        ring_ellipse((0, 0, 0.42), 0.155, 0.155, 12),
        ring_ellipse((0, 0, 0.72), 0.170, 0.170, 12),
        ring_ellipse((0, 0, 0.84), 0.195, 0.195, 12),
    ], mat=m_wood)
    for rz in (0.28, 0.64):
        add_ring(f"body_band_{int(rz*100)}", (0, 0, rz), 0.172, 0.018, segs=14, rot=(0, 0, 0), mat=m_gold)

    # Serene Carved Bone Spirit Mask on front (-Y)
    add_box("body_mask", (0.24, 0.10, 0.30), (0, -0.15, 0.48), bevel=0.032, mat=m_bone)
    for sx in (-1, 1):
        add_crystal(f"body_eye_{sx}", (sx * 0.062, -0.205, 0.51), scale=(0.036, 0.016, 0.026), mat=m_glow)
        add_box(f"body_paint_{sx}", (0.055, 0.020, 0.022), (sx * 0.068, -0.202, 0.44), bevel=0.005, mat=m_jade)
        # Carved Jade Leaf-Wings spreading from sides
        add_ribbon(
            f"body_wing_{sx}",
            [(sx * 0.15, 0.0, 0.56), (sx * 0.30, 0.02, 0.64), (sx * 0.38, 0.04, 0.78)],
            [0.085, 0.110, 0.022],
            0.032,
            mat=m_jade,
            side_vec=(0, 1, 0),
        )
    add_crystal("body_mouth_gem", (0, -0.205, 0.39), scale=(0.032, 0.016, 0.040), mat=m_glow)

    # Spring Water Basin Crown + Floating Emerald Healing Lotus Crystal
    add_loft("head_basin", [
        ring_ellipse((0, 0, 0.82), 0.18, 0.18, 14),
        ring_ellipse((0, 0, 0.90), 0.25, 0.25, 14),
        ring_ellipse((0, 0, 0.94), 0.23, 0.23, 14),
    ], mat=m_stone)
    add_sphere("head_water_pool", r=0.19, loc=(0, 0, 0.91), scale=(1, 1, 0.28), mat=m_glow)
    add_crystal("head_apex_gem", (0, 0, 1.08), scale=(0.075, 0.075, 0.145), mat=m_glow)
    for sx in (-1, 1):
        add_sphere(f"head_orb_{sx}", r=0.048, loc=(sx * 0.24, -0.04, 1.04), mat=m_glow)

    finalize_and_preview("totem_cura", target_h=1.08, rim_color=(0.15, 1.0, 0.65))


# ==============================================================================
# 8. XAMÃ — TOTEM DO TROVÃO (totem_trovao)
# ==============================================================================
def sculpt_totem_trovao():
    clear_scene()
    m_wood  = make_mat("ttr_wood",  0x4A2B18, roughness=0.74)
    m_slate = make_mat("ttr_slate", 0x1E293B, roughness=0.58, metallic=0.26)
    m_bone  = make_mat("ttr_bone",  0xFEF3C7, roughness=0.46)
    m_brass = make_mat("ttr_brass", 0xF59E0B, roughness=0.22, metallic=0.90)
    m_volt  = make_mat("ttr_volt",  0xFEF08A, roughness=0.08, emission_hex=0xFACC15, emission_strength=3.6)
    m_teal  = make_mat("ttr_teal",  0x0D9488, roughness=0.48, metallic=0.14)

    # Dark Storm-Slate Base
    add_loft("base_plinth", [
        ring_ellipse((0, 0, 0.00), 0.30, 0.30, 6),
        ring_ellipse((0, 0, 0.11), 0.25, 0.25, 6),
        ring_ellipse((0, 0, 0.18), 0.19, 0.19, 6),
    ], mat=m_slate, smooth=False)
    add_ring("base_brass_ring", (0, 0, 0.13), 0.24, 0.020, segs=12, rot=(0, 0, 0), mat=m_brass)

    # Carved Thunderbird Totem Shaft
    add_loft("body_pillar", [
        ring_ellipse((0, 0, 0.16), 0.155, 0.155, 10),
        ring_ellipse((0, 0, 0.50), 0.148, 0.148, 10),
        ring_ellipse((0, 0, 0.82), 0.165, 0.165, 10),
    ], mat=m_wood)

    # Thunderbird Mask with Hooked Brass Beak & Storm Eyes
    add_box("body_mask", (0.24, 0.11, 0.28), (0, -0.145, 0.52), bevel=0.028, mat=m_bone)
    add_crystal("body_beak", (0, -0.235, 0.47), scale=(0.052, 0.095, 0.052), rot=(1.35, 0, 0), mat=m_brass)
    for sx in (-1, 1):
        add_crystal(f"body_eye_{sx}", (sx * 0.068, -0.205, 0.56), scale=(0.038, 0.018, 0.026), rot=(0, sx * -0.22, 0), mat=m_volt)
        # Jagged Thunderbird Wing-Blades spreading wide!
        add_box(f"body_wing_top_{sx}", (0.26, 0.045, 0.085), (sx * 0.27, 0.02, 0.66), rot=(0, sx * -0.32, 0), bevel=0.010, mat=m_teal, smooth=False)
        add_box(f"body_wing_mid_{sx}", (0.22, 0.042, 0.070), (sx * 0.24, 0.02, 0.55), rot=(0, sx * -0.22, 0), bevel=0.010, mat=m_brass, smooth=False)
        add_box(f"body_wing_low_{sx}", (0.16, 0.038, 0.060), (sx * 0.20, 0.02, 0.45), rot=(0, sx * -0.12, 0), bevel=0.008, mat=m_wood, smooth=False)

    # Twin Brass Lightning Prongs & Floating Crackling Storm Crystal at Top
    for sx in (-1, 1):
        add_tube(f"head_prong_{sx}", [(sx * 0.11, 0, 0.80), (sx * 0.18, 0, 0.96), (sx * 0.12, 0, 1.12)], [0.028, 0.024, 0.012], mat=m_brass, n=8)
    add_crystal("head_storm_gem", (0, 0, 1.04), scale=(0.082, 0.082, 0.165), mat=m_volt)
    add_ring("head_arc_ring", (0, 0, 1.02), 0.22, 0.014, segs=18, rot=(0.45, 0.35, 0), mat=m_volt)

    finalize_and_preview("totem_trovao", target_h=1.12, rim_color=(1.0, 0.90, 0.20))


# ==============================================================================
# 9. XAMÃ — TOTEM GUARDIÃO (totem_pedra)
# ==============================================================================
def sculpt_totem_pedra():
    clear_scene()
    m_rock  = make_mat("tpd_rock",  0x57534E, roughness=0.76, metallic=0.10)
    m_dark  = make_mat("tpd_dark",  0x292524, roughness=0.68, metallic=0.18)
    m_bone  = make_mat("tpd_bone",  0xE7E5E4, roughness=0.52)
    m_gold  = make_mat("tpd_gold",  0xD97706, roughness=0.26, metallic=0.88)
    m_amber = make_mat("tpd_amber", 0xFBBF24, roughness=0.08, emission_hex=0xF59E0B, emission_strength=3.4)

    # Heavy Fortress Granite Plinth
    add_box("base_step1", (0.52, 0.52, 0.10), (0, 0, 0.05), bevel=0.024, mat=m_dark, smooth=False)
    add_box("base_step2", (0.42, 0.42, 0.08), (0, 0, 0.14), bevel=0.020, mat=m_rock, smooth=False)

    # Monolithic Carved Guardian Pillar
    add_loft("body_monolith", [
        ring_ellipse((0, 0, 0.16), 0.21, 0.19, 8),
        ring_ellipse((0, 0, 0.52), 0.22, 0.20, 8),
        ring_ellipse((0, 0, 0.86), 0.20, 0.18, 8),
        ring_ellipse((0, 0, 0.98), 0.14, 0.14, 8),
    ], mat=m_rock, smooth=False)

    # Heavy Ancestral Bear-Guardian Stone Mask + Carved Nose, Cheek Runes & Glowing Amber Eyes
    add_box("body_mask", (0.28, 0.12, 0.34), (0, -0.17, 0.54), bevel=0.032, mat=m_bone, smooth=False)
    add_box("body_brow", (0.30, 0.14, 0.075), (0, -0.18, 0.68), bevel=0.016, mat=m_gold, smooth=False)
    add_box("body_nose", (0.065, 0.055, 0.105), (0, -0.232, 0.525), bevel=0.012, mat=m_rock, smooth=False)
    add_crystal("body_mouth_rune", (0, -0.236, 0.425), scale=(0.055, 0.018, 0.028), mat=m_amber)
    for sx in (-1, 1):
        add_crystal(f"body_eye_{sx}", (sx * 0.072, -0.235, 0.59), scale=(0.038, 0.016, 0.026), mat=m_amber)
        add_box(f"body_cheek_{sx}", (0.055, 0.022, 0.022), (sx * 0.085, -0.230, 0.495), bevel=0.004, mat=m_gold, smooth=False)
        # Flanking Carved Stone Bastion Shields
        add_box(f"body_shield_{sx}", (0.10, 0.22, 0.42), (sx * 0.26, -0.02, 0.52), rot=(0, sx * -0.10, 0), bevel=0.022, mat=m_dark, smooth=False)
        add_crystal(f"body_sh_rune_{sx}", (sx * 0.315, -0.02, 0.54), scale=(0.016, 0.045, 0.095), mat=m_amber)

    # Floating Amber Aegis Halo & Crown Gem
    add_crystal("head_crown", (0, 0, 1.06), scale=(0.078, 0.078, 0.135), mat=m_amber)
    add_ring("head_aegis_ring", (0, 0, 0.92), 0.28, 0.022, segs=12, rot=(0.15, 0, 0), mat=m_gold, smooth=False)

    finalize_and_preview("totem_pedra", target_h=1.08, rim_color=(1.0, 0.72, 0.25))


# ==============================================================================
# 10. ARTÍFICE — TORRETA BALISTA (torreta_balista)
# ==============================================================================
def sculpt_torreta_balista():
    clear_scene()
    m_steel = make_mat("bal_steel", 0x475569, roughness=0.30, metallic=0.86)
    m_dark  = make_mat("bal_dark",  0x1E293B, roughness=0.38, metallic=0.78)
    m_blue  = make_mat("bal_blue",  0x0284C7, roughness=0.42, metallic=0.32)
    m_brass = make_mat("bal_brass", 0xF59E0B, roughness=0.24, metallic=0.92)
    m_cyan  = make_mat("bal_cyan",  0x38BDF8, roughness=0.08, emission_hex=0x0EA5E9, emission_strength=3.6)

    # Armored 3-Leg Hextech Tripod Base (anchored via base_ prefix!)
    add_loft("base_hub", [
        ring_ellipse((0, 0, 0.18), 0.15, 0.15, 12),
        ring_ellipse((0, 0, 0.34), 0.13, 0.13, 12),
    ], mat=m_dark)
    add_ring("base_turntable", (0, 0, 0.34), 0.155, 0.024, segs=16, rot=(0, 0, 0), mat=m_brass)
    for k in range(3):
        a = -math.pi * 0.5 + k * (2.0 * math.pi / 3.0)
        fx, fy = math.cos(a) * 0.34, math.sin(a) * 0.34
        add_tube(f"base_leg_{k}", [(math.cos(a) * 0.10, math.sin(a) * 0.10, 0.26), (fx * 0.75, fy * 0.75, 0.14), (fx, fy, 0.04)], [0.048, 0.040, 0.036], mat=m_steel, n=8)
        add_box(f"base_foot_{k}", (0.11, 0.11, 0.05), (fx, fy, 0.025), rot=(0, 0, a), bevel=0.012, mat=m_brass)

    # Swiveling Armored Ballista Turret Chassis (faces -Y FRONT!)
    add_box("head_chassis", (0.26, 0.44, 0.18), (0, -0.02, 0.48), bevel=0.028, mat=m_blue)
    add_box("head_rail", (0.12, 0.58, 0.075), (0, -0.10, 0.58), bevel=0.014, mat=m_steel)
    add_box("head_shield_front", (0.24, 0.045, 0.22), (0, -0.24, 0.50), rot=(0.18, 0, 0), bevel=0.014, mat=m_steel)
    # Brass Side Gears & Targeting Scope
    for sx in (-1, 1):
        add_ring(f"head_gear_{sx}", (sx * 0.15, 0.04, 0.48), 0.095, 0.020, segs=10, rot=(0, math.pi * 0.5, 0), mat=m_brass, smooth=False)
    add_tube("head_scope", [(0.11, 0.06, 0.65), (0.11, -0.14, 0.65)], [0.036, 0.042], mat=m_brass, n=12)
    add_sphere("head_scope_lens", r=0.036, loc=(0.11, -0.155, 0.65), scale=(1, 0.45, 1), mat=m_cyan)

    # Twin Heavy Curved Crossbow Limbs + Glowing Bowstring + Loaded Arcane Bolt!
    for sx in (-1, 1):
        add_tube(
            f"head_bow_{sx}",
            [(sx * 0.10, -0.22, 0.56), (sx * 0.28, -0.16, 0.57), (sx * 0.40, -0.02, 0.58)],
            [0.044, 0.038, 0.024],
            mat=m_brass,
            n=8,
        )
        add_sphere(f"head_tip_{sx}", r=0.036, loc=(sx * 0.40, -0.02, 0.58), mat=m_cyan)
        add_tube(f"head_string_{sx}", [(sx * 0.40, -0.02, 0.58), (0, 0.14, 0.62)], [0.010, 0.010], mat=m_cyan, n=6)

    # Glowing Charged Arcane Ballista Bolt on rail (pointing cleanly forward along -Y!)
    add_tube("head_bolt_shaft", [(0, 0.14, 0.625), (0, -0.34, 0.625)], [0.020, 0.020], mat=m_steel, n=8)
    add_crystal("head_bolt_tip", (0, -0.40, 0.625), scale=(0.046, 0.028, 0.125), rot=(math.pi * 0.5, 0, 0), mat=m_cyan)

    finalize_and_preview("torreta_balista", target_h=0.88, rim_color=(0.20, 0.85, 1.0))


# ==============================================================================
# 11. ARTÍFICE — BOBINA VOLTAICA (bobina_tesla)
# ==============================================================================
def sculpt_bobina_tesla():
    clear_scene()
    m_steel  = make_mat("tes_steel",  0x334155, roughness=0.32, metallic=0.86)
    m_blue   = make_mat("tes_blue",   0x0284C7, roughness=0.44, metallic=0.30)
    m_brass  = make_mat("tes_brass",  0xF59E0B, roughness=0.22, metallic=0.92)
    m_copper = make_mat("tes_copper", 0xD97706, roughness=0.28, metallic=0.88)
    m_volt   = make_mat("tes_volt",   0xFEF08A, roughness=0.08, emission_hex=0xFACC15, emission_strength=3.8)
    m_cyan   = make_mat("tes_cyan",   0x38BDF8, roughness=0.08, emission_hex=0x0EA5E9, emission_strength=3.2)

    # Industrial Armored Base & Stabilizer Legs (anchored on Root)
    add_loft("base_pedestal", [
        ring_ellipse((0, 0, 0.00), 0.30, 0.30, 12),
        ring_ellipse((0, 0, 0.12), 0.26, 0.26, 12),
        ring_ellipse((0, 0, 0.22), 0.19, 0.19, 12),
    ], mat=m_steel)
    add_ring("base_trim", (0, 0, 0.13), 0.265, 0.022, segs=16, rot=(0, 0, 0), mat=m_blue)
    for k in range(4):
        a = math.pi * 0.25 + k * math.pi * 0.5
        add_box(f"base_strut_{k}", (0.10, 0.16, 0.11), (math.cos(a) * 0.26, math.sin(a) * 0.26, 0.06), rot=(0, 0, a + math.pi * 0.5), bevel=0.016, mat=m_brass)

    # Central Glowing Energy Conduit & 3 Stacked Copper Induction Coils
    add_tube("body_conduit", [(0, 0, 0.20), (0, 0, 0.86)], [0.085, 0.068], mat=m_cyan, n=14)
    for rz, rad in [(0.34, 0.195), (0.50, 0.175), (0.66, 0.155)]:
        add_ring(f"body_coil_{int(rz*100)}", (0, 0, rz), rad, 0.036, segs=20, rot=(0, 0, 0), mat=m_copper)
        add_ring(f"body_insul_{int(rz*100)}", (0, 0, rz + 0.055), rad * 0.72, 0.018, segs=16, rot=(0, 0, 0), mat=m_steel)

    # Twin Side Brass Capacitor Rods
    for sx in (-1, 1):
        add_tube(f"body_rod_{sx}", [(sx * 0.23, 0, 0.16), (sx * 0.25, 0, 0.62), (sx * 0.18, 0, 0.84)], [0.024, 0.022, 0.016], mat=m_brass, n=8)
        add_sphere(f"body_rod_tip_{sx}", r=0.042, loc=(sx * 0.18, 0, 0.86), mat=m_volt)

    # Apex Brass Toroid Crown & Blazing Electric Plasma Orb
    add_ring("head_toroid", (0, 0, 0.82), 0.165, 0.036, segs=20, rot=(0, 0, 0), mat=m_brass)
    add_sphere("head_plasma_orb", r=0.145, loc=(0, 0, 0.98), segs=20, rings=14, mat=m_volt)
    add_ring("head_arc_1", (0, 0, 0.98), 0.23, 0.014, segs=20, rot=(0.65, 0.35, 0), mat=m_cyan)
    add_ring("head_arc_2", (0, 0, 0.98), 0.21, 0.014, segs=20, rot=(-0.55, -0.45, 0), mat=m_volt)

    finalize_and_preview("bobina_tesla", target_h=1.10, rim_color=(1.0, 0.88, 0.25))


# ==============================================================================
# 12. ARTÍFICE — DRONE REPARADOR (drone_medico)
# ==============================================================================
def sculpt_drone_medico():
    clear_scene()
    m_white = make_mat("drn_white", 0xF1F5F9, roughness=0.32, metallic=0.18)
    m_blue  = make_mat("drn_blue",  0x0284C7, roughness=0.40, metallic=0.35)
    m_steel = make_mat("drn_steel", 0x334155, roughness=0.30, metallic=0.84)
    m_brass = make_mat("drn_brass", 0xF59E0B, roughness=0.22, metallic=0.90)
    m_visor = make_mat("drn_visor", 0x0F172A, roughness=0.12, metallic=0.45)
    m_cyan  = make_mat("drn_cyan",  0x38BDF8, roughness=0.08, emission_hex=0x0EA5E9, emission_strength=3.4)
    m_heal  = make_mat("drn_heal",  0x34D399, roughness=0.08, emission_hex=0x10B981, emission_strength=3.4)

    # Subtle Hovering Anti-Grav Ground Emitter Ring at Z=0.04 so it floats gracefully above pedestal
    add_ring("base_hover_ring", (0, 0, 0.05), 0.16, 0.016, segs=18, rot=(0, 0, 0), mat=m_cyan)

    # Cute Rounded Chibi Medic-Bot Hull floating at Z=0.58
    add_sphere("body_hull", r=0.225, loc=(0, 0, 0.58), scale=(1.05, 0.98, 0.92), segs=24, rings=18, mat=m_white)
    add_ring("body_waist_trim", (0, 0, 0.52), 0.225, 0.022, segs=22, rot=(0, 0, 0), mat=m_blue)
    add_sphere("body_top_cap", r=0.175, loc=(0, 0, 0.72), scale=(1.0, 0.96, 0.52), segs=20, rings=12, mat=m_blue)

    # Friendly Dark Visor Faceplate (clean oval screen protruding ahead of white hull) + Glowing Cyan Eye!
    add_sphere("head_visor", r=0.135, loc=(0, -0.168, 0.59), scale=(1.12, 0.52, 0.64), segs=20, rings=14, mat=m_visor)
    add_sphere("eye_main", r=0.046, loc=(0, -0.240, 0.59), scale=(1.25, 0.42, 0.85), mat=m_cyan)
    # Glowing Emerald Cross Emblem on top-front brow
    add_box("head_cross_h", (0.095, 0.026, 0.032), (0, -0.155, 0.735), rot=(-0.42, 0, 0), bevel=0.005, mat=m_heal)
    add_box("head_cross_v", (0.032, 0.026, 0.095), (0, -0.155, 0.735), rot=(-0.42, 0, 0), bevel=0.005, mat=m_heal)
    # Cute Brass Top Antenna with glowing beacon
    add_tube("head_ant", [(0, 0.02, 0.78), (0, 0.04, 0.94)], [0.016, 0.012], mat=m_brass, n=8)
    add_sphere("head_beacon", r=0.036, loc=(0, 0.04, 0.96), mat=m_heal)

    # Twin Side Brass-Ringed Hover Thruster Pods (mapped to Arm_R / Arm_L for bobbing motion!)
    for sx, tag in ((-1, "R"), (1, "L")):
        add_tube(f"arm_{tag}_strut", [(sx * 0.21, 0, 0.60), (sx * 0.32, 0, 0.62)], [0.028, 0.024], mat=m_steel, n=8)
        add_ring(f"arm_{tag}_shroud", (sx * 0.36, 0, 0.62), 0.095, 0.022, segs=16, rot=(0, 0, 0), mat=m_brass)
        add_sphere(f"arm_{tag}_jet", r=0.058, loc=(sx * 0.36, 0, 0.59), scale=(1, 1, 0.55), mat=m_cyan)

    # Underside Nano-Repair Emitter Dish & Delicate Mechanical Manipulator Claws
    add_loft("body_emitter", [
        ring_ellipse((0, 0, 0.38), 0.10, 0.10, 14),
        ring_ellipse((0, 0, 0.30), 0.065, 0.065, 14),
    ], mat=m_steel)
    add_sphere("body_beam_core", r=0.055, loc=(0, 0, 0.28), mat=m_heal)
    for sx in (-1, 1):
        add_tube(f"body_claw_{sx}", [(sx * 0.08, -0.04, 0.36), (sx * 0.11, -0.09, 0.28), (sx * 0.06, -0.10, 0.22)], [0.018, 0.015, 0.010], mat=m_brass, n=6)

    finalize_and_preview("drone_medico", target_h=0.96, rim_color=(0.20, 0.95, 0.85))


# ==============================================================================
# 13. CANHONEIRO — BARRIL DE PÓLVORA (barril_polvora)
# ==============================================================================
def sculpt_barril_polvora():
    clear_scene()
    m_wood  = make_mat("br_wood",  0x854D27, roughness=0.72)
    m_wood2 = make_mat("br_wood2", 0x6B3B1B, roughness=0.76)
    m_iron  = make_mat("br_iron",  0x1E293B, roughness=0.34, metallic=0.84)
    m_brass = make_mat("br_brass", 0xF59E0B, roughness=0.24, metallic=0.90)
    m_red   = make_mat("br_red",   0xDC2626, roughness=0.45, metallic=0.14)
    m_rope  = make_mat("br_rope",  0xD6C4A1, roughness=0.80)
    m_spark = make_mat("br_spark", 0xFB923C, roughness=0.08, emission_hex=0xFF5722, emission_strength=3.8)
    m_hot   = make_mat("br_hot",   0xFEF08A, roughness=0.06, emission_hex=0xFACC15, emission_strength=4.0)

    # Plump Stylized Oak Gunpowder Keg
    add_loft("base_keg_body", [
        ring_ellipse((0, 0, 0.00), 0.22, 0.22, 18),
        ring_ellipse((0, 0, 0.14), 0.27, 0.27, 18),
        ring_ellipse((0, 0, 0.34), 0.30, 0.30, 18),
        ring_ellipse((0, 0, 0.54), 0.27, 0.27, 18),
        ring_ellipse((0, 0, 0.68), 0.22, 0.22, 18),
    ], mat=m_wood)

    # Vertical Wooden Stave Ribs around the barrel for crisp sculpted detail
    for k in range(10):
        a = k * (2.0 * math.pi / 10.0)
        add_tube(
            f"base_stave_{k}",
            [
                (math.cos(a) * 0.225, math.sin(a) * 0.225, 0.02),
                (math.cos(a) * 0.298, math.sin(a) * 0.298, 0.34),
                (math.cos(a) * 0.225, math.sin(a) * 0.225, 0.66),
            ],
            [0.016, 0.018, 0.016],
            mat=m_wood2,
            n=6,
        )

    # 3 Heavy Riveted Iron & Brass Hoops
    for rz, rad, mat_h in [(0.09, 0.258, m_iron), (0.34, 0.306, m_brass), (0.59, 0.258, m_iron)]:
        add_ring(f"base_hoop_{int(rz*100)}", (0, 0, rz), rad, 0.022, segs=20, rot=(0, 0, 0), mat=mat_h)
    add_ring("base_lid_rim", (0, 0, 0.68), 0.225, 0.018, segs=18, rot=(0, 0, 0), mat=m_brass)

    # Front Crimson Hazard Emblem + Glowing Flame Signet (-Y)
    add_sphere("body_emblem_bg", r=0.115, loc=(0, -0.295, 0.34), scale=(1.0, 0.32, 1.0), mat=m_red)
    add_crystal("body_emblem_flm", (0, -0.325, 0.35), scale=(0.048, 0.022, 0.075), mat=m_spark)

    # Curved Burning Rope Fuse & Blazing Sizzling Spark on Top!
    add_box("head_bung", (0.09, 0.09, 0.05), (0, 0, 0.70), bevel=0.014, mat=m_iron)
    add_tube("head_fuse", [(0, 0, 0.71), (0.03, -0.02, 0.80), (0.10, -0.05, 0.87), (0.14, -0.07, 0.84)], [0.020, 0.018, 0.016, 0.014], mat=m_rope, n=8)
    add_sphere("head_spark_core", r=0.048, loc=(0.15, -0.075, 0.84), mat=m_hot)
    for k in range(4):
        a = k * math.pi * 0.5
        add_crystal(f"head_spark_{k}", (0.15 + math.cos(a) * 0.05, -0.075 + math.sin(a) * 0.05, 0.86), scale=(0.024, 0.024, 0.068), rot=(math.sin(a) * 0.7, -math.cos(a) * 0.7, 0), mat=m_spark)

    finalize_and_preview("barril_polvora", target_h=0.82, rim_color=(1.0, 0.45, 0.15))


# ==============================================================================
# 14. CANHONEIRO — BARRIL DE ESTILHAÇOS (barril_polvora_shrapnel)
# ==============================================================================
def sculpt_barril_polvora_shrapnel():
    clear_scene()
    m_steel = make_mat("sh_steel", 0x334155, roughness=0.30, metallic=0.86)
    m_dark  = make_mat("sh_dark",  0x18181B, roughness=0.40, metallic=0.78)
    m_brass = make_mat("sh_brass", 0xF59E0B, roughness=0.22, metallic=0.92)
    m_amber = make_mat("sh_amber", 0xFBBF24, roughness=0.08, emission_hex=0xF59E0B, emission_strength=3.6)
    m_hot   = make_mat("sh_hot",   0xFEF08A, roughness=0.06, emission_hex=0xFACC15, emission_strength=4.0)

    # Reinforced Armored Steel Fragmentation Drum
    add_loft("base_hull", [
        ring_ellipse((0, 0, 0.00), 0.24, 0.24, 12),
        ring_ellipse((0, 0, 0.14), 0.28, 0.28, 12),
        ring_ellipse((0, 0, 0.36), 0.30, 0.30, 12),
        ring_ellipse((0, 0, 0.56), 0.28, 0.28, 12),
        ring_ellipse((0, 0, 0.68), 0.23, 0.23, 12),
    ], mat=m_steel, smooth=False)

    # Heavy Brass Hazard Rings + Glowing Molten Core Slits
    for rz, rad in [(0.11, 0.282), (0.36, 0.308), (0.58, 0.278)]:
        add_ring(f"base_band_{int(rz*100)}", (0, 0, rz), rad, 0.025, segs=12, rot=(0, 0, 0), mat=m_brass, smooth=False)

    # Ring of 8 Razor Metal Fragmentation Spikes + Glowing Vents around circumference!
    for k in range(8):
        a = k * (math.pi * 0.25)
        sx, sy = math.cos(a), math.sin(a)
        add_crystal(
            f"body_spike_{k}",
            (sx * 0.355, sy * 0.355, 0.36),
            scale=(0.038, 0.038, 0.115),
            rot=(-sy * math.pi * 0.5, sx * math.pi * 0.5, 0),
            mat=m_dark,
        )
        if k % 2 == 0:
            add_crystal(f"body_vent_{k}", (sx * 0.295, sy * 0.295, 0.24), scale=(0.032, 0.032, 0.055), mat=m_amber)

    # High-Explosive Armored Cap + Sizzling Amber Detonator Fuse
    add_loft("head_cap", [
        ring_ellipse((0, 0, 0.68), 0.20, 0.20, 10),
        ring_ellipse((0, 0, 0.76), 0.13, 0.13, 10),
    ], mat=m_dark, smooth=False)
    add_tube("head_fuse", [(0, 0, 0.75), (-0.04, -0.02, 0.85), (-0.11, -0.05, 0.90)], [0.020, 0.017, 0.014], mat=m_brass, n=8)
    add_sphere("head_spark_core", r=0.052, loc=(-0.12, -0.055, 0.90), mat=m_hot)
    for k in range(4):
        a = k * math.pi * 0.5
        add_crystal(f"head_spark_{k}", (-0.12 + math.cos(a) * 0.055, -0.055 + math.sin(a) * 0.055, 0.92), scale=(0.026, 0.026, 0.072), rot=(math.sin(a) * 0.7, -math.cos(a) * 0.7, 0), mat=m_amber)

    finalize_and_preview("barril_polvora_shrapnel", target_h=0.84, rim_color=(1.0, 0.78, 0.20))


# ==============================================================================
# 15. CANHONEIRO — BARRIL GRAVITACIONAL (barril_polvora_gravity)
# ==============================================================================
def sculpt_barril_polvora_gravity():
    clear_scene()
    m_void  = make_mat("gv_void",  0x1E1B4B, roughness=0.34, metallic=0.72)
    m_dark  = make_mat("gv_dark",  0x0F0A1E, roughness=0.45, metallic=0.60)
    m_brass = make_mat("gv_brass", 0xF59E0B, roughness=0.22, metallic=0.92)
    m_vio   = make_mat("gv_vio",   0xC084FC, roughness=0.08, emission_hex=0x9333EA, emission_strength=3.6)
    m_core  = make_mat("gv_core",  0xF5D0FE, roughness=0.06, emission_hex=0xD946EF, emission_strength=4.0)

    # Bottom & Top Containment End-Caps connected by 4 Arcane Rib Struts!
    add_loft("base_cap_bot", [
        ring_ellipse((0, 0, 0.00), 0.25, 0.25, 14),
        ring_ellipse((0, 0, 0.14), 0.27, 0.27, 14),
        ring_ellipse((0, 0, 0.20), 0.22, 0.22, 14),
    ], mat=m_void)
    add_ring("base_ring_bot", (0, 0, 0.15), 0.278, 0.022, segs=18, rot=(0, 0, 0), mat=m_brass)

    add_loft("head_cap_top", [
        ring_ellipse((0, 0, 0.56), 0.22, 0.22, 14),
        ring_ellipse((0, 0, 0.64), 0.27, 0.27, 14),
        ring_ellipse((0, 0, 0.74), 0.20, 0.20, 14),
    ], mat=m_void)
    add_ring("head_ring_top", (0, 0, 0.63), 0.278, 0.022, segs=18, rot=(0, 0, 0), mat=m_brass)

    # 4 Curved Containment Cage Ribs exposing the Glowing Gravity Singularity inside!
    for k in range(4):
        a = math.pi * 0.25 + k * math.pi * 0.5
        add_tube(
            f"body_rib_{k}",
            [
                (math.cos(a) * 0.22, math.sin(a) * 0.22, 0.16),
                (math.cos(a) * 0.28, math.sin(a) * 0.28, 0.38),
                (math.cos(a) * 0.22, math.sin(a) * 0.22, 0.60),
            ],
            [0.032, 0.036, 0.032],
            mat=m_dark,
            n=8,
        )

    # Suspended Singularity Core + Orbiting Gyroscopic Rings!
    add_sphere("body_singularity", r=0.145, loc=(0, 0, 0.38), segs=20, rings=14, mat=m_vio)
    add_crystal("body_sing_inner", (0, 0, 0.38), scale=(0.095, 0.095, 0.165), mat=m_core)
    add_ring("body_gyro_1", (0, 0, 0.38), 0.33, 0.016, segs=24, rot=(0.45, 0.32, 0), mat=m_brass)
    add_ring("body_gyro_2", (0, 0, 0.38), 0.31, 0.014, segs=24, rot=(-0.52, -0.28, 0), mat=m_vio)

    # Top Gravity Beacon Crystal
    add_crystal("head_beacon", (0, 0, 0.86), scale=(0.056, 0.056, 0.115), mat=m_core)

    finalize_and_preview("barril_polvora_gravity", target_h=0.86, rim_color=(0.75, 0.30, 1.0))


if __name__ == "__main__":
    only = set(sys.argv[sys.argv.index("--") + 1:]) if "--" in sys.argv else None
    batch = [
        ("summon_lobo_astral",      sculpt_summon_lobo_astral),
        ("summon_guardiao_rocha",   sculpt_summon_guardiao_rocha),
        ("summon_espirito_chamas",  sculpt_summon_espirito_chamas),
        ("astral_rabbit",           sculpt_astral_rabbit),
        ("summon_tita_behemoth",    sculpt_summon_tita_behemoth),
        ("skeleton",                sculpt_skeleton),
        ("totem_cura",              sculpt_totem_cura),
        ("totem_trovao",            sculpt_totem_trovao),
        ("totem_pedra",             sculpt_totem_pedra),
        ("torreta_balista",         sculpt_torreta_balista),
        ("bobina_tesla",            sculpt_bobina_tesla),
        ("drone_medico",            sculpt_drone_medico),
        ("barril_polvora",          sculpt_barril_polvora),
        ("barril_polvora_shrapnel", sculpt_barril_polvora_shrapnel),
        ("barril_polvora_gravity",  sculpt_barril_polvora_gravity),
    ]
    for key, fn in batch:
        if only and key not in only:
            continue
        fn()
    print(f"\n=== SUMMON SCULPT COMPLETE ({len(batch)} models) ===")
