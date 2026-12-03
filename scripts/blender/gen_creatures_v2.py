"""
KazCampaign 3D Monster Sculptor v2 (Blender 5.3)
Replaces all mismatched Quaternius/KayKit placeholders and shared generic meshes with
bespoke, anatomically authentic, unmistakable stylized RPG miniatures.
All models face -Y in Blender (+Z in Three.js) with wings/capes strictly at +Y (BACK).
"""
import math
import os
import sys
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from sculpt_utils import (
    clear_scene,
    mat,
    add_box,
    add_cylinder,
    add_cone,
    add_sphere,
    add_icosphere,
    add_torus,
    add_crystal_prism,
    add_blade,
    add_tube_path,
    add_lathe,
    add_cape,
    add_bat_wing,
    add_feather_wing,
    add_razor_wing,
    add_gear,
    add_shield,
    add_drake_head,
    finalize_and_export,
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))


def _out(name):
    return os.path.join(OUT_DIR, f"{name}.glb")


# ===========================================================================
# PART 1: SPECIFICALLY REQUESTED CREATURE REDESIGNS
# ===========================================================================

def build_volcanic_drake():
    """TRUE winged four-legged Volcanic Drake (NOT a T-Rex!)."""
    clear_scene()
    m_scale = mat("vd_scale", 0x6b1515, roughness=0.52, metallic=0.15)
    m_belly = mat("vd_belly", 0x261d1c, roughness=0.72)
    m_horn = mat("vd_horn", 0x1c1917, roughness=0.40, metallic=0.35)
    m_magma = mat("vd_magma", 0xff6b00, roughness=0.18, emission=0xff5500, emission_strength=2.6)
    m_mem = mat("vd_mem", 0x991b1b, roughness=0.45, emission=0xdc2626, emission_strength=0.65)

    # Sinuous quadrupedal dragon body (sloped chest -> muscular hips)
    add_tube_path(
        "body",
        [(0, -0.30, 0.42), (0, -0.05, 0.38), (0, 0.24, 0.34), (0, 0.44, 0.30)],
        [0.18, 0.21, 0.17, 0.12],
        sides=10,
        m=m_scale,
        squash=(1.15, 0.92),
    )
    # Armored molten belly plates
    add_tube_path(
        "belly",
        [(0, -0.26, 0.31), (0, 0.0, 0.27), (0, 0.26, 0.25)],
        [0.13, 0.15, 0.11],
        sides=8,
        m=m_belly,
        squash=(1.1, 0.65),
    )
    # Glowing magma dorsal vents along spine
    for idx, (yy, zz, hh) in enumerate([(-0.18, 0.56, 0.14), (-0.02, 0.55, 0.16), (0.14, 0.51, 0.14), (0.30, 0.45, 0.11)]):
        add_cone(f"spine_{idx}", r=0.04, depth=hh, verts=4, loc=(0, yy, zz), rot=(-0.35, 0, 0), m=m_magma if idx % 2 == 0 else m_horn)

    # Four muscular clawed dragon legs (splayed quadrupedal stance)
    for sx in (-1, 1):
        # Front legs
        add_tube_path(
            f"fleg_{sx}",
            [(sx * 0.19, -0.22, 0.38), (sx * 0.26, -0.26, 0.20), (sx * 0.23, -0.32, 0.04)],
            [0.085, 0.062, 0.055],
            sides=8,
            m=m_scale,
        )
        # Rear haunches & legs
        add_tube_path(
            f"bleg_{sx}",
            [(sx * 0.17, 0.26, 0.35), (sx * 0.25, 0.34, 0.20), (sx * 0.21, 0.28, 0.04)],
            [0.095, 0.068, 0.058],
            sides=8,
            m=m_scale,
        )
        # Claws on each foot
        for fx, fy in ((sx * 0.23, -0.35), (sx * 0.21, 0.24)):
            for cx in (-0.04, 0.0, 0.04):
                add_cone(f"claw_{sx}_{fy}_{cx}", r=0.016, depth=0.08, verts=4, loc=(fx + cx, fy - 0.04, 0.025), rot=(1.25, 0, 0), m=m_horn)

    # Graceful S-curved dragon neck rising forward (-Y)
    add_tube_path(
        "neck",
        [(0, -0.28, 0.44), (0, -0.44, 0.60), (0, -0.46, 0.80), (0, -0.54, 0.92)],
        [0.14, 0.11, 0.095, 0.085],
        sides=10,
        m=m_scale,
    )
    for i, (ny, nz) in enumerate([(-0.36, 0.56), (-0.41, 0.72), (-0.45, 0.86)]):
        add_cone(f"ncrest_{i}", r=0.028, depth=0.10, verts=4, loc=(0, ny + 0.08, nz), rot=(-0.95, 0, 0), m=m_magma)

    # Sculpted horned dragon skull
    add_drake_head("vdrake_h", loc=(0, -0.58, 0.94), scale=0.92, m_main=m_scale, m_sec=m_belly, m_acc=m_horn, m_glow=m_magma, jaw_open=0.25)

    # Huge sweeping bat-dragon wings strictly anchored on shoulders (+Y sweep)
    add_bat_wing("vw_l", side=-1, span=1.05, height=0.72, loc=(-0.10, -0.02, 0.50), bone_m=m_horn, mem_m=m_mem, sweep_back=0.42)
    add_bat_wing("vw_r", side=1, span=1.05, height=0.72, loc=(0.10, -0.02, 0.50), bone_m=m_horn, mem_m=m_mem, sweep_back=0.42)

    # Long sweeping S-curved tail with molten spade tip
    add_tube_path(
        "tail",
        [(0, 0.42, 0.30), (0.08, 0.68, 0.24), (-0.06, 0.95, 0.20), (-0.16, 1.16, 0.28)],
        [0.11, 0.08, 0.05, 0.018],
        sides=8,
        m=m_scale,
    )
    add_cone("tail_spade", r=0.07, depth=0.18, verts=4, loc=(-0.19, 1.24, 0.31), rot=(-1.3, 0, 0.35), m=m_magma)

    finalize_and_export(_out("volcanic_drake"), target_height=1.18, max_width_ratio=1.65)


def build_chronos_drake():
    """Sleek winged Temporal Drake in teal & bronze with astrolabe ring (NOT a Velociraptor!)."""
    clear_scene()
    m_scale = mat("cd_scale", 0x0e7490, roughness=0.42, metallic=0.32)
    m_dark = mat("cd_dark", 0x164e63, roughness=0.55, metallic=0.22)
    m_gold = mat("cd_gold", 0xfbbf24, roughness=0.26, metallic=0.88)
    m_glow = mat("cd_glow", 0x22d3ee, roughness=0.14, emission=0x22d3ee, emission_strength=2.5)
    m_mem = mat("cd_mem", 0x0891b2, roughness=0.35, emission=0x06b6d4, emission_strength=0.7)

    add_tube_path("body", [(0, -0.28, 0.44), (0, 0.0, 0.40), (0, 0.28, 0.35)], [0.16, 0.18, 0.13], sides=10, m=m_scale)
    for sx in (-1, 1):
        add_tube_path(f"fl_{sx}", [(sx * 0.16, -0.20, 0.38), (sx * 0.22, -0.26, 0.19), (sx * 0.19, -0.30, 0.03)], [0.07, 0.05, 0.045], sides=7, m=m_dark)
        add_tube_path(f"bl_{sx}", [(sx * 0.15, 0.24, 0.35), (sx * 0.22, 0.32, 0.19), (sx * 0.18, 0.26, 0.03)], [0.08, 0.055, 0.048], sides=7, m=m_dark)
    add_tube_path("neck", [(0, -0.26, 0.46), (0, -0.44, 0.66), (0, -0.50, 0.90)], [0.12, 0.095, 0.075], sides=9, m=m_scale)
    add_drake_head("cd_h", loc=(0, -0.54, 0.94), scale=0.88, m_main=m_scale, m_sec=m_dark, m_acc=m_gold, m_glow=m_glow, jaw_open=0.20)
    add_bat_wing("cw_l", side=-1, span=1.0, height=0.70, loc=(-0.09, 0.02, 0.50), bone_m=m_gold, mem_m=m_mem, sweep_back=0.38)
    add_bat_wing("cw_r", side=1, span=1.0, height=0.70, loc=(0.09, 0.02, 0.50), bone_m=m_gold, mem_m=m_mem, sweep_back=0.38)
    add_tube_path("tail", [(0, 0.28, 0.35), (0.10, 0.62, 0.28), (-0.08, 0.96, 0.34)], [0.11, 0.065, 0.018], sides=8, m=m_scale)
    # Floating golden astrolabe ring around torso
    add_torus("chrono_ring", major_r=0.46, minor_r=0.024, major_segs=24, loc=(0, 0.08, 0.58), rot=(0.55, 0.25, 0), m=m_gold)
    add_torus("chrono_ring2", major_r=0.38, minor_r=0.015, major_segs=20, loc=(0, 0.08, 0.58), rot=(-0.45, 0.65, 0), m=m_glow)

    finalize_and_export(_out("chronos_drake"), target_height=1.20, max_width_ratio=1.65)


def build_magma_lizard():
    """TRUE low-slung amphibian Magma Salamander (NOT a Stegosaurus!)."""
    clear_scene()
    m_skin = mat("sal_skin", 0x3b1510, roughness=0.42, metallic=0.08)
    m_belly = mat("sal_belly", 0x9a3412, roughness=0.55)
    m_spot = mat("sal_spot", 0xff7b00, roughness=0.18, emission=0xff5e00, emission_strength=2.5)
    m_eye = mat("sal_eye", 0xfef08a, roughness=0.12, emission=0xfacc15, emission_strength=2.8)
    m_gill = mat("sal_gill", 0xef4444, roughness=0.25, emission=0xf97316, emission_strength=1.6)

    # Smooth low S-curved salamander body + tapering tail hugging the ground
    spine_pts = [
        (0.00, -0.44, 0.17),  # neck
        (0.03, -0.22, 0.16),  # shoulders
        (0.05,  0.04, 0.15),  # mid torso
        (0.01,  0.30, 0.14),  # hips
        (-0.08, 0.56, 0.12),  # tail base
        (-0.18, 0.80, 0.11),  # tail mid
        (-0.10, 1.04, 0.13),  # tail curve
        (0.04,  1.22, 0.18),  # tail tip curled up
    ]
    spine_r = [0.11, 0.15, 0.16, 0.13, 0.095, 0.068, 0.042, 0.016]
    add_tube_path("sal_body", spine_pts, spine_r, sides=12, m=m_skin, smooth=True, squash=(1.22, 0.72))

    # Wide flat rounded amphibian salamander head (facing -Y)
    add_sphere("sal_head", r=0.17, segs=14, rings=10, scale=(1.18, 1.28, 0.62), loc=(0.0, -0.58, 0.18), m=m_skin, smooth=True)
    add_sphere("sal_jaw", r=0.15, segs=12, rings=8, scale=(1.12, 1.22, 0.36), loc=(0.0, -0.59, 0.12), m=m_belly, smooth=True)
    # Expressive bulbous salamander eyes + glowing fiery external gill-frills (axolotl/fire-salamander motif!)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.048, segs=10, rings=8, loc=(sx * 0.11, -0.66, 0.24), m=m_eye)
        add_sphere(f"pupil_{sx}", r=0.024, segs=8, rings=6, loc=(sx * 0.12, -0.70, 0.245), m=m_skin)
        # 3 small fiery gill tufts behind cheeks
        for g in range(3):
            add_cone(f"gill_{sx}_{g}", r=0.022, depth=0.11, verts=5, loc=(sx * (0.17 + g * 0.015), -0.45 + g * 0.04, 0.21 - g * 0.02), rot=(0.2, sx * -(1.1 + g * 0.15), sx * 0.3), m=m_gill)

    # 4 splayed bent amphibian legs with webbed toes
    leg_anchors = [
        (-1, -0.22, 0.03), (1, -0.22, 0.03),
        (-1,  0.28, 0.01), (1,  0.28, 0.01),
    ]
    for sx, ly, bx in leg_anchors:
        p0 = (bx + sx * 0.14, ly, 0.15)
        p1 = (bx + sx * 0.28, ly - 0.04, 0.12)
        p2 = (bx + sx * 0.32, ly - 0.10, 0.035)
        add_tube_path(f"leg_{sx}_{ly}", [p0, p1, p2], [0.058, 0.045, 0.038], sides=8, m=m_skin)
        # 3 webbed toes splayed forward
        for ti, ang in enumerate((-0.45, 0.0, 0.45)):
            tx = p2[0] + math.sin(ang) * 0.07 + sx * 0.03
            ty = p2[1] - math.cos(ang) * 0.08
            add_tube_path(f"toe_{sx}_{ly}_{ti}", [p2, (tx, ty, 0.02)], [0.022, 0.012], sides=5, m=m_belly)

    # Glowing molten lava spots embedded smoothly along the salamander's back (NO stegosaurus plates!)
    spots = [
        (-0.07, -0.28, 0.25, 0.045), (0.09, -0.18, 0.25, 0.052),
        (-0.06, -0.02, 0.25, 0.056), (0.10,  0.10, 0.24, 0.048),
        (-0.05,  0.24, 0.23, 0.046), (0.06,  0.38, 0.21, 0.038),
        (-0.08,  0.58, 0.18, 0.034), (-0.16, 0.80, 0.16, 0.028),
    ]
    for i, (x, y, z, r) in enumerate(spots):
        add_sphere(f"spot_{i}", r=r, segs=8, rings=6, scale=(1.1, 1.3, 0.45), loc=(x, y, z), m=m_spot)

    # Fiery tip flame on tail
    add_cone("tail_flame", r=0.055, depth=0.16, verts=6, loc=(0.06, 1.25, 0.26), rot=(-0.45, 0.2, 0), m=m_spot)

    finalize_and_export(_out("magma_lizard"), target_height=0.66, max_width_ratio=2.0)


def build_lava_worm():
    """TRUE giant segmented subterranean Lava Worm erupting from crater (NOT a Snake!)."""
    clear_scene()
    m_shell = mat("lw_shell", 0x2c1814, roughness=0.72, metallic=0.15)
    m_armor = mat("lw_armor", 0x572415, roughness=0.58, metallic=0.20)
    m_magma = mat("lw_magma", 0xff6a00, roughness=0.16, emission=0xff5500, emission_strength=2.8)
    m_tooth = mat("lw_tooth", 0x0f172a, roughness=0.25, metallic=0.65)
    m_crater = mat("lw_crater", 0x1c1917, roughness=0.88)

    # Volcanic rock crater ring at base
    add_torus("crater_lava", major_r=0.34, minor_r=0.05, major_segs=18, loc=(0, 0.05, 0.04), m=m_magma)
    for i in range(9):
        a = (2 * math.pi * i) / 9.0
        add_icosphere(f"rock_{i}", r=0.11 + (i % 3) * 0.03, subdiv=1, scale=(1.2, 1.0, 0.7),
                      loc=(math.cos(a) * 0.42, 0.05 + math.sin(a) * 0.42, 0.06), m=m_crater, jitter=0.22, seed=i + 10)

    # Segmented annelid worm body arcing up and leaning forward (-Y)
    seg_centers = [
        (0.0,  0.14, 0.14, 0.26),
        (0.0,  0.12, 0.30, 0.25),
        (0.0,  0.07, 0.46, 0.24),
        (0.0,  0.00, 0.62, 0.23),
        (0.0, -0.09, 0.77, 0.22),
        (0.0, -0.19, 0.90, 0.21),
        (0.0, -0.29, 0.98, 0.22),
    ]
    # Inner glowing magma core tube
    add_tube_path(
        "worm_core",
        [(x, y, z) for x, y, z, _ in seg_centers],
        [r * 0.84 for _, _, _, r in seg_centers],
        sides=12,
        m=m_magma,
    )
    # Thick segmented armored annelid rings with magma gaps visible between rings!
    for i, (x, y, z, r) in enumerate(seg_centers):
        tilt = 0.22 + i * 0.14
        add_torus(f"ring_{i}", major_r=r * 0.78, minor_r=r * 0.36, major_segs=16, minor_segs=8,
                  loc=(x, y, z), rot=(tilt, 0, 0), m=m_armor if i % 2 == 0 else m_shell)
        # Small lateral chitinous digging bristles
        for sx in (-1, 1):
            add_cone(f"brist_{i}_{sx}", r=0.025, depth=0.11, verts=4,
                     loc=(sx * (r + 0.03), y, z), rot=(0.2, sx * -1.25, 0), m=m_tooth)

    # Circular lamprey / sandworm 4-jawed radial maw facing -Y / slightly up
    mx, my, mz = 0.0, -0.35, 1.00
    add_torus("maw_lip", major_r=0.22, minor_r=0.055, major_segs=16, loc=(mx, my, mz), rot=(1.22, 0, 0), m=m_armor)
    add_sphere("maw_throat", r=0.18, segs=12, rings=8, loc=(mx, my + 0.04, mz - 0.02), m=m_magma)
    # 12 inward-curving obsidian teeth around the circular maw
    for i in range(12):
        a = (2 * math.pi * i) / 12.0
        tx = mx + math.cos(a) * 0.20
        tz = mz + math.sin(a) * 0.17
        ty = my - 0.06 + math.sin(a) * 0.06
        add_cone(f"tooth_{i}", r=0.028, depth=0.13, verts=4, loc=(tx, ty, tz),
                 rot=(1.25 + math.sin(a) * 0.35, -math.cos(a) * 0.35, 0), m=m_tooth)
    # 4 heavy hinged outer sandworm mandible petals
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + math.pi / 4.0
        jx = mx + math.cos(a) * 0.25
        jz = mz + math.sin(a) * 0.22
        jy = my - 0.08 + math.sin(a) * 0.06
        add_cone(f"jaw_{i}", r=0.068, depth=0.24, verts=5, loc=(jx, jy, jz),
                 rot=(1.1 - math.sin(a) * 0.35, math.cos(a) * 0.35, a), m=m_shell)

    finalize_and_export(_out("lava_worm"), target_height=1.18, max_width_ratio=1.35)


def build_iron_gargoyle():
    """TRUE Gothic horned perched Iron Gargoyle (NOT a boxy Golem!)."""
    clear_scene()
    m_iron = mat("ig_iron", 0x475569, roughness=0.38, metallic=0.82)
    m_dark = mat("ig_dark", 0x1e293b, roughness=0.48, metallic=0.75)
    m_stone = mat("ig_stone", 0x334155, roughness=0.88, metallic=0.05)
    m_eye = mat("ig_eye", 0xef4444, roughness=0.12, emission=0xff2222, emission_strength=3.0)
    m_mem = mat("ig_mem", 0x283142, roughness=0.45, metallic=0.62)

    # Carved Gothic cornice plinth it crouches upon
    add_box("plinth_b", size=(0.56, 0.46, 0.18), loc=(0, 0, 0.09), m=m_stone, bevel=0.025)
    add_box("plinth_t", size=(0.62, 0.52, 0.06), loc=(0, 0, 0.20), m=m_stone, bevel=0.015)

    # Crouched gaunt muscular demon torso leaning forward (-Y)
    add_tube_path(
        "torso",
        [(0, 0.12, 0.34), (0, 0.02, 0.52), (0, -0.10, 0.68)],
        [0.11, 0.14, 0.16],
        sides=9,
        m=m_iron,
        squash=(1.18, 0.85),
    )
    # Sculpted iron ribcage ridges
    for i, rz in enumerate((0.46, 0.53, 0.60)):
        add_torus(f"rib_{i}", major_r=0.13 + i * 0.015, minor_r=0.016, major_segs=12, loc=(0, -0.02 - i * 0.03, rz), rot=(0.35, 0, 0), m=m_dark)

    # Crouched digitigrade hind legs gripping the plinth
    for sx in (-1, 1):
        add_tube_path(
            f"hleg_{sx}",
            [(sx * 0.13, 0.12, 0.36), (sx * 0.20, -0.02, 0.42), (sx * 0.19, 0.10, 0.29), (sx * 0.17, 0.02, 0.23)],
            [0.068, 0.052, 0.044, 0.040],
            sides=7,
            m=m_iron,
        )
        # Long gaunt clawed arms bracing forward on front edge of plinth
        add_tube_path(
            f"arm_{sx}",
            [(sx * 0.18, -0.08, 0.66), (sx * 0.25, -0.06, 0.48), (sx * 0.22, -0.20, 0.25)],
            [0.056, 0.044, 0.038],
            sides=7,
            m=m_iron,
        )
        # Sharp iron talons gripping plinth lip
        for c in (-0.035, 0.0, 0.035):
            add_cone(f"talon_{sx}_{c}", r=0.014, depth=0.09, verts=4, loc=(sx * 0.22 + c, -0.24, 0.22), rot=(0.6, 0, 0), m=m_dark)

    # Snarling horned Gargoyle Head (lean, fierce, pointed bat-ears + swept demon horns)
    hx, hy, hz = 0.0, -0.20, 0.78
    add_sphere("g_skull", r=0.12, segs=10, rings=8, scale=(0.95, 1.15, 0.92), loc=(hx, hy, hz), m=m_iron, smooth=False)
    add_box("g_snout", size=(0.11, 0.14, 0.08), loc=(hx, hy - 0.11, hz - 0.02), m=m_dark, bevel=0.018)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.026, segs=6, rings=4, loc=(sx * 0.052, hy - 0.11, hz + 0.025), m=m_eye)
        # Swept demon horns
        add_tube_path(
            f"horn_{sx}",
            [(sx * 0.07, hy + 0.02, hz + 0.08), (sx * 0.16, hy + 0.14, hz + 0.20), (sx * 0.19, hy + 0.24, hz + 0.30)],
            [0.032, 0.020, 0.005],
            sides=6,
            m=m_dark,
        )
        # Pointed bat ears
        add_cone(f"ear_{sx}", r=0.032, depth=0.14, verts=4, loc=(sx * 0.13, hy + 0.03, hz + 0.03), rot=(0.4, sx * -1.1, 0), m=m_iron)
        # Fangs
        add_cone(f"fang_{sx}", r=0.012, depth=0.05, verts=4, loc=(sx * 0.032, hy - 0.16, hz - 0.06), rot=(math.pi, 0, 0), m=m_iron)

    # Large dramatic Gothic metallic bat wings strictly behind shoulders (+Y)
    add_bat_wing("gw_l", side=-1, span=0.92, height=0.76, loc=(-0.08, 0.04, 0.64), bone_m=m_iron, mem_m=m_mem, sweep_back=0.38)
    add_bat_wing("gw_r", side=1, span=0.92, height=0.76, loc=(0.08, 0.04, 0.64), bone_m=m_iron, mem_m=m_mem, sweep_back=0.38)

    # Barbed iron gargoyle tail curling off back of plinth
    add_tube_path(
        "tail",
        [(0, 0.18, 0.32), (0.06, 0.42, 0.26), (0.16, 0.56, 0.40), (0.12, 0.64, 0.56)],
        [0.042, 0.030, 0.022, 0.012],
        sides=6,
        m=m_dark,
    )
    add_cone("tail_barb", r=0.048, depth=0.12, verts=4, loc=(0.11, 0.67, 0.61), rot=(-0.4, 0, 0), m=m_iron)

    finalize_and_export(_out("iron_gargoyle"), target_height=1.18, max_width_ratio=1.55)


def build_war_bear():
    """TRUE massive Glacial War Bear with furred hump, round ears, ice armor (NOT a Bull!)."""
    clear_scene()
    m_fur = mat("wb_fur", 0xdbeafe, roughness=0.86)
    m_fur_d = mat("wb_furd", 0x93c5fd, roughness=0.84)
    m_nose = mat("wb_nose", 0x1e293b, roughness=0.35)
    m_iron = mat("wb_iron", 0x334155, roughness=0.32, metallic=0.85)
    m_ice = mat("wb_ice", 0x38bdf8, roughness=0.14, metallic=0.15, emission=0x0ea5e9, emission_strength=1.5)
    m_eye = mat("wb_eye", 0x7dd3fc, roughness=0.12, emission=0x38bdf8, emission_strength=2.6)

    # Massive stocky ursine torso with prominent bear shoulder hump
    add_sphere("bear_chest", r=0.32, segs=14, rings=10, scale=(1.05, 1.15, 0.98), loc=(0, -0.14, 0.44), m=m_fur)
    add_sphere("bear_hump", r=0.25, segs=12, rings=8, scale=(1.0, 0.95, 0.85), loc=(0, -0.16, 0.62), m=m_fur_d)
    add_sphere("bear_rump", r=0.29, segs=14, rings=10, scale=(1.02, 1.18, 0.92), loc=(0, 0.24, 0.40), m=m_fur)
    # Stubby round bear tail!
    add_sphere("bear_tail", r=0.08, segs=8, rings=6, loc=(0, 0.56, 0.44), m=m_fur_d)

    # Thick heavy bear legs & big wide clawed paws
    for sx in (-1, 1):
        # Front massive pillars
        add_tube_path(
            f"fleg_{sx}",
            [(sx * 0.23, -0.20, 0.42), (sx * 0.25, -0.24, 0.20), (sx * 0.24, -0.26, 0.05)],
            [0.12, 0.095, 0.092],
            sides=9,
            m=m_fur,
        )
        add_sphere(f"fpaw_{sx}", r=0.105, segs=10, rings=6, scale=(1.05, 1.32, 0.55), loc=(sx * 0.24, -0.32, 0.045), m=m_fur_d)
        # Rear thick haunches
        add_tube_path(
            f"bleg_{sx}",
            [(sx * 0.22, 0.28, 0.38), (sx * 0.24, 0.34, 0.19), (sx * 0.22, 0.30, 0.05)],
            [0.13, 0.095, 0.088],
            sides=9,
            m=m_fur,
        )
        add_sphere(f"bpaw_{sx}", r=0.10, segs=10, rings=6, scale=(1.0, 1.30, 0.55), loc=(sx * 0.22, 0.24, 0.045), m=m_fur_d)
        for px, py in ((sx * 0.24, -0.43), (sx * 0.22, 0.13)):
            for cx in (-0.045, 0.0, 0.045):
                add_cone(f"claw_{sx}_{py}_{cx}", r=0.015, depth=0.075, verts=4, loc=(px + cx, py, 0.03), rot=(1.2, 0, 0), m=m_nose)

    # Broad unmistakable Bear Head (short rounded bear ears, broad muzzle, black bear nose, ZERO horns!)
    hx, hy, hz = 0.0, -0.46, 0.54
    add_sphere("b_head", r=0.20, segs=12, rings=10, scale=(1.08, 1.05, 0.92), loc=(hx, hy, hz), m=m_fur)
    add_sphere("b_muzzle", r=0.12, segs=10, rings=8, scale=(0.95, 1.28, 0.78), loc=(hx, hy - 0.18, hz - 0.04), m=m_fur_d)
    add_sphere("b_nose", r=0.045, segs=8, rings=6, scale=(1.2, 0.9, 0.8), loc=(hx, hy - 0.31, hz - 0.01), m=m_nose)
    for sx in (-1, 1):
        # Round stubby bear ears!
        add_sphere(f"ear_{sx}", r=0.058, segs=10, rings=8, scale=(1.0, 0.55, 1.05), loc=(sx * 0.14, hy + 0.03, hz + 0.16), m=m_fur_d)
        add_sphere(f"eye_{sx}", r=0.028, segs=8, rings=6, loc=(sx * 0.09, hy - 0.16, hz + 0.04), m=m_eye)
        add_cone(f"fang_{sx}", r=0.015, depth=0.05, verts=4, loc=(sx * 0.055, hy - 0.25, hz - 0.09), rot=(math.pi, 0, 0), m=m_fur)

    # Nordic Iron War-Barding & Jagged Glacial Ice Crystals on shoulders/back
    add_box("war_collar", size=(0.50, 0.22, 0.12), loc=(0, -0.26, 0.68), rot=(0.2, 0, 0), m=m_iron, bevel=0.025)
    add_box("war_saddle", size=(0.48, 0.36, 0.08), loc=(0, 0.06, 0.67), m=m_iron, bevel=0.02)
    for sx in (-1, 1):
        add_sphere(f"pauldron_{sx}", r=0.16, segs=10, rings=8, scale=(0.8, 1.15, 0.85), loc=(sx * 0.28, -0.18, 0.54), m=m_iron, smooth=False)
        add_crystal_prism(f"ice_sh_{sx}", r=0.055, h=0.28, sides=5, tip_h=0.10, loc=(sx * 0.20, -0.14, 0.68), rot=(-0.2, sx * -0.45, 0), m=m_ice)
    add_crystal_prism("ice_back_c", r=0.068, h=0.34, sides=6, tip_h=0.12, loc=(0, 0.04, 0.68), rot=(0.25, 0, 0), m=m_ice)
    add_crystal_prism("ice_back_2", r=0.052, h=0.24, sides=5, tip_h=0.09, loc=(0.06, 0.18, 0.64), rot=(0.42, -0.2, 0), m=m_ice)

    finalize_and_export(_out("war_bear"), target_height=1.08, max_width_ratio=1.55)


def build_abyssal_tentacle():
    """TRUE eldritch Kraken Tentacle erupting from abyssal rift with suction cups (NOT a Snake!)."""
    clear_scene()
    m_flesh = mat("at_flesh", 0x1e1b4b, roughness=0.38, metallic=0.12)
    m_under = mat("at_under", 0x3b0764, roughness=0.45)
    m_sucker = mat("at_suck", 0x22d3ee, roughness=0.18, emission=0x06b6d4, emission_strength=2.2)
    m_pool = mat("at_pool", 0x090d1a, roughness=0.12, metallic=0.45)
    m_rift = mat("at_rift", 0xa855f7, roughness=0.15, emission=0x9333ea, emission_strength=2.4)

    # Swirling abyssal water/void portal pool at base
    add_cylinder("pool", r1=0.44, r2=0.42, depth=0.04, verts=20, loc=(0, 0, 0.02), m=m_pool)
    add_torus("pool_rim", major_r=0.43, minor_r=0.028, major_segs=24, loc=(0, 0, 0.04), m=m_rift)

    # Main giant tapering cephalopod tentacle curving in a graceful whip-spiral (NO head, NO eyes!)
    pts = []
    rads = []
    steps = 16
    for i in range(steps):
        t = i / (steps - 1)
        x = math.sin(t * math.pi * 1.45) * (0.20 * (1.0 - t * 0.25))
        y = 0.08 - math.sin(t * math.pi * 0.9) * 0.20 + (t ** 2) * 0.12
        z = 0.04 + t * 1.15 - (max(0.0, t - 0.78) ** 1.6) * 0.45
        pts.append((x, y, z))
        rads.append(0.18 * ((1.0 - t * 0.88) ** 0.92))
    add_tube_path("main_tentacle", pts, rads, sides=12, m=m_flesh, smooth=True)

    # Double row of sculpted glowing cyan suction cups along the inner front face (-Y)
    for i in range(2, steps - 2):
        px, py, pz = pts[i]
        r = rads[i]
        cup_r = max(0.016, r * 0.34)
        for sx in (-1, 1):
            add_torus(
                f"suck_{i}_{sx}",
                major_r=cup_r,
                minor_r=cup_r * 0.42,
                major_segs=10,
                minor_segs=6,
                loc=(px + sx * r * 0.45, py - r * 0.85, pz),
                rot=(math.pi / 2, 0, sx * 0.3),
                m=m_sucker,
            )

    # 3 smaller curling companion tendrils emerging around the rift base
    for ti, ang in enumerate((0.4, 2.4, 4.4)):
        t_pts = []
        t_rads = []
        for j in range(8):
            u = j / 7.0
            rx = math.cos(ang) * (0.24 + u * 0.16)
            ry = math.sin(ang) * (0.24 + u * 0.16)
            rz = 0.03 + u * 0.42 - (u ** 3) * 0.12
            t_pts.append((rx, ry, rz))
            t_rads.append(0.055 * (1.0 - u * 0.82))
        add_tube_path(f"sub_tent_{ti}", t_pts, t_rads, sides=8, m=m_under)

    finalize_and_export(_out("abyssal_tentacle"), target_height=1.12, max_width_ratio=1.25)


def build_void_blob():
    """TRUE amorphous gelatinous Void Slime/Ooze with suspended core & bubbles (NOT a Frog!)."""
    clear_scene()
    m_jelly = mat("vb_jelly", 0x4c1d95, roughness=0.08, metallic=0.10, emission=0x3b0764, emission_strength=0.65, alpha=0.86)
    m_puddle = mat("vb_pud", 0x2e1065, roughness=0.12, emission=0x4c1d95, emission_strength=0.45)
    m_core = mat("vb_core", 0xe879f9, roughness=0.10, emission=0xd946ef, emission_strength=3.0)
    m_eye = mat("vb_eye", 0xfef08a, roughness=0.08, emission=0xfde047, emission_strength=3.2)
    m_shard = mat("vb_shard", 0x0f172a, roughness=0.22, metallic=0.80)

    # Organic melting slime puddle spreading across the ground
    add_icosphere("puddle_main", r=0.44, subdiv=2, scale=(1.12, 1.08, 0.22), loc=(0, 0, 0.06), m=m_puddle, jitter=0.14, seed=7, smooth=True)
    for i in range(6):
        a = (2 * math.pi * i) / 6.0 + 0.3
        add_sphere(f"lobe_{i}", r=0.14 + (i % 2) * 0.04, segs=10, rings=8, scale=(1.2, 1.1, 0.35),
                   loc=(math.cos(a) * 0.32, math.sin(a) * 0.32, 0.05), m=m_puddle, smooth=True)

    # Undulating translucent gelatinous slime body dome
    add_icosphere("jelly_dome", r=0.36, subdiv=3, scale=(1.04, 1.0, 0.92), loc=(0, 0, 0.32), m=m_jelly, jitter=0.11, seed=19, smooth=True)
    add_icosphere("jelly_crown", r=0.22, subdiv=2, scale=(0.95, 1.05, 0.85), loc=(0.04, 0.03, 0.56), m=m_jelly, jitter=0.12, seed=29, smooth=True)

    # Glowing cosmic void nucleus & trapped dark crystal shards suspended INSIDE the slime
    add_icosphere("core_nuc", r=0.13, subdiv=2, loc=(0, 0, 0.34), m=m_core, jitter=0.18, seed=41)
    add_crystal_prism("trap_1", r=0.04, h=0.16, sides=5, tip_h=0.05, loc=(-0.12, 0.05, 0.22), rot=(0.4, 0.5, 0.3), m=m_shard)
    add_crystal_prism("trap_2", r=0.035, h=0.14, sides=5, tip_h=0.04, loc=(0.14, 0.08, 0.30), rot=(-0.3, -0.4, 0.8), m=m_shard)

    # 3 eerie asymmetrical glowing eyes suspended on front (-Y) of the jelly
    add_sphere("eye_1", r=0.052, segs=10, rings=8, loc=(-0.10, -0.31, 0.38), m=m_eye)
    add_sphere("eye_2", r=0.040, segs=10, rings=8, loc=(0.11, -0.30, 0.42), m=m_eye)
    add_sphere("eye_3", r=0.028, segs=8, rings=6, loc=(0.01, -0.33, 0.28), m=m_eye)

    # Floating slime bubbles rising off the top
    for idx, (bx, by, bz, br) in enumerate([(-0.18, -0.05, 0.68, 0.055), (0.20, 0.08, 0.72, 0.045), (0.04, -0.10, 0.80, 0.038), (-0.26, 0.14, 0.46, 0.048)]):
        add_sphere(f"bub_{idx}", r=br, segs=10, rings=8, loc=(bx, by, bz), m=m_core if idx == 2 else m_jelly, smooth=True)

    finalize_and_export(_out("void_blob"), target_height=0.88, max_width_ratio=1.35)


def build_miasma_aberration():
    """Bubbling toxic green plague-sludge aberration with erupting pustules & ribs (NOT a Crab!)."""
    clear_scene()
    m_sludge = mat("ma_sludge", 0x166534, roughness=0.22, emission=0x15803d, emission_strength=0.4)
    m_dark = mat("ma_dark", 0x14532d, roughness=0.35)
    m_acid = mat("ma_acid", 0x84cc16, roughness=0.12, emission=0xa3e635, emission_strength=2.6)
    m_bone = mat("ma_bone", 0xe2e8f0, roughness=0.65)

    add_icosphere("base_ooze", r=0.42, subdiv=2, scale=(1.15, 1.1, 0.30), loc=(0, 0, 0.10), m=m_dark, jitter=0.16, seed=11, smooth=True)
    add_icosphere("body_blob", r=0.34, subdiv=2, scale=(1.05, 0.98, 1.05), loc=(0, 0, 0.38), m=m_sludge, jitter=0.18, seed=13, smooth=True)
    # Glowing erupting toxic pustules
    for i, (px, py, pz, pr) in enumerate([
        (-0.22, -0.20, 0.42, 0.085), (0.20, -0.18, 0.50, 0.095), (0.0, -0.32, 0.34, 0.075),
        (-0.14, 0.18, 0.56, 0.08), (0.18, 0.16, 0.38, 0.07), (0.02, 0.0, 0.72, 0.09),
    ]):
        add_sphere(f"pust_{i}", r=pr, segs=10, rings=8, loc=(px, py, pz), m=m_acid)
    # Protruding bleached rib-bones stuck in the plague ooze
    for sx in (-1, 1):
        for rz in (0.30, 0.44):
            add_tube_path(
                f"rib_{sx}_{rz}",
                [(sx * 0.18, 0.05, rz), (sx * 0.38, -0.05, rz + 0.06), (sx * 0.34, -0.22, rz + 0.02)],
                [0.028, 0.022, 0.010],
                sides=6,
                m=m_bone,
            )

    finalize_and_export(_out("miasma_aberration"), target_height=0.92, max_width_ratio=1.35)


def build_dark_valkyrie():
    """Sleek Fallen Valkyrie with winged helm, spear, buckler & dark feathered wings CLEANLY BEHIND BACK."""
    clear_scene()
    m_armor = mat("dv_armor", 0x1e1b4b, roughness=0.32, metallic=0.82)
    m_trim = mat("dv_trim", 0xc084fc, roughness=0.25, metallic=0.80)
    m_skin = mat("dv_skin", 0xd8b4fe, roughness=0.68)
    m_cloak = mat("dv_cloak", 0x3b0764, roughness=0.72)
    m_wing = mat("dv_wing", 0x1e1038, roughness=0.52, metallic=0.25)
    m_glow = mat("dv_glow", 0xc084fc, roughness=0.14, emission=0xa855f7, emission_strength=2.6)

    # Slender armored greaves & pleated battle skirt
    for sx in (-0.09, 0.09):
        add_box(f"boot_{sx}", size=(0.085, 0.15, 0.08), loc=(sx, -0.02, 0.04), m=m_armor, bevel=0.015)
        add_cylinder(f"leg_{sx}", r1=0.048, r2=0.060, depth=0.30, verts=8, loc=(sx, 0, 0.21), m=m_armor)
    add_lathe("skirt", [(0.22, 0.20), (0.16, 0.36), (0.12, 0.44)], sides=10, m=m_cloak)
    add_torus("belt", major_r=0.135, minor_r=0.02, loc=(0, 0, 0.43), m=m_trim)

    # Contoured dark Valkyrie breastplate & pauldrons
    add_lathe("torso", [(0.11, 0.43), (0.155, 0.58), (0.14, 0.68)], sides=10, m=m_armor)
    add_box("chest_gem", size=(0.06, 0.04, 0.09), loc=(0, -0.15, 0.58), m=m_glow, bevel=0.008)
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=0.095, segs=10, rings=8, scale=(1.15, 1.0, 0.72), loc=(sx * 0.20, 0, 0.66), m=m_armor)
        add_torus(f"ptrim_{sx}", major_r=0.09, minor_r=0.014, loc=(sx * 0.20, 0, 0.64), m=m_trim)

    # Arms
    add_tube_path("arm_l", [(-0.20, 0, 0.64), (-0.25, -0.10, 0.50), (-0.24, -0.20, 0.46)], [0.046, 0.040, 0.038], sides=7, m=m_armor)
    add_tube_path("arm_r", [(0.20, 0, 0.64), (0.26, -0.10, 0.52), (0.27, -0.20, 0.52)], [0.046, 0.040, 0.038], sides=7, m=m_armor)

    # Clean face + Valkyrie winged helmet (helmet wings mounted strictly on SIDES sweeping BACK!)
    hz = 0.82
    add_sphere("head", r=0.11, segs=12, rings=8, loc=(0, 0, hz), m=m_skin)
    add_sphere("helm_dome", r=0.122, segs=12, rings=8, scale=(1.02, 1.06, 0.82), loc=(0, 0.01, hz + 0.04), m=m_armor)
    add_box("noseguard", size=(0.025, 0.03, 0.09), loc=(0, -0.115, hz + 0.01), m=m_trim, bevel=0.004)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.02, segs=6, rings=4, loc=(sx * 0.042, -0.102, hz + 0.008), m=m_glow)
        # Side helmet wings curving cleanly BACK (+Y) & UP (+Z) — ZERO clipping!
        add_tube_path(
            f"hwing_{sx}",
            [(sx * 0.12, 0.02, hz + 0.04), (sx * 0.20, 0.10, hz + 0.14), (sx * 0.24, 0.20, hz + 0.22)],
            [0.028, 0.036, 0.008],
            sides=5,
            m=m_trim,
            smooth=False,
            squash=(0.35, 1.0),
        )

    # Flowing cloak & Dark Feathered Wings strictly on BACK (+Y = +0.16)
    add_cape("cloak", width_top=0.26, width_bot=0.44, height=0.56, loc=(0, 0.14, 0.66), m=m_cloak)
    add_feather_wing("vw_l", side=-1, span=0.78, height=0.62, loc=(-0.05, 0.18, 0.64), primary_m=m_wing, accent_m=m_trim, sweep_back=0.34)
    add_feather_wing("vw_r", side=1, span=0.78, height=0.62, loc=(0.05, 0.18, 0.64), primary_m=m_wing, accent_m=m_trim, sweep_back=0.34)

    # Long Runic Valkyrie Spear (right hand) + Round Shield (left hand)
    add_cylinder("spear_shaft", r1=0.022, r2=0.022, depth=1.32, verts=8, loc=(0.28, -0.22, 0.66), rot=(0.24, 0, 0), m=m_armor)
    add_blade("spear_head", length=0.36, width=0.09, thickness=0.026, loc=(0.28, -0.37, 1.28), rot=(0.24, 0, 0), m=m_glow)
    add_shield("buckler", style="round", w=0.32, h=0.32, loc=(-0.27, -0.22, 0.48), rot=(0, 0, 0.35), m_body=m_armor, m_rim=m_trim, m_emblem=m_glow)

    finalize_and_export(_out("dark_valkyrie"), target_height=1.16, max_width_ratio=1.55)


def build_fallen_seraph():
    """Six-winged Serafim das Asas de Navalha — 6 razor-blade wings CLEANLY BEHIND BACK, ZERO face clipping!"""
    clear_scene()
    m_armor = mat("fs_armor", 0x18181b, roughness=0.28, metallic=0.88)
    m_crimson = mat("fs_crim", 0x7f1d1d, roughness=0.58, metallic=0.15)
    m_gold = mat("fs_gold", 0xd97706, roughness=0.25, metallic=0.88)
    m_steel = mat("fs_steel", 0xe2e8f0, roughness=0.18, metallic=0.95)
    m_glow = mat("fs_glow", 0xef4444, roughness=0.12, emission=0xff2222, emission_strength=2.8)

    # Floating lower celestial war-vestments (hovering gracefully above ground)
    add_lathe("robes", [(0.24, 0.08), (0.19, 0.30), (0.14, 0.46)], sides=10, m=m_crimson)
    add_box("stole_f", size=(0.10, 0.035, 0.40), loc=(0, -0.19, 0.28), rot=(0.14, 0, 0), m=m_gold, bevel=0.008)
    add_lathe("torso", [(0.13, 0.45), (0.19, 0.64), (0.17, 0.74)], sides=10, m=m_armor)
    add_box("chest_x", size=(0.20, 0.05, 0.05), loc=(0, -0.18, 0.62), rot=(0, 0.78, 0), m=m_gold, bevel=0.008)
    add_box("chest_x2", size=(0.20, 0.05, 0.05), loc=(0, -0.18, 0.62), rot=(0, -0.78, 0), m=m_gold, bevel=0.008)

    for sx in (-1, 1):
        add_sphere(f"sh_{sx}", r=0.11, segs=10, rings=8, scale=(1.2, 1.0, 0.78), loc=(sx * 0.23, 0, 0.72), m=m_armor)
        add_torus(f"sht_{sx}", major_r=0.105, minor_r=0.016, loc=(sx * 0.23, 0, 0.70), m=m_gold)
    add_tube_path("arm_l", [(-0.23, 0, 0.70), (-0.28, -0.09, 0.56), (-0.24, -0.18, 0.48)], [0.05, 0.042, 0.04], sides=7, m=m_armor)
    add_tube_path("arm_r", [(0.23, 0, 0.70), (0.29, -0.11, 0.56), (0.28, -0.22, 0.52)], [0.05, 0.042, 0.04], sides=7, m=m_armor)

    # Faceless angelic golden-obsidian mask helm (completely unobstructed face!)
    hz = 0.89
    add_sphere("helm", r=0.125, segs=12, rings=8, scale=(0.95, 1.02, 1.12), loc=(0, 0, hz), m=m_armor)
    add_sphere("face_mask", r=0.115, segs=10, rings=8, scale=(0.88, 0.55, 1.05), loc=(0, -0.075, hz - 0.01), m=m_gold)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.022, segs=6, rings=4, loc=(sx * 0.042, -0.125, hz + 0.01), m=m_glow)
    # Shattered blazing halo strictly BEHIND head (+Y = +0.16)
    add_torus("halo", major_r=0.24, minor_r=0.020, major_segs=20, loc=(0, 0.16, hz + 0.06), rot=(math.pi / 2, 0, 0), m=m_glow)

    # SIX RAZOR-BLADE WINGS (3 pairs: upper, middle, lower) strictly behind back (+Y = +0.18..0.22)!
    add_razor_wing("rw_ul", side=-1, span=0.84, height=0.56, loc=(-0.05, 0.19, 0.76), blade_m=m_steel, glow_m=m_glow, count=4, sweep_back=0.34)
    add_razor_wing("rw_ur", side=1,  span=0.84, height=0.56, loc=(0.05,  0.19, 0.76), blade_m=m_steel, glow_m=m_glow, count=4, sweep_back=0.34)
    add_razor_wing("rw_ml", side=-1, span=0.72, height=0.44, loc=(-0.05, 0.21, 0.60), blade_m=m_armor, glow_m=m_gold, count=3, sweep_back=0.42)
    add_razor_wing("rw_mr", side=1,  span=0.72, height=0.44, loc=(0.05,  0.21, 0.60), blade_m=m_armor, glow_m=m_gold, count=3, sweep_back=0.42)
    add_razor_wing("rw_ll", side=-1, span=0.54, height=0.34, loc=(-0.04, 0.22, 0.46), blade_m=m_steel, glow_m=m_glow, count=3, sweep_back=0.46)
    add_razor_wing("rw_lr", side=1,  span=0.54, height=0.34, loc=(0.04,  0.22, 0.46), blade_m=m_steel, glow_m=m_glow, count=3, sweep_back=0.46)

    # Blazing Crimson Judgment Greatsword
    add_cylinder("hilt", r1=0.024, r2=0.024, depth=0.22, verts=6, loc=(0.28, -0.22, 0.44), rot=(0.25, 0, 0), m=m_gold)
    add_box("guard", size=(0.24, 0.045, 0.045), loc=(0.28, -0.25, 0.54), rot=(0.25, 0, 0), m=m_gold, bevel=0.008)
    add_blade("blade", length=0.86, width=0.11, thickness=0.028, loc=(0.28, -0.26, 0.55), rot=(0.25, 0, 0), m=m_glow)

    finalize_and_export(_out("fallen_seraph"), target_height=1.24, max_width_ratio=1.65)


# ===========================================================================
# PART 2: DISTINCT SCULPTED DESIGNS FOR ALL SHARED MONSTERS
# (Witches, Mages, Cultists, Sirens, Knights, Golems, Beasts, Glitch Enemies)
# ===========================================================================

def _humanoid_body(m_pri, m_sec, m_acc, m_skin, m_glow, robe=False, stout=False, skirt_col=None):
    """Helper for clean varied humanoid torso/legs."""
    w = 1.22 if stout else 1.0
    if robe:
        add_lathe("robe_b", [(0.26 * w, 0.02), (0.22 * w, 0.22), (0.15 * w, 0.42)], sides=10, m=m_pri)
        add_torus("robe_hem", major_r=0.26 * w, minor_r=0.02, loc=(0, 0, 0.03), m=m_acc)
    else:
        for sx in (-0.10 * w, 0.10 * w):
            add_box(f"boot_{sx}", size=(0.10 * w, 0.16, 0.08), loc=(sx, -0.02, 0.04), m=m_sec, bevel=0.016)
            add_cylinder(f"leg_{sx}", r1=0.055 * w, r2=0.068 * w, depth=0.28, verts=8, loc=(sx, 0, 0.21), m=m_sec)
        if skirt_col is not None:
            add_lathe("tasset", [(0.20 * w, 0.24), (0.16 * w, 0.38)], sides=10, m=skirt_col)
    add_lathe("torso", [(0.14 * w, 0.38), (0.19 * w, 0.56), (0.17 * w, 0.68)], sides=10, m=m_pri)
    add_cylinder("belt", r1=0.16 * w, r2=0.16 * w, depth=0.055, verts=10, loc=(0, 0, 0.39), m=m_sec)
    add_box("buckle", size=(0.075, 0.045, 0.065), loc=(0, -0.16 * w, 0.39), m=m_acc, bevel=0.008)
    for sx in (-1, 1):
        add_sphere(f"sh_{sx}", r=0.09 * w, segs=9, rings=6, scale=(1.15, 1.0, 0.8), loc=(sx * (0.21 * w), 0, 0.65), m=m_acc)
        add_tube_path(
            f"arm_{sx}",
            [(sx * 0.22 * w, 0, 0.63), (sx * 0.27 * w, -0.09, 0.50), (sx * 0.25 * w, -0.18, 0.44)],
            [0.052 * w, 0.044 * w, 0.042 * w],
            sides=7,
            m=m_pri,
        )
        add_sphere(f"hand_{sx}", r=0.045, segs=7, rings=5, loc=(sx * 0.25 * w, -0.19, 0.44), m=m_skin)


def build_thorn_witch():
    """Hunched crooked-hat Briar Witch wrapped in thorny green vines (distinct from all mages!)."""
    clear_scene()
    m_robe = mat("tw_robe", 0x1a2e1a, roughness=0.78)
    m_vine = mat("tw_vine", 0x15803d, roughness=0.62)
    m_thorn = mat("tw_thorn", 0x581c87, roughness=0.45)
    m_skin = mat("tw_skin", 0x86efac, roughness=0.72)
    m_glow = mat("tw_glow", 0x4ade80, roughness=0.12, emission=0x22c55e, emission_strength=2.8)
    m_wood = mat("tw_wood", 0x451a03, roughness=0.85)

    _humanoid_body(m_robe, m_wood, m_vine, m_skin, m_glow, robe=True)
    # Wrapping thorny vines spiraling up her skirt & shoulders
    v_pts = [(math.cos(i * 0.7) * (0.26 - i * 0.012), math.sin(i * 0.7) * (0.26 - i * 0.012), 0.06 + i * 0.065) for i in range(10)]
    add_tube_path("vine_wrap", v_pts, 0.022, sides=6, m=m_vine)
    for i in range(1, 9, 2):
        add_cone(f"vth_{i}", r=0.02, depth=0.09, verts=4, loc=v_pts[i], rot=(0.5, 0.6, i), m=m_thorn)
    # Hag head + wicked crooked bent witch hat!
    add_sphere("head", r=0.115, segs=10, rings=8, loc=(0, -0.03, 0.79), m=m_skin)
    add_cone("nose", r=0.025, depth=0.09, verts=5, loc=(0, -0.15, 0.78), rot=(1.45, 0, 0), m=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.022, segs=6, rings=4, loc=(sx * 0.044, -0.13, 0.81), m=m_glow)
    add_cylinder("brim", r1=0.29, r2=0.27, depth=0.025, verts=12, loc=(0, -0.02, 0.88), rot=(0.12, 0.08, 0), m=m_robe)
    add_tube_path("hat_crook", [(0, -0.02, 0.88), (0.04, 0.02, 1.06), (0.12, 0.08, 1.20), (0.22, 0.04, 1.15)], [0.14, 0.09, 0.045, 0.012], sides=8, m=m_robe)
    # Gnarled briar staff topped with glowing poison blossom
    add_tube_path("staff", [(0.26, -0.20, 0.04), (0.28, -0.22, 0.55), (0.25, -0.24, 1.08), (0.32, -0.26, 1.22)], [0.028, 0.024, 0.022, 0.016], sides=7, m=m_wood)
    add_icosphere("blossom", r=0.09, subdiv=1, loc=(0.30, -0.26, 1.18), m=m_glow, jitter=0.2, seed=5)
    finalize_and_export(_out("thorn_witch"), target_height=1.10)


def build_dark_mage():
    """Sinister Horned-Cowl Dark Warlock with floating dark fire orb & chained black grimoire."""
    clear_scene()
    m_robe = mat("dm_robe", 0x181026, roughness=0.72)
    m_purp = mat("dm_purp", 0x4c1d95, roughness=0.55)
    m_gold = mat("dm_gold", 0x9333ea, roughness=0.28, metallic=0.72)
    m_glow = mat("dm_glow", 0xc084fc, roughness=0.12, emission=0xa855f7, emission_strength=2.8)
    m_dark = mat("dm_dark", 0x09090b, roughness=0.90)

    _humanoid_body(m_robe, m_purp, m_gold, m_dark, m_glow, robe=True)
    # High jagged warlock collar
    add_lathe("collar", [(0.16, 0.66), (0.24, 0.84)], sides=8, m=m_purp, cap_top=False)
    # Shadowed hooded cowl with curved dark horns
    add_sphere("face_void", r=0.105, segs=10, rings=8, loc=(0, -0.02, 0.81), m=m_dark)
    add_sphere("cowl", r=0.145, segs=10, rings=8, scale=(1.02, 1.18, 1.12), loc=(0, 0.03, 0.83), m=m_robe)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.024, segs=6, rings=4, loc=(sx * 0.044, -0.115, 0.82), m=m_glow)
        add_tube_path(f"horn_{sx}", [(sx * 0.11, 0.02, 0.90), (sx * 0.18, 0.0, 1.04), (sx * 0.14, -0.06, 1.14)], [0.030, 0.018, 0.005], sides=6, m=m_gold)
    add_cape("cape", width_top=0.30, width_bot=0.48, height=0.60, loc=(0, 0.14, 0.68), m=m_purp)
    # Left hand: open floating dark grimoire; Right hand: hovering shadow-fire sphere
    add_box("book_l", size=(0.13, 0.025, 0.19), loc=(-0.22, -0.26, 0.50), rot=(0.35, 0.35, 0), m=m_dark, bevel=0.005)
    add_box("book_r", size=(0.13, 0.025, 0.19), loc=(-0.32, -0.26, 0.50), rot=(0.35, -0.35, 0), m=m_dark, bevel=0.005)
    add_sphere("dark_orb", r=0.10, segs=12, rings=8, loc=(0.28, -0.26, 0.62), m=m_glow)
    add_torus("orb_r", major_r=0.15, minor_r=0.014, loc=(0.28, -0.26, 0.62), rot=(0.6, 0.4, 0), m=m_gold)
    finalize_and_export(_out("dark_mage"), target_height=1.10)


def build_pyromancer():
    """Boiler-Hooded Furnace Pyromancer with iron mask, coal brazier flail & soot cloak."""
    clear_scene()
    m_coat = mat("py_coat", 0x450a0a, roughness=0.72)
    m_iron = mat("py_iron", 0x292524, roughness=0.35, metallic=0.84)
    m_brass = mat("py_brass", 0xd97706, roughness=0.28, metallic=0.86)
    m_fire = mat("py_fire", 0xf97316, roughness=0.12, emission=0xff5500, emission_strength=3.0)

    _humanoid_body(m_coat, m_iron, m_brass, m_iron, m_fire, robe=True)
    # Industrial iron furnace boiler helmet with vertical grate visor!
    add_cylinder("bhelm", r1=0.135, r2=0.125, depth=0.24, verts=10, loc=(0, 0, 0.82), m=m_iron, bevel=0.015)
    add_cylinder("chim", r1=0.04, r2=0.048, depth=0.16, verts=8, loc=(0, 0.04, 0.98), m=m_brass)
    add_cone("chim_fire", r=0.045, depth=0.14, verts=6, loc=(0, 0.04, 1.12), m=m_fire)
    add_box("grate_glow", size=(0.14, 0.04, 0.11), loc=(0, -0.12, 0.81), m=m_fire)
    for gx in (-0.04, 0.0, 0.04):
        add_box(f"gbar_{gx}", size=(0.014, 0.05, 0.12), loc=(gx, -0.125, 0.81), m=m_iron)
    # Back fuel tank
    add_cylinder("tank", r1=0.10, r2=0.10, depth=0.34, verts=10, loc=(0, 0.19, 0.56), m=m_brass, bevel=0.012)
    # Iron brazier staff spewing roaring fire
    add_cylinder("pole", r1=0.026, r2=0.024, depth=1.08, verts=8, loc=(0.27, -0.20, 0.56), rot=(0.15, 0, 0), m=m_iron)
    add_lathe("brazier", [(0.04, 0.0), (0.13, 0.12), (0.11, 0.16)], sides=8, loc=(0.27, -0.28, 1.06), m=m_brass)
    add_icosphere("flames", r=0.11, subdiv=1, scale=(0.9, 0.9, 1.45), loc=(0.27, -0.28, 1.24), m=m_fire, jitter=0.24, seed=9)
    finalize_and_export(_out("pyromancer"), target_height=1.12)


def build_storm_shaman():
    """Wolf-Pelt Hooded Storm Shaman with curved bison horns & crackling lightning totem."""
    clear_scene()
    m_pelt = mat("ss_pelt", 0x334155, roughness=0.85)
    m_blue = mat("ss_blue", 0x1e3a8a, roughness=0.68)
    m_bone = mat("ss_bone", 0xe2e8f0, roughness=0.55)
    m_skin = mat("ss_skin", 0xd6b08c, roughness=0.72)
    m_bolt = mat("ss_bolt", 0xfacc15, roughness=0.12, emission=0xfde047, emission_strength=3.0)

    _humanoid_body(m_blue, m_pelt, m_bone, m_skin, m_bolt, robe=True, stout=True)
    # Wolf-head pelt hood + sweeping bull/bison storm horns
    add_sphere("head", r=0.115, segs=10, rings=8, loc=(0, 0, 0.80), m=m_skin)
    add_sphere("pelt_hood", r=0.145, segs=10, rings=8, scale=(1.1, 1.2, 0.95), loc=(0, 0.03, 0.84), m=m_pelt)
    add_box("wolf_snout", size=(0.12, 0.15, 0.07), loc=(0, -0.10, 0.94), m=m_pelt, bevel=0.02)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.022, segs=6, rings=4, loc=(sx * 0.044, -0.11, 0.81), m=m_bolt)
        add_tube_path(f"horn_{sx}", [(sx * 0.13, 0.02, 0.88), (sx * 0.26, -0.02, 0.94), (sx * 0.24, -0.08, 1.08)], [0.034, 0.022, 0.006], sides=6, m=m_bone)
    # Jagged lightning-forked storm staff
    add_cylinder("pole", r1=0.028, r2=0.024, depth=1.10, verts=7, loc=(0.30, -0.20, 0.56), m=m_pelt)
    add_tube_path("bolt_top", [(0.30, -0.20, 1.08), (0.38, -0.22, 1.18), (0.24, -0.22, 1.28), (0.34, -0.22, 1.40)], [0.032, 0.026, 0.022, 0.008], sides=4, m=m_bolt, smooth=False)
    finalize_and_export(_out("storm_shaman"), target_height=1.14)


def build_glyph_weaver():
    """Floating geometric masked Rune-Glyph Arcanist surrounded by 3 hexagonal glyph plates."""
    clear_scene()
    m_robe = mat("gw_robe", 0x3b0764, roughness=0.62)
    m_gold = mat("gw_gold", 0xfbbf24, roughness=0.25, metallic=0.88)
    m_glow = mat("gw_glow", 0x38bdf8, roughness=0.12, emission=0x0ea5e9, emission_strength=2.8)
    m_dark = mat("gw_dark", 0x0f172a, roughness=0.55)

    add_lathe("float_robe", [(0.05, 0.10), (0.24, 0.34), (0.14, 0.54), (0.18, 0.72)], sides=8, m=m_robe, smooth=False)
    add_box("mask", size=(0.18, 0.14, 0.22), loc=(0, -0.02, 0.86), m=m_gold, bevel=0.02)
    add_box("eye_slit", size=(0.14, 0.04, 0.035), loc=(0, -0.09, 0.88), m=m_glow)
    add_torus("ring_b", major_r=0.30, minor_r=0.018, major_segs=6, loc=(0, 0.14, 0.78), rot=(math.pi / 2, 0, 0), m=m_gold)
    # 3 floating hexagonal glyph tablets orbiting in front/sides
    for idx, (gx, gy, gz, rz) in enumerate([(-0.34, -0.18, 0.62, 0.5), (0.34, -0.18, 0.62, -0.5), (0.0, -0.32, 0.50, 0.0)]):
        add_cylinder(f"gl_{idx}", r1=0.11, r2=0.11, depth=0.022, verts=6, loc=(gx, gy, gz), rot=(math.pi / 2, 0, rz), m=m_dark)
        add_torus(f"glr_{idx}", major_r=0.09, minor_r=0.012, major_segs=6, loc=(gx, gy - 0.01, gz), rot=(math.pi / 2, 0, rz), m=m_glow)
    finalize_and_export(_out("glyph_weaver"), target_height=1.12)


def build_fate_scribe():
    """Golden-blindfolded Destiny Chronicler carrying an unrolled floating golden scroll & glowing quill-spear."""
    clear_scene()
    m_robe = mat("fsc_robe", 0x334155, roughness=0.68)
    m_cream = mat("fsc_scrl", 0xfef3c7, roughness=0.55, emission=0xfde68a, emission_strength=0.45)
    m_gold = mat("fsc_gold", 0xfbbf24, roughness=0.26, metallic=0.88)
    m_glow = mat("fsc_glow", 0x22d3ee, roughness=0.12, emission=0x22d3ee, emission_strength=2.6)

    _humanoid_body(m_robe, m_gold, m_gold, m_cream, m_glow, robe=True)
    add_sphere("head", r=0.115, segs=10, rings=8, loc=(0, 0, 0.80), m=m_cream)
    add_cylinder("blindfold", r1=0.122, r2=0.122, depth=0.06, verts=12, loc=(0, 0, 0.81), m=m_gold)
    add_cone("hood", r=0.15, depth=0.22, verts=8, loc=(0, 0.04, 0.92), rot=(-0.3, 0, 0), m=m_robe)
    # Giant unrolled glowing destiny scroll hovering on left
    add_box("scroll", size=(0.24, 0.02, 0.44), loc=(-0.28, -0.22, 0.58), rot=(0.15, 0, 0.35), m=m_cream, bevel=0.004)
    add_cylinder("sc_t", r1=0.025, r2=0.025, depth=0.30, verts=8, loc=(-0.28, -0.20, 0.80), rot=(0, math.pi / 2, 0.35), m=m_gold)
    add_cylinder("sc_b", r1=0.025, r2=0.025, depth=0.30, verts=8, loc=(-0.28, -0.24, 0.36), rot=(0, math.pi / 2, 0.35), m=m_gold)
    # Giant glowing Quill-Spear in right hand
    add_cylinder("quill_s", r1=0.02, r2=0.008, depth=1.15, verts=6, loc=(0.28, -0.22, 0.62), rot=(0.18, 0, 0), m=m_gold)
    add_blade("quill_f", length=0.45, width=0.14, thickness=0.018, loc=(0.28, -0.28, 0.90), rot=(0.18, 0, 0), m=m_glow)
    finalize_and_export(_out("fate_scribe"), target_height=1.12)


def build_time_weaver():
    """Bronze & Teal Clockwork Monk with pendulum staff & Roman dial halo."""
    clear_scene()
    m_robe = mat("twv_robe", 0x0e7490, roughness=0.58)
    m_bronze = mat("twv_brz", 0xd97706, roughness=0.26, metallic=0.88)
    m_dark = mat("twv_dark", 0x0f172a, roughness=0.72)
    m_glow = mat("twv_glow", 0x22d3ee, roughness=0.12, emission=0x06b6d4, emission_strength=2.6)

    _humanoid_body(m_robe, m_dark, m_bronze, m_dark, m_glow, robe=True)
    add_cylinder("head_d", r1=0.115, r2=0.115, depth=0.18, verts=12, loc=(0, 0, 0.81), m=m_bronze)
    add_sphere("face_g", r=0.095, segs=10, rings=8, scale=(1, 0.4, 1), loc=(0, -0.09, 0.81), m=m_glow)
    add_gear("back_gear", r_outer=0.28, thickness=0.03, teeth=12, loc=(0, 0.16, 0.78), rot=(math.pi / 2, 0, 0), m=m_bronze)
    # Pendulum staff
    add_cylinder("p_rod", r1=0.022, r2=0.022, depth=1.12, verts=8, loc=(0.27, -0.20, 0.56), m=m_bronze)
    add_torus("p_ring", major_r=0.12, minor_r=0.02, loc=(0.27, -0.20, 1.12), rot=(math.pi / 2, 0, 0), m=m_bronze)
    add_sphere("p_bob", r=0.055, segs=10, rings=8, loc=(0.27, -0.20, 1.12), m=m_glow)
    finalize_and_export(_out("time_weaver"), target_height=1.12)


def build_cronos_cultist():
    """Pointed hourglass-hooded acolyte with jagged clock-hand dagger & floating pocket-watch."""
    clear_scene()
    m_robe = mat("cc_robe", 0x134e4a, roughness=0.72)
    m_brz = mat("cc_brz", 0xb45309, roughness=0.30, metallic=0.85)
    m_dark = mat("cc_dark", 0x0f172a, roughness=0.85)
    m_glow = mat("cc_glow", 0x2dd4bf, roughness=0.12, emission=0x14b8a6, emission_strength=2.6)

    _humanoid_body(m_robe, m_dark, m_brz, m_dark, m_glow, robe=True)
    # Tall pointed cultist mitre hood
    add_cone("mitre", r=0.14, depth=0.38, verts=6, loc=(0, 0, 0.94), m=m_robe)
    add_box("eye_bar", size=(0.12, 0.04, 0.03), loc=(0, -0.10, 0.82), m=m_glow)
    # Jagged clock-hand dagger in right hand + hanging hourglass talisman in left
    add_blade("clock_dag", length=0.48, width=0.075, thickness=0.02, loc=(0.26, -0.22, 0.44), rot=(0.75, 0, 0), m=m_brz)
    add_cone("hg_t", r=0.07, depth=0.11, verts=8, loc=(-0.25, -0.24, 0.52), rot=(math.pi, 0, 0), m=m_glow)
    add_cone("hg_b", r=0.07, depth=0.11, verts=8, loc=(-0.25, -0.24, 0.41), m=m_glow)
    finalize_and_export(_out("cronos_cultist"), target_height=1.08)


def build_void_cultist():
    """Faceless single-eyed Void Zealot with tentacle-hem robe & wavy sacrificial kris."""
    clear_scene()
    m_robe = mat("vc_robe", 0x1e0a3c, roughness=0.72)
    m_dark = mat("vc_dark", 0x090514, roughness=0.88)
    m_acc = mat("vc_acc", 0x7e22ce, roughness=0.40, metallic=0.45)
    m_glow = mat("vc_glow", 0xe879f9, roughness=0.10, emission=0xc084fc, emission_strength=3.0)

    _humanoid_body(m_robe, m_dark, m_acc, m_dark, m_glow, robe=True)
    # Tentacle hem fringes
    for i in range(6):
        a = (2 * math.pi * i) / 6.0
        add_tube_path(f"ht_{i}", [(math.cos(a) * 0.22, math.sin(a) * 0.22, 0.14), (math.cos(a) * 0.30, math.sin(a) * 0.30, 0.03)], [0.04, 0.012], sides=6, m=m_acc)
    # Single Cyclops Void-Eye Hood
    add_sphere("hood", r=0.145, segs=10, rings=8, scale=(1.0, 1.15, 1.15), loc=(0, 0.01, 0.82), m=m_robe)
    add_sphere("single_eye", r=0.065, segs=10, rings=8, scale=(1.2, 0.45, 0.85), loc=(0, -0.13, 0.82), m=m_glow)
    add_sphere("pupil", r=0.028, segs=8, rings=6, scale=(0.45, 0.5, 1.1), loc=(0, -0.155, 0.82), m=m_dark)
    # Curved sacrificial void kris
    add_blade("kris", length=0.52, width=0.07, thickness=0.02, loc=(0.26, -0.22, 0.44), rot=(0.65, 0, 0), m=m_glow, curve_y=-0.10)
    finalize_and_export(_out("void_cultist"), target_height=1.08)


def build_eclipse_herald():
    """Tall monastic Eclipse Banner-Bearer holding a blazing Solar-Eclipse standard."""
    clear_scene()
    m_robe = mat("eh_robe", 0x0f172a, roughness=0.68)
    m_gold = mat("eh_gold", 0xf59e0b, roughness=0.25, metallic=0.88)
    m_glow = mat("eh_glow", 0xf97316, roughness=0.12, emission=0xf97316, emission_strength=2.8)
    m_dark = mat("eh_dark", 0x09090b, roughness=0.50)

    _humanoid_body(m_robe, m_dark, m_gold, m_dark, m_glow, robe=True)
    # Split eclipse mask
    add_sphere("head", r=0.12, segs=10, rings=8, loc=(0, 0, 0.81), m=m_dark)
    add_box("mask_r", size=(0.10, 0.06, 0.20), loc=(0.05, -0.09, 0.81), m=m_gold, bevel=0.012)
    add_sphere("eye_l", r=0.022, segs=6, rings=4, loc=(-0.045, -0.11, 0.82), m=m_glow)
    # Tall Solar-Eclipse Standard Pole
    add_cylinder("std_pole", r1=0.024, r2=0.024, depth=1.35, verts=8, loc=(0.28, -0.18, 0.68), m=m_gold)
    add_sphere("black_sun", r=0.14, segs=12, rings=10, scale=(1, 0.25, 1), loc=(0.28, -0.18, 1.36), m=m_dark)
    add_torus("sun_corona", major_r=0.17, minor_r=0.024, major_segs=18, loc=(0.28, -0.18, 1.36), rot=(math.pi / 2, 0, 0), m=m_glow)
    finalize_and_export(_out("eclipse_herald"), target_height=1.22)


def build_doom_inquisitor():
    """Tall Crimson Iron-Cowl Inquisitor with spiked iron collar & judgment halberd."""
    clear_scene()
    m_crim = mat("di_crim", 0x7f1d1d, roughness=0.62)
    m_iron = mat("di_iron", 0x1e293b, roughness=0.30, metallic=0.88)
    m_gold = mat("di_gold", 0xd97706, roughness=0.25, metallic=0.88)
    m_glow = mat("di_glow", 0xef4444, roughness=0.12, emission=0xff2222, emission_strength=2.8)

    _humanoid_body(m_crim, m_iron, m_gold, m_iron, m_glow, robe=True)
    # Spiked iron penitent collar around neck
    add_torus("collar", major_r=0.19, minor_r=0.028, major_segs=14, loc=(0, 0, 0.69), m=m_iron)
    for i in range(6):
        a = (2 * math.pi * i) / 6.0
        add_cone(f"csp_{i}", r=0.022, depth=0.12, verts=4, loc=(math.cos(a) * 0.20, math.sin(a) * 0.20, 0.77), m=m_gold)
    # Tall iron inquisitor steeple-helm
    add_lathe("ihelm", [(0.125, 0.72), (0.115, 0.90), (0.04, 1.12)], sides=6, m=m_iron, smooth=False)
    add_box("visor", size=(0.14, 0.04, 0.032), loc=(0, -0.11, 0.82), m=m_glow)
    # Crimson Judgment Halberd
    add_cylinder("hpole", r1=0.026, r2=0.026, depth=1.30, verts=8, loc=(0.28, -0.20, 0.65), rot=(0.15, 0, 0), m=m_iron)
    add_box("haxe", size=(0.24, 0.03, 0.30), loc=(0.38, -0.28, 1.12), rot=(0.15, 0, 0), m=m_glow, bevel=0.01)
    add_cone("hspike", r=0.05, depth=0.24, verts=4, loc=(0.28, -0.30, 1.34), rot=(0.15, 0, 0), m=m_gold)
    finalize_and_export(_out("doom_inquisitor"), target_height=1.20)


def build_abyssal_siren():
    """TRUE Mermaid/Siren with sinuous aquatic tail, finned coral crown & trident (NOT a Mage!)."""
    clear_scene()
    m_skin = mat("as_skin", 0x67e8f9, roughness=0.42, metallic=0.15)
    m_tail = mat("as_tail", 0x0f766e, roughness=0.28, metallic=0.35)
    m_fin = mat("as_fin", 0x06b6d4, roughness=0.20, emission=0x0891b2, emission_strength=1.4)
    m_coral = mat("as_cor", 0x1e3a8a, roughness=0.45)
    m_glow = mat("as_glow", 0x22d3ee, roughness=0.12, emission=0x22d3ee, emission_strength=2.8)

    # Sinuous mermaid tail coiled on the ground supporting upright upper torso
    add_tube_path(
        "mer_tail",
        [(0.0, 0.0, 0.44), (0.04, 0.08, 0.24), (0.14, 0.24, 0.10), (-0.06, 0.42, 0.08), (-0.24, 0.34, 0.14)],
        [0.14, 0.13, 0.11, 0.08, 0.04],
        sides=10,
        m=m_tail,
    )
    # Wide twin crescent tail flukes
    for sx in (-1, 1):
        add_box(f"fluke_{sx}", size=(0.22, 0.03, 0.14), loc=(-0.28 + sx * 0.08, 0.34, 0.18 + sx * 0.04), rot=(0.3, sx * 0.5, 0.6), m=m_fin, bevel=0.01)
    # Slender siren torso & coral breastplate
    add_lathe("torso", [(0.11, 0.44), (0.15, 0.62), (0.13, 0.72)], sides=10, m=m_skin)
    add_box("shell_top", size=(0.22, 0.18, 0.11), loc=(0, -0.04, 0.60), m=m_coral, bevel=0.025)
    for sx in (-1, 1):
        add_tube_path(f"arm_{sx}", [(sx * 0.17, 0, 0.68), (sx * 0.24, -0.10, 0.56), (sx * 0.25, -0.20, 0.52)], [0.042, 0.036, 0.032], sides=7, m=m_skin)
    # Head + aquatic fin ears + coral tiara
    add_sphere("head", r=0.11, segs=12, rings=8, loc=(0, 0, 0.84), m=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.022, segs=6, rings=4, loc=(sx * 0.042, -0.10, 0.85), m=m_glow)
        add_box(f"earfin_{sx}", size=(0.12, 0.02, 0.10), loc=(sx * 0.14, 0.03, 0.85), rot=(0, sx * -0.35, sx * 0.3), m=m_fin, bevel=0.005)
    for i in range(-2, 3):
        add_cone(f"cor_{i}", r=0.02, depth=0.12 + (2 - abs(i)) * 0.03, verts=4, loc=(i * 0.045, -0.02, 0.96), rot=(0, -i * 0.2, 0), m=m_fin)
    # Aquatic dorsal back fins (cleanly behind +Y)
    add_feather_wing("sfin_l", side=-1, span=0.45, height=0.42, loc=(-0.05, 0.14, 0.64), primary_m=m_fin, accent_m=m_tail, sweep_back=0.28)
    add_feather_wing("sfin_r", side=1,  span=0.45, height=0.42, loc=(0.05,  0.14, 0.64), primary_m=m_fin, accent_m=m_tail, sweep_back=0.28)
    # Glowing Abyssal Trident
    add_cylinder("tri_p", r1=0.022, r2=0.022, depth=1.18, verts=8, loc=(0.27, -0.22, 0.62), rot=(0.16, 0, 0), m=m_coral)
    add_box("tri_bar", size=(0.24, 0.035, 0.035), loc=(0.27, -0.31, 1.18), m=m_glow, bevel=0.008)
    for tx in (-0.10, 0.0, 0.10):
        add_cone(f"tri_t_{tx}", r=0.025, depth=0.20 if tx == 0 else 0.15, verts=4, loc=(0.27 + tx, -0.32, 1.28 if tx == 0 else 1.25), m=m_glow)
    finalize_and_export(_out("abyssal_siren"), target_height=1.16)


def build_rune_blade():
    """Animated Floating Spectral Runic Greatsword with ethereal gauntlet hands & orbiting rune-shards!"""
    clear_scene()
    m_blade = mat("rb_blade", 0x38bdf8, roughness=0.14, metallic=0.65, emission=0x0ea5e9, emission_strength=2.2)
    m_hilt = mat("rb_hilt", 0x1e293b, roughness=0.28, metallic=0.88)
    m_gold = mat("rb_gold", 0xfbbf24, roughness=0.22, metallic=0.90)
    m_ghost = mat("rb_ghost", 0x60a5fa, roughness=0.20, emission=0x3b82f6, emission_strength=1.5, alpha=0.82)

    # Massive levitating enchanted greatsword upright in mid-air
    add_sphere("pommel", r=0.065, segs=10, rings=8, loc=(0, 0, 0.16), m=m_gold)
    add_cylinder("grip", r1=0.036, r2=0.036, depth=0.24, verts=8, loc=(0, 0, 0.30), m=m_hilt)
    add_box("crossguard", size=(0.44, 0.08, 0.07), loc=(0, 0, 0.44), m=m_gold, bevel=0.015)
    add_sphere("guard_gem", r=0.065, segs=10, rings=8, loc=(0, -0.03, 0.44), m=m_blade)
    add_blade("main_blade", length=0.92, width=0.20, thickness=0.055, loc=(0, 0, 0.46), m=m_blade)
    # Floating spectral armored gauntlets gripping the air beside it
    for sx in (-1, 1):
        add_box(f"gaunt_{sx}", size=(0.10, 0.14, 0.12), loc=(sx * 0.24, -0.08, 0.38), rot=(0.2, sx * -0.4, 0), m=m_ghost, bevel=0.02)
    # Orbiting rune ring & floating arcane shards
    add_torus("rune_o1", major_r=0.38, minor_r=0.018, major_segs=20, loc=(0, 0, 0.72), rot=(0.65, 0.35, 0), m=m_gold)
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + 0.4
        add_crystal_prism(f"sh_{i}", r=0.04, h=0.18, sides=4, tip_h=0.06, loc=(math.cos(a) * 0.34, math.sin(a) * 0.34, 0.65 + (i % 2) * 0.18), m=m_ghost)
    finalize_and_export(_out("rune_blade"), target_height=1.18)


def build_celestial_slayer():
    """Radiant Ivory-and-Gold Archangelic Executioner with clean back feathered wings & sun-halberd."""
    clear_scene()
    m_ivory = mat("cs_iv", 0xf8fafc, roughness=0.32, metallic=0.35)
    m_gold = mat("cs_gd", 0xfbbf24, roughness=0.22, metallic=0.90)
    m_dark = mat("cs_dk", 0x1e293b, roughness=0.55)
    m_glow = mat("cs_gl", 0x38bdf8, roughness=0.12, emission=0x38bdf8, emission_strength=2.6)

    _humanoid_body(m_ivory, m_dark, m_gold, m_ivory, m_glow, robe=False, skirt_col=m_ivory)
    add_cylinder("helm", r1=0.125, r2=0.115, depth=0.22, verts=10, loc=(0, 0, 0.82), m=m_ivory, bevel=0.015)
    add_box("blind_g", size=(0.18, 0.05, 0.05), loc=(0, -0.11, 0.83), m=m_gold, bevel=0.008)
    add_torus("halo", major_r=0.24, minor_r=0.02, loc=(0, 0.15, 0.90), rot=(math.pi / 2, 0, 0), m=m_gold)
    add_feather_wing("csw_l", side=-1, span=0.80, height=0.64, loc=(-0.05, 0.18, 0.65), primary_m=m_ivory, accent_m=m_gold, sweep_back=0.32)
    add_feather_wing("csw_r", side=1,  span=0.80, height=0.64, loc=(0.05,  0.18, 0.65), primary_m=m_ivory, accent_m=m_gold, sweep_back=0.32)
    # Gleaming Sun-Halberd
    add_cylinder("pole", r1=0.024, r2=0.024, depth=1.32, verts=8, loc=(0.28, -0.20, 0.66), rot=(0.18, 0, 0), m=m_gold)
    add_blade("hblade", length=0.42, width=0.12, thickness=0.025, loc=(0.28, -0.32, 1.24), rot=(0.18, 0, 0), m=m_glow)
    finalize_and_export(_out("celestial_slayer"), target_height=1.20, max_width_ratio=1.55)


def build_black_sun_templar():
    """Heavy Obsidian Bucket-Helm Crusader with radiant black-sun emblem & sun-flamberge."""
    clear_scene()
    m_obs = mat("bst_obs", 0x111827, roughness=0.30, metallic=0.88)
    m_gold = mat("bst_gd", 0xf59e0b, roughness=0.24, metallic=0.90)
    m_glow = mat("bst_gl", 0xfbbf24, roughness=0.12, emission=0xf59e0b, emission_strength=2.8)
    m_cape = mat("bst_cp", 0x451a03, roughness=0.72)

    _humanoid_body(m_obs, m_obs, m_gold, m_obs, m_glow, robe=False, stout=True, skirt_col=m_cape)
    # Flat-topped Great Bucket Templar Helm with glowing amber cross-slit
    add_cylinder("bucket", r1=0.145, r2=0.140, depth=0.25, verts=10, loc=(0, 0, 0.83), m=m_obs, bevel=0.012)
    add_box("v_h", size=(0.17, 0.04, 0.032), loc=(0, -0.13, 0.84), m=m_glow)
    add_box("v_v", size=(0.032, 0.04, 0.14), loc=(0, -0.13, 0.81), m=m_gold)
    # Spiked Black-Sun Halo strictly behind back
    add_sphere("bsun", r=0.16, segs=12, rings=8, scale=(1, 0.25, 1), loc=(0, 0.17, 0.86), m=m_obs)
    add_torus("bsun_r", major_r=0.19, minor_r=0.022, loc=(0, 0.17, 0.86), rot=(math.pi / 2, 0, 0), m=m_glow)
    for i in range(8):
        a = (2 * math.pi * i) / 8.0
        add_cone(f"ray_{i}", r=0.028, depth=0.14, verts=4, loc=(math.cos(a) * 0.26, 0.17, 0.86 + math.sin(a) * 0.26), rot=(0, math.pi / 2 - a, 0), m=m_gold)
    add_blade("flamberge", length=0.90, width=0.12, thickness=0.03, loc=(0.30, -0.22, 0.46), rot=(0.25, 0, 0), m=m_glow)
    add_box("guard", size=(0.28, 0.05, 0.05), loc=(0.30, -0.22, 0.46), rot=(0.25, 0, 0), m=m_gold, bevel=0.01)
    finalize_and_export(_out("black_sun_templar"), target_height=1.18)


def build_chaos_praetorian():
    """Massive Jagged Magenta/Obsidian Centurion with Roman crest, spiked tower shield & chaos glaive."""
    clear_scene()
    m_obs = mat("cp_obs", 0x1e1028, roughness=0.32, metallic=0.82)
    m_mag = mat("cp_mag", 0xec4899, roughness=0.15, emission=0xdb2777, emission_strength=2.4)
    m_gold = mat("cp_gd", 0xc084fc, roughness=0.28, metallic=0.84)

    _humanoid_body(m_obs, m_obs, m_gold, m_obs, m_mag, robe=False, stout=True)
    # Roman Centurion Helmet with huge transverse glowing magenta crest
    add_sphere("helm", r=0.135, segs=10, rings=8, loc=(0, 0, 0.82), m=m_obs)
    add_box("crest", size=(0.34, 0.05, 0.14), loc=(0, 0.0, 0.99), m=m_mag, bevel=0.015)
    add_box("visor", size=(0.16, 0.04, 0.035), loc=(0, -0.13, 0.82), m=m_mag)
    # Spiked Tower Shield + Triple-Pronged Chaos Glaive
    add_shield("tshield", style="tower", w=0.32, h=0.46, loc=(-0.32, -0.20, 0.46), rot=(0, 0, 0.3), m_body=m_obs, m_rim=m_gold, m_emblem=m_mag)
    add_cylinder("gpole", r1=0.026, r2=0.026, depth=1.24, verts=8, loc=(0.32, -0.20, 0.62), rot=(0.22, 0, 0), m=m_obs)
    add_blade("gblade", length=0.42, width=0.11, thickness=0.028, loc=(0.32, -0.33, 1.18), rot=(0.22, 0, 0), m=m_mag)
    finalize_and_export(_out("chaos_praetorian"), target_height=1.18)


def build_fallen_knight():
    """Cracked rusted undead knight with broken helm horn, skeletal jaw & notched claymore."""
    clear_scene()
    m_rust = mat("fk_rust", 0x3f3f46, roughness=0.62, metallic=0.68)
    m_dark = mat("fk_dk", 0x18181b, roughness=0.78)
    m_bone = mat("fk_bn", 0xd4d4d8, roughness=0.65)
    m_glow = mat("fk_gl", 0xef4444, roughness=0.12, emission=0xdc2626, emission_strength=2.8)

    _humanoid_body(m_rust, m_dark, m_rust, m_bone, m_glow, robe=False)
    add_cylinder("helm", r1=0.13, r2=0.125, depth=0.18, verts=9, loc=(0, 0, 0.84), m=m_rust)
    add_box("jaw", size=(0.14, 0.13, 0.08), loc=(0, -0.02, 0.72), m=m_bone, bevel=0.015)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.024, segs=6, rings=4, loc=(sx * 0.045, -0.12, 0.82), m=m_glow)
    # One intact horn + one snapped broken horn!
    add_tube_path("h_ok", [(0.11, 0, 0.88), (0.20, 0.02, 1.00), (0.18, -0.04, 1.10)], [0.032, 0.02, 0.006], sides=6, m=m_bone)
    add_cylinder("h_brk", r1=0.032, r2=0.026, depth=0.09, verts=6, loc=(-0.14, 0, 0.92), rot=(0, 0.7, 0), m=m_bone)
    add_cape("tat_cape", width_top=0.28, width_bot=0.40, height=0.52, loc=(0, 0.14, 0.65), m=m_dark)
    add_blade("claymore", length=0.82, width=0.10, thickness=0.028, loc=(0.27, -0.22, 0.44), rot=(0.28, 0, 0), m=m_rust)
    add_shield("bsh", style="heater", w=0.28, h=0.40, loc=(-0.27, -0.20, 0.46), rot=(0, 0, 0.35), m_body=m_dark, m_rim=m_rust, m_emblem=m_glow)
    finalize_and_export(_out("fallen_knight"), target_height=1.12)


def build_twilight_reaper():
    """Floating shredded indigo wraith with crescent-moon hood & twin-bladed twilight scythe."""
    clear_scene()
    m_cloak = mat("tr_cl", 0x1e1b4b, roughness=0.72)
    m_dark = mat("tr_dk", 0x090d1a, roughness=0.90)
    m_moon = mat("tr_mn", 0x818cf8, roughness=0.22, metallic=0.80)
    m_glow = mat("tr_gl", 0xc084fc, roughness=0.12, emission=0xa855f7, emission_strength=2.8)

    add_lathe("wraith_body", [(0.04, 0.08), (0.24, 0.34), (0.15, 0.56), (0.18, 0.72)], sides=9, m=m_cloak)
    add_sphere("hood", r=0.15, segs=10, rings=8, scale=(1.0, 1.2, 1.1), loc=(0, 0.02, 0.84), m=m_cloak)
    add_sphere("void_f", r=0.105, segs=10, rings=8, loc=(0, -0.03, 0.83), m=m_dark)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.025, segs=6, rings=4, loc=(sx * 0.045, -0.12, 0.84), m=m_glow)
        add_tube_path(f"arm_{sx}", [(sx * 0.19, 0, 0.68), (sx * 0.25, -0.12, 0.54), (sx * 0.25, -0.22, 0.48)], [0.048, 0.04, 0.036], sides=7, m=m_cloak)
    # Crescent moon crest above hood
    add_torus("crescent", major_r=0.11, minor_r=0.02, major_segs=14, loc=(0, 0, 1.04), rot=(math.pi / 2, 0, 0), m=m_moon)
    # Twin-ended Twilight Crescent Scythe
    add_cylinder("spole", r1=0.024, r2=0.024, depth=1.28, verts=8, loc=(0.27, -0.22, 0.62), rot=(0.18, 0, 0), m=m_dark)
    add_blade("scythe_t", length=0.62, width=0.11, thickness=0.024, loc=(0.27, -0.32, 1.18), rot=(0.15, -1.35, 0.2), m=m_glow, curve_y=-0.16)
    add_blade("scythe_b", length=0.34, width=0.07, thickness=0.020, loc=(0.27, -0.12, 0.14), rot=(0.15, 1.45, 0.2), m=m_moon, curve_y=0.08)
    finalize_and_export(_out("twilight_reaper"), target_height=1.18)


def build_astral_stalker():
    """Hunched 4-eyed cosmic shadow stalker with elongated claws & starry nebula mantle."""
    clear_scene()
    m_body = mat("ast_bd", 0x0f172a, roughness=0.45, metallic=0.25)
    m_neb = mat("ast_nb", 0x312e81, roughness=0.35, emission=0x4f46e5, emission_strength=0.9)
    m_glow = mat("ast_gl", 0x38bdf8, roughness=0.10, emission=0x38bdf8, emission_strength=3.0)

    for sx in (-0.11, 0.11):
        add_tube_path(f"leg_{sx}", [(sx, 0.06, 0.36), (sx * 1.1, -0.06, 0.20), (sx, 0.02, 0.03)], [0.06, 0.048, 0.042], sides=7, m=m_body)
    add_tube_path("hunch", [(0, 0.06, 0.36), (0, -0.04, 0.56), (0, -0.16, 0.70)], [0.12, 0.16, 0.14], sides=9, m=m_body)
    add_sphere("head", r=0.12, segs=10, rings=8, scale=(0.9, 1.25, 0.85), loc=(0, -0.24, 0.76), m=m_body)
    # 4 glowing cyan stalker eyes
    for ex, ez, er in ((-0.05, 0.78, 0.022), (0.05, 0.78, 0.022), (-0.035, 0.74, 0.016), (0.035, 0.74, 0.016)):
        add_sphere(f"e_{ex}_{ez}", r=er, segs=6, rings=4, loc=(ex, -0.36, ez), m=m_glow)
    # Elongated shadow-clawed forelimbs
    for sx in (-1, 1):
        add_tube_path(f"arm_{sx}", [(sx * 0.18, -0.10, 0.66), (sx * 0.28, -0.20, 0.48), (sx * 0.25, -0.34, 0.34)], [0.05, 0.04, 0.035], sides=7, m=m_body)
        for ci in (-0.03, 0.0, 0.03):
            add_blade(f"claw_{sx}_{ci}", length=0.28, width=0.025, thickness=0.012, loc=(sx * 0.25 + ci, -0.34, 0.34), rot=(1.6, 0, sx * -0.15), m=m_glow)
    add_cape("neb_cape", width_top=0.28, width_bot=0.50, height=0.58, loc=(0, 0.06, 0.70), m=m_neb)
    finalize_and_export(_out("astral_stalker"), target_height=1.08)


def build_cursed_blacksmith():
    """Stocky demonic forge-smith with heavy apron, red-hot iron mask & colossal glowing forge hammer."""
    clear_scene()
    m_skin = mat("cb_sk", 0x3b231c, roughness=0.72)
    m_apron = mat("cb_ap", 0x1c1917, roughness=0.82)
    m_iron = mat("cb_ir", 0x292524, roughness=0.35, metallic=0.86)
    m_hot = mat("cb_ht", 0xf97316, roughness=0.16, emission=0xff5500, emission_strength=2.8)

    _humanoid_body(m_skin, m_apron, m_iron, m_skin, m_hot, robe=False, stout=True, skirt_col=m_apron)
    add_box("apron_f", size=(0.30, 0.06, 0.44), loc=(0, -0.20, 0.36), m=m_apron, bevel=0.015)
    add_cylinder("mask", r1=0.14, r2=0.135, depth=0.22, verts=8, loc=(0, 0, 0.80), m=m_iron, bevel=0.015)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.026, segs=6, rings=4, loc=(sx * 0.05, -0.135, 0.82), m=m_hot)
    # Mini anvil strapped on back
    add_box("anvil_b", size=(0.32, 0.14, 0.16), loc=(0, 0.24, 0.58), m=m_iron, bevel=0.02)
    # Red-hot colossal blacksmith hammer
    add_cylinder("shaft", r1=0.032, r2=0.032, depth=0.92, verts=8, loc=(0.32, -0.22, 0.56), rot=(0.2, 0, 0), m=m_apron)
    add_box("hhead", size=(0.24, 0.38, 0.22), loc=(0.32, -0.32, 0.96), rot=(0.2, 0, 0), m=m_iron, bevel=0.03)
    add_box("hhot", size=(0.25, 0.14, 0.16), loc=(0.32, -0.44, 0.98), rot=(0.2, 0, 0), m=m_hot, bevel=0.02)
    finalize_and_export(_out("cursed_blacksmith"), target_height=1.14)


def build_kobold_gunner():
    """TRUE scaly reptilian Kobold with snout, lizard tail, tiny horns & heavy brass blunderbuss!"""
    clear_scene()
    m_scale = mat("kg_sc", 0xb45309, roughness=0.58)
    m_belly = mat("kg_bl", 0xd97706, roughness=0.68)
    m_vest = mat("kg_vs", 0x334155, roughness=0.75)
    m_brass = mat("kg_br", 0xf59e0b, roughness=0.28, metallic=0.88)
    m_glow = mat("kg_gl", 0xf97316, roughness=0.14, emission=0xf97316, emission_strength=2.6)

    for sx in (-0.09, 0.09):
        add_cylinder(f"leg_{sx}", r1=0.045, r2=0.055, depth=0.22, verts=7, loc=(sx, 0, 0.13), m=m_scale)
    add_lathe("torso", [(0.13, 0.22), (0.17, 0.40), (0.14, 0.52)], sides=8, m=m_vest)
    # Reptilian kobold head with dragon-like snout & small horns
    add_sphere("head", r=0.12, segs=10, rings=8, loc=(0, -0.02, 0.64), m=m_scale)
    add_box("snout", size=(0.11, 0.18, 0.08), loc=(0, -0.16, 0.62), m=m_belly, bevel=0.02)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.024, segs=6, rings=4, loc=(sx * 0.052, -0.12, 0.67), m=m_glow)
        add_cone(f"horn_{sx}", r=0.022, depth=0.12, verts=5, loc=(sx * 0.075, 0.04, 0.74), rot=(0.6, sx * -0.4, 0), m=m_belly)
        add_tube_path(f"arm_{sx}", [(sx * 0.17, 0, 0.48), (sx * 0.22, -0.12, 0.42), (sx * 0.14, -0.24, 0.40)], [0.042, 0.036, 0.034], sides=6, m=m_scale)
    # Lizard tail!
    add_tube_path("tail", [(0, 0.12, 0.26), (0.04, 0.34, 0.20), (-0.05, 0.52, 0.16)], [0.055, 0.036, 0.012], sides=7, m=m_scale)
    # Oversized brass blunderbuss mortar cannon
    add_cylinder("barrel", r1=0.05, r2=0.095, depth=0.56, verts=10, loc=(0.10, -0.38, 0.42), rot=(math.pi / 2, 0, 0), m=m_brass, bevel=0.01)
    add_sphere("muzzle", r=0.065, segs=8, rings=6, loc=(0.10, -0.64, 0.42), m=m_glow)
    finalize_and_export(_out("kobold_gunner"), target_height=0.88)


def build_goblin():
    """Sneaky green hunched Goblin with long pointed ears, hooked nose & jagged dagger."""
    clear_scene()
    m_skin = mat("gb_sk", 0x4d7c0f, roughness=0.72)
    m_rag = mat("gb_rg", 0x78350f, roughness=0.85)
    m_met = mat("gb_mt", 0x94a3b8, roughness=0.35, metallic=0.82)
    m_eye = mat("gb_ey", 0xfacc15, roughness=0.14, emission=0xfacc15, emission_strength=2.6)

    for sx in (-0.09, 0.09):
        add_cylinder(f"leg_{sx}", r1=0.042, r2=0.052, depth=0.20, verts=7, loc=(sx, 0, 0.11), m=m_skin)
    add_lathe("torso", [(0.12, 0.20), (0.16, 0.36), (0.13, 0.48)], sides=8, m=m_rag)
    add_sphere("head", r=0.135, segs=10, rings=8, scale=(1.05, 1.0, 0.90), loc=(0, -0.05, 0.60), m=m_skin)
    add_cone("nose", r=0.032, depth=0.11, verts=5, loc=(0, -0.20, 0.59), rot=(1.45, 0, 0), m=m_skin)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.028, segs=6, rings=4, loc=(sx * 0.05, -0.16, 0.63), m=m_eye)
        add_cone(f"ear_{sx}", r=0.04, depth=0.22, verts=5, loc=(sx * 0.20, 0.0, 0.62), rot=(0, sx * -1.35, sx * 0.2), m=m_skin)
        add_tube_path(f"arm_{sx}", [(sx * 0.17, 0, 0.44), (sx * 0.22, -0.09, 0.36), (sx * 0.22, -0.18, 0.34)], [0.04, 0.035, 0.032], sides=6, m=m_skin)
    add_blade("dagger", length=0.38, width=0.065, thickness=0.02, loc=(0.22, -0.20, 0.34), rot=(0.8, 0, 0), m=m_met)
    finalize_and_export(_out("goblin"), target_height=0.84)


def build_orc():
    """Bulky green-skinned tusky Orc Brute with iron jaw-plate, bone pauldron & crude battleaxe."""
    clear_scene()
    m_skin = mat("or_sk", 0x365314, roughness=0.72)
    m_hide = mat("or_hd", 0x451a03, roughness=0.82)
    m_iron = mat("or_ir", 0x475569, roughness=0.38, metallic=0.82)
    m_bone = mat("or_bn", 0xfef3c7, roughness=0.55)
    m_eye = mat("or_ey", 0xef4444, roughness=0.14, emission=0xef4444, emission_strength=2.6)

    _humanoid_body(m_skin, m_hide, m_iron, m_skin, m_eye, robe=False, stout=True, skirt_col=m_hide)
    add_sphere("head", r=0.145, segs=10, rings=8, scale=(1.08, 1.0, 0.95), loc=(0, -0.03, 0.80), m=m_skin)
    add_box("jaw_ir", size=(0.18, 0.12, 0.08), loc=(0, -0.10, 0.72), m=m_iron, bevel=0.015)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.024, segs=6, rings=4, loc=(sx * 0.055, -0.16, 0.83), m=m_eye)
        add_cone(f"tusk_{sx}", r=0.02, depth=0.09, verts=5, loc=(sx * 0.065, -0.17, 0.78), rot=(-0.25, 0, 0), m=m_bone)
    # Giant crude notched orc battleaxe
    add_cylinder("shaft", r1=0.032, r2=0.032, depth=0.98, verts=7, loc=(0.33, -0.20, 0.56), rot=(0.22, 0, 0), m=m_hide)
    add_box("axe_b", size=(0.30, 0.04, 0.34), loc=(0.44, -0.30, 0.92), rot=(0.22, 0, 0), m=m_iron, bevel=0.012)
    finalize_and_export(_out("orc"), target_height=1.14)


def build_berserker_warrior():
    """Wild crimson war-painted Fury Barbarian with spiked mohawk & twin notched war-axes."""
    clear_scene()
    m_skin = mat("bw_sk", 0xd69e7e, roughness=0.70)
    m_red = mat("bw_rd", 0x991b1b, roughness=0.68)
    m_fur = mat("bw_fr", 0x451a03, roughness=0.86)
    m_iron = mat("bw_ir", 0x64748b, roughness=0.30, metallic=0.86)
    m_glow = mat("bw_gl", 0xf97316, roughness=0.14, emission=0xef4444, emission_strength=2.5)

    _humanoid_body(m_skin, m_fur, m_red, m_skin, m_glow, robe=False, stout=True, skirt_col=m_fur)
    add_sphere("head", r=0.13, segs=10, rings=8, loc=(0, 0, 0.81), m=m_skin)
    add_box("mohawk", size=(0.06, 0.24, 0.14), loc=(0, 0.02, 0.96), m=m_red, bevel=0.015)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.024, segs=6, rings=4, loc=(sx * 0.048, -0.125, 0.82), m=m_glow)
        # Twin axes!
        add_cylinder(f"ash_{sx}", r1=0.024, r2=0.024, depth=0.68, verts=7, loc=(sx * 0.32, -0.22, 0.50), rot=(0.35, sx * -0.15, 0), m=m_fur)
        add_box(f"abl_{sx}", size=(0.20, 0.032, 0.22), loc=(sx * 0.39, -0.32, 0.76), rot=(0.35, sx * -0.15, 0), m=m_iron, bevel=0.01)
    finalize_and_export(_out("berserker_warrior"), target_height=1.14)


def build_steppe_hunter():
    """Nomadic fur-capped Steppe Archer with curved horn bow & arrow quiver."""
    clear_scene()
    m_coat = mat("sh_ct", 0x78350f, roughness=0.78)
    m_fur = mat("sh_fr", 0xd6b08c, roughness=0.88)
    m_gold = mat("sh_gd", 0xd97706, roughness=0.35, metallic=0.65)
    m_skin = mat("sh_sk", 0xe2b490, roughness=0.72)
    m_eye = mat("sh_ey", 0xfbbf24, roughness=0.14, emission=0xf59e0b, emission_strength=2.2)

    _humanoid_body(m_coat, m_fur, m_gold, m_skin, m_eye, robe=False, skirt_col=m_coat)
    add_sphere("head", r=0.115, segs=10, rings=8, loc=(0, 0, 0.80), m=m_skin)
    # Conical nomadic fur cap
    add_torus("fur_rim", major_r=0.13, minor_r=0.042, loc=(0, 0, 0.88), m=m_fur)
    add_cone("cap_top", r=0.125, depth=0.20, verts=10, loc=(0, 0, 0.99), m=m_coat)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.02, segs=6, rings=4, loc=(sx * 0.044, -0.11, 0.81), m=m_eye)
    # Recurve horn bow on left + quiver on back
    add_tube_path("bow", [(-0.28, -0.22, 0.84), (-0.34, -0.28, 0.68), (-0.30, -0.24, 0.50), (-0.34, -0.28, 0.32), (-0.28, -0.22, 0.18)], 0.022, sides=6, m=m_gold)
    add_cylinder("quiver", r1=0.06, r2=0.05, depth=0.36, verts=8, loc=(0.10, 0.16, 0.56), rot=(0.15, 0.35, 0), m=m_fur)
    finalize_and_export(_out("steppe_hunter"), target_height=1.08)


# ===========================================================================
# PART 3: DISTINCT GOLEMS, AUTOMATONS, BEASTS, ELDRITCH & GLITCH MONSTERS
# ===========================================================================

def build_basalt_golem():
    """Craggy hexagonal volcanic basalt slabs bound by glowing magma veins."""
    clear_scene()
    m_rock = mat("bg_rk", 0x292524, roughness=0.88)
    m_dark = mat("bg_dk", 0x1c1917, roughness=0.92)
    m_lava = mat("bg_lv", 0xf97316, roughness=0.15, emission=0xff5500, emission_strength=2.8)

    for sx in (-0.20, 0.20):
        add_cylinder(f"leg_{sx}", r1=0.13, r2=0.15, depth=0.40, verts=6, loc=(sx, 0, 0.20), m=m_dark, smooth=False)
    add_cylinder("torso", r1=0.28, r2=0.36, depth=0.52, verts=6, loc=(0, 0, 0.64), m=m_rock, smooth=False)
    add_icosphere("magma_core", r=0.16, subdiv=1, loc=(0, -0.22, 0.64), m=m_lava, jitter=0.18, seed=4)
    add_cylinder("head", r1=0.15, r2=0.14, depth=0.20, verts=6, loc=(0, -0.08, 0.98), m=m_dark, smooth=False)
    add_box("visor", size=(0.18, 0.04, 0.045), loc=(0, -0.21, 0.98), m=m_lava)
    for sx in (-1, 1):
        add_crystal_prism(f"sh_{sx}", r=0.15, h=0.32, sides=6, tip_h=0.06, loc=(sx * 0.38, 0, 0.72), rot=(0, sx * -0.35, 0), m=m_rock)
        add_cylinder(f"arm_{sx}", r1=0.10, r2=0.12, depth=0.44, verts=6, loc=(sx * 0.44, -0.08, 0.46), rot=(0.2, 0, 0), m=m_rock, smooth=False)
        add_icosphere(f"fist_{sx}", r=0.15, subdiv=1, loc=(sx * 0.46, -0.14, 0.22), m=m_dark, jitter=0.15, seed=sx + 9)
    finalize_and_export(_out("basalt_golem"), target_height=1.22)


def build_obsidian_colossus():
    """Towering razor-sharp faceted black-glass obelisk titan with violet prism core."""
    clear_scene()
    m_obs = mat("oc_obs", 0x090d1a, roughness=0.16, metallic=0.82)
    m_purp = mat("oc_pp", 0xa855f7, roughness=0.12, emission=0xc084fc, emission_strength=2.8)

    for sx in (-0.20, 0.20):
        add_crystal_prism(f"leg_{sx}", r=0.12, h=0.46, sides=5, tip_h=0.08, loc=(sx, 0, 0.0), m=m_obs)
    add_crystal_prism("torso", r=0.36, h=0.74, sides=5, tip_h=0.24, loc=(0, 0, 0.36), m=m_obs)
    add_crystal_prism("core", r=0.14, h=0.42, sides=6, tip_h=0.12, loc=(0, -0.20, 0.48), m=m_purp)
    add_crystal_prism("head", r=0.14, h=0.34, sides=4, tip_h=0.14, loc=(0, -0.06, 0.96), m=m_obs)
    add_box("eye", size=(0.14, 0.04, 0.04), loc=(0, -0.18, 1.08), m=m_purp)
    # Floating razor-sharp obsidian shoulder shards & crystal blade-arms
    for sx in (-1, 1):
        add_crystal_prism(f"fsh_{sx}", r=0.12, h=0.44, sides=4, tip_h=0.18, loc=(sx * 0.46, 0.06, 0.78), rot=(0.15, sx * -0.4, 0), m=m_obs)
        add_blade(f"arm_{sx}", length=0.68, width=0.16, thickness=0.09, loc=(sx * 0.44, -0.10, 0.72), rot=(math.pi - 0.2, 0, 0), m=m_obs)
    finalize_and_export(_out("obsidian_colossus"), target_height=1.32)


def build_megalith_guardian():
    """Ancient mossy carved Stonehenge menhir body with glowing cyan glyphs & floating stone arms."""
    clear_scene()
    m_stone = mat("mg_st", 0x475569, roughness=0.88)
    m_moss = mat("mg_ms", 0x166534, roughness=0.86)
    m_rune = mat("mg_rn", 0x38bdf8, roughness=0.12, emission=0x0ea5e9, emission_strength=2.8)

    # Floating monolithic menhir torso hovering over rune circle
    add_torus("base_rune", major_r=0.36, minor_r=0.022, loc=(0, 0, 0.04), m=m_rune)
    add_box("menhir", size=(0.48, 0.30, 0.88), loc=(0, 0, 0.64), m=m_stone, bevel=0.04)
    add_box("moss_cap", size=(0.50, 0.32, 0.12), loc=(0, 0, 1.06), m=m_moss, bevel=0.03)
    # Carved glowing glyph face
    add_torus("glyph_ring", major_r=0.14, minor_r=0.022, loc=(0, -0.15, 0.76), rot=(math.pi / 2, 0, 0), m=m_rune)
    add_box("glyph_v", size=(0.04, 0.04, 0.40), loc=(0, -0.15, 0.68), m=m_rune)
    for sx in (-1, 1):
        add_box(f"arm_{sx}", size=(0.18, 0.18, 0.46), loc=(sx * 0.44, -0.06, 0.56), rot=(0.2, sx * -0.15, 0), m=m_stone, bevel=0.035)
        add_torus(f"armr_{sx}", major_r=0.13, minor_r=0.018, loc=(sx * 0.44, -0.06, 0.56), m=m_rune)
    finalize_and_export(_out("megalith_guardian"), target_height=1.24)


def build_rune_construct():
    """Sleek floating arcane marble-and-gold pyramid construct with detached floating gauntlets."""
    clear_scene()
    m_marb = mat("rc_mb", 0xe2e8f0, roughness=0.35, metallic=0.15)
    m_gold = mat("rc_gd", 0xfbbf24, roughness=0.24, metallic=0.88)
    m_glow = mat("rc_gl", 0x60a5fa, roughness=0.12, emission=0x3b82f6, emission_strength=2.8)

    # Inverted hovering arcane obelisk lower body
    add_cone("lower_pyr", r=0.26, depth=0.44, verts=4, loc=(0, 0, 0.34), rot=(math.pi, 0, math.pi / 4), m=m_marb)
    add_box("upper_t", size=(0.38, 0.28, 0.34), loc=(0, 0, 0.68), m=m_marb, bevel=0.03)
    add_sphere("core", r=0.11, segs=10, rings=8, loc=(0, -0.12, 0.68), m=m_glow)
    add_cone("head_pyr", r=0.14, depth=0.24, verts=4, loc=(0, 0, 1.00), rot=(0, 0, math.pi / 4), m=m_gold)
    add_torus("orbit", major_r=0.38, minor_r=0.02, loc=(0, 0, 0.66), rot=(0.4, 0.3, 0), m=m_gold)
    for sx in (-1, 1):
        add_box(f"hand_{sx}", size=(0.14, 0.16, 0.18), loc=(sx * 0.38, -0.14, 0.58), m=m_gold, bevel=0.025)
    finalize_and_export(_out("rune_construct"), target_height=1.16)


def build_steam_golem():
    """Riveted Copper Boiler-Belly Steam Automaton with smokestacks & piston-hammer fists."""
    clear_scene()
    m_cop = mat("sg_cp", 0x9a3412, roughness=0.32, metallic=0.85)
    m_brz = mat("sg_bz", 0xd97706, roughness=0.26, metallic=0.88)
    m_iron = mat("sg_ir", 0x292524, roughness=0.42, metallic=0.82)
    m_glow = mat("sg_gl", 0xfb923c, roughness=0.12, emission=0xf97316, emission_strength=2.8)

    for sx in (-0.18, 0.18):
        add_cylinder(f"leg_{sx}", r1=0.11, r2=0.09, depth=0.36, verts=10, loc=(sx, 0, 0.18), m=m_iron)
    # Round cylindrical riveted boiler belly!
    add_cylinder("boiler", r1=0.30, r2=0.30, depth=0.48, verts=14, loc=(0, 0, 0.60), m=m_cop, bevel=0.025)
    add_torus("gauge_r", major_r=0.11, minor_r=0.02, loc=(0, -0.30, 0.62), rot=(math.pi / 2, 0, 0), m=m_brz)
    add_sphere("furnace_g", r=0.09, segs=10, rings=8, scale=(1, 0.35, 1), loc=(0, -0.30, 0.62), m=m_glow)
    # Domed riveted diver-style head + twin back smokestacks
    add_sphere("dome_h", r=0.16, segs=12, rings=8, loc=(0, -0.02, 0.90), m=m_brz)
    add_cylinder("eye_p", r1=0.06, r2=0.06, depth=0.05, verts=10, loc=(0, -0.16, 0.92), rot=(math.pi / 2, 0, 0), m=m_glow)
    for sx in (-0.14, 0.14):
        add_cylinder(f"stack_{sx}", r1=0.055, r2=0.068, depth=0.34, verts=8, loc=(sx, 0.22, 0.96), m=m_iron)
        add_cylinder(f"arm_{sx}", r1=0.07, r2=0.07, depth=0.42, verts=8, loc=(sx * 2.8, -0.08, 0.50), rot=(0.25, 0, 0), m=m_iron)
        add_cylinder(f"piston_{sx}", r1=0.13, r2=0.13, depth=0.22, verts=10, loc=(sx * 2.8, -0.14, 0.26), m=m_brz, bevel=0.015)
    finalize_and_export(_out("steam_golem"), target_height=1.20)


def build_gear_automaton():
    """Slender Brass Clockwork Sentinel with interlocking chest gears, monocle lens & buzzsaw arm."""
    clear_scene()
    m_brz = mat("ga_bz", 0xd97706, roughness=0.26, metallic=0.88)
    m_steel = mat("ga_st", 0x475569, roughness=0.30, metallic=0.88)
    m_glow = mat("ga_gl", 0x38bdf8, roughness=0.12, emission=0x0ea5e9, emission_strength=2.8)

    for sx in (-0.11, 0.11):
        add_cylinder(f"leg_{sx}", r1=0.045, r2=0.06, depth=0.40, verts=8, loc=(sx, 0, 0.20), m=m_steel)
    add_box("torso", size=(0.30, 0.20, 0.36), loc=(0, 0, 0.58), m=m_brz, bevel=0.025)
    add_gear("chest_g", r_outer=0.13, thickness=0.03, teeth=10, loc=(0, -0.11, 0.58), rot=(math.pi / 2, 0, 0), m=m_steel)
    add_gear("back_g", r_outer=0.22, thickness=0.03, teeth=12, loc=(0, 0.14, 0.62), rot=(math.pi / 2, 0, 0), m=m_brz)
    # Lens-head
    add_cylinder("head", r1=0.11, r2=0.11, depth=0.18, verts=10, loc=(0, 0, 0.88), m=m_steel, bevel=0.015)
    add_cylinder("lens", r1=0.075, r2=0.075, depth=0.06, verts=12, loc=(0, -0.11, 0.88), rot=(math.pi / 2, 0, 0), m=m_glow)
    # Arms + rotating sawblade right hand
    add_cylinder("arm_l", r1=0.045, r2=0.045, depth=0.34, verts=8, loc=(-0.24, -0.06, 0.52), rot=(0.3, 0, 0), m=m_steel)
    add_cylinder("arm_r", r1=0.045, r2=0.045, depth=0.34, verts=8, loc=(0.24, -0.08, 0.52), rot=(0.45, 0, 0), m=m_steel)
    add_gear("saw", r_outer=0.18, thickness=0.025, teeth=12, loc=(0.24, -0.26, 0.42), rot=(0, math.pi / 2, 0), m=m_glow)
    finalize_and_export(_out("gear_automaton"), target_height=1.10)


def build_clockwork_guardian():
    """Ornate Grandfather-Clock Knight Automaton with Roman Clock-Face Shield & Pendulum Halberd."""
    clear_scene()
    m_gold = mat("cg_gd", 0xeab308, roughness=0.24, metallic=0.90)
    m_navy = mat("cg_nv", 0x1e293b, roughness=0.36, metallic=0.78)
    m_face = mat("cg_fc", 0xfef9c3, roughness=0.30, emission=0xfef08a, emission_strength=0.6)
    m_glow = mat("cg_gl", 0x22d3ee, roughness=0.12, emission=0x22d3ee, emission_strength=2.8)

    _humanoid_body(m_navy, m_navy, m_gold, m_gold, m_glow, robe=False, stout=True)
    # Ornate grandfather-clock gabled helm
    add_box("c_helm", size=(0.22, 0.20, 0.26), loc=(0, 0, 0.84), m=m_gold, bevel=0.02)
    add_cone("c_spire", r=0.14, depth=0.18, verts=4, loc=(0, 0, 1.05), rot=(0, 0, math.pi / 4), m=m_navy)
    add_box("c_visor", size=(0.16, 0.04, 0.04), loc=(0, -0.10, 0.84), m=m_glow)
    # Clock-Face Round Shield with clock hands!
    add_shield("clock_sh", style="round", w=0.40, h=0.40, loc=(-0.33, -0.20, 0.48), rot=(0, 0, 0.25), m_body=m_face, m_rim=m_gold)
    add_box("hand_h", size=(0.022, 0.04, 0.12), loc=(-0.33, -0.23, 0.52), rot=(0, 0.35, 0.25), m=m_navy)
    add_box("hand_m", size=(0.018, 0.04, 0.16), loc=(-0.30, -0.23, 0.50), rot=(0, -0.95, 0.25), m=m_navy)
    # Pendulum Halberd
    add_cylinder("hp", r1=0.026, r2=0.026, depth=1.28, verts=8, loc=(0.33, -0.20, 0.64), rot=(0.16, 0, 0), m=m_gold)
    add_cylinder("pdisc", r1=0.14, r2=0.14, depth=0.035, verts=14, loc=(0.33, -0.30, 1.18), rot=(math.pi / 2 + 0.16, 0, 0), m=m_glow)
    finalize_and_export(_out("clockwork_guardian"), target_height=1.20)


# ===========================================================================
# PART 4: DISTINCT QUADRUPEDS, ARACHNIDS, ELDRITCH & GLITCH ENEMIES
# ===========================================================================

def _sculpt_wolf(out_key, main_col, sec_col, acc_col, glow_col, mane_bolts=False, hell_horns=False, chrono_ring=False, ghostly=False):
    clear_scene()
    m_p = mat("w_p", main_col, roughness=0.55 if not ghostly else 0.18, emission=main_col if ghostly else None, emission_strength=0.6 if ghostly else 0.0, alpha=0.86 if ghostly else 1.0)
    m_s = mat("w_s", sec_col, roughness=0.65)
    m_a = mat("w_a", acc_col, roughness=0.25, metallic=0.65, emission=acc_col if mane_bolts else None, emission_strength=1.8 if mane_bolts else 0.0)
    m_g = mat("w_g", glow_col, roughness=0.12, emission=glow_col, emission_strength=2.8)

    # Lean athletic canine torso
    add_tube_path("w_body", [(0, -0.28, 0.42), (0, 0.02, 0.39), (0, 0.30, 0.37)], [0.16, 0.15, 0.13], sides=10, m=m_p, squash=(0.92, 1.08))
    # 4 athletic wolf legs
    for sx in (-1, 1):
        add_tube_path(f"fl_{sx}", [(sx * 0.12, -0.22, 0.38), (sx * 0.13, -0.24, 0.20), (sx * 0.12, -0.28, 0.03)], [0.055, 0.042, 0.036], sides=7, m=m_s)
        add_tube_path(f"bl_{sx}", [(sx * 0.12, 0.28, 0.36), (sx * 0.14, 0.36, 0.20), (sx * 0.12, 0.30, 0.03)], [0.064, 0.046, 0.038], sides=7, m=m_s)
    # Lupine head, long snout & upright pointed ears
    add_sphere("head", r=0.13, segs=10, rings=8, loc=(0, -0.42, 0.52), m=m_p)
    add_box("snout", size=(0.10, 0.20, 0.085), loc=(0, -0.56, 0.49), m=m_s, bevel=0.02)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.024, segs=6, rings=4, loc=(sx * 0.058, -0.51, 0.55), m=m_g)
        add_cone(f"ear_{sx}", r=0.038, depth=0.14, verts=5, loc=(sx * 0.085, -0.38, 0.66), rot=(-0.15, sx * -0.2, 0), m=m_p)
        if hell_horns:
            add_tube_path(f"hh_{sx}", [(sx * 0.08, -0.36, 0.60), (sx * 0.15, -0.22, 0.72), (sx * 0.12, -0.08, 0.78)], [0.028, 0.018, 0.005], sides=6, m=m_a)
    # Bushy sweeping wolf tail
    add_tube_path("tail", [(0, 0.32, 0.39), (0.04, 0.56, 0.44), (0.0, 0.74, 0.54)], [0.05, 0.07, 0.02], sides=8, m=m_a if ghostly else m_p)
    if mane_bolts:
        for i in range(6):
            a = (2 * math.pi * i) / 6.0
            add_cone(f"bolt_{i}", r=0.035, depth=0.22, verts=4, loc=(math.cos(a) * 0.16, -0.28, 0.48 + math.sin(a) * 0.16), rot=(0.6, math.cos(a) * -0.5, 0), m=m_a)
    if hell_horns:
        for i, yy in enumerate((-0.18, -0.02, 0.14)):
            add_cone(f"flm_{i}", r=0.045, depth=0.18, verts=5, loc=(0, yy, 0.58), rot=(0.35, 0, 0), m=m_g)
    if chrono_ring:
        add_torus("cr", major_r=0.22, minor_r=0.022, loc=(0, -0.26, 0.48), rot=(1.2, 0, 0), m=m_a)
    finalize_and_export(_out(out_key), target_height=0.96, max_width_ratio=1.55)


def build_spider():
    """Glossy 8-legged Black Widow Shadow Spider with red hourglass & venomous fangs."""
    clear_scene()
    m_blk = mat("sp_bk", 0x111827, roughness=0.28, metallic=0.25)
    m_leg = mat("sp_lg", 0x1f2937, roughness=0.40, metallic=0.30)
    m_red = mat("sp_rd", 0xef4444, roughness=0.14, emission=0xdc2626, emission_strength=2.6)

    add_sphere("abdomen", r=0.26, segs=12, rings=10, scale=(1.0, 1.25, 0.90), loc=(0, 0.24, 0.30), m=m_blk)
    add_box("mark", size=(0.10, 0.16, 0.03), loc=(0, 0.26, 0.53), m=m_red, bevel=0.008)
    add_sphere("ceph", r=0.15, segs=10, rings=8, loc=(0, -0.12, 0.26), m=m_blk)
    for ex, ez, er in ((-0.06, 0.30, 0.022), (-0.02, 0.31, 0.026), (0.02, 0.31, 0.026), (0.06, 0.30, 0.022)):
        add_sphere(f"eye_{ex}", r=er, segs=6, rings=4, loc=(ex, -0.26, ez), m=m_red)
    for sx in (-1, 1):
        add_cone(f"fang_{sx}", r=0.025, depth=0.10, verts=5, loc=(sx * 0.05, -0.26, 0.20), rot=(math.pi - 0.2, 0, 0), m=m_red)
        for i, sy in enumerate((-0.14, -0.04, 0.06, 0.16)):
            ang = (i - 1.5) * 0.38
            p0 = (sx * 0.12, sy, 0.26)
            p1 = (sx * 0.34, sy + math.sin(ang) * 0.12, 0.44)
            p2 = (sx * 0.50, sy + math.sin(ang) * 0.24, 0.03)
            add_tube_path(f"leg_{sx}_{i}", [p0, p1, p2], [0.026, 0.020, 0.010], sides=6, m=m_leg)
    finalize_and_export(_out("spider"), target_height=0.76, max_width_ratio=1.65)


def build_void_crawler():
    """Armored chitinous 6-legged alien Void Scarab-Centipede with pincer mandibles & crystal back."""
    clear_scene()
    m_chit = mat("vcw_ch", 0x2e1065, roughness=0.25, metallic=0.45)
    m_dark = mat("vcw_dk", 0x090d1a, roughness=0.40, metallic=0.55)
    m_glow = mat("vcw_gl", 0xc084fc, roughness=0.12, emission=0xa855f7, emission_strength=2.6)

    # 3 armored scarab segments
    for i, (yy, rr) in enumerate([(-0.18, 0.17), (0.08, 0.22), (0.34, 0.16)]):
        add_sphere(f"seg_{i}", r=rr, segs=10, rings=8, scale=(1.15, 1.0, 0.72), loc=(0, yy, 0.24), m=m_chit if i % 2 == 0 else m_dark)
        add_crystal_prism(f"cr_{i}", r=0.048, h=0.20, sides=5, tip_h=0.07, loc=(0, yy, 0.34), rot=(0.25, 0, 0), m=m_glow)
    # Huge curved pincer mandibles
    for sx in (-1, 1):
        add_tube_path(f"pinc_{sx}", [(sx * 0.10, -0.30, 0.22), (sx * 0.20, -0.44, 0.22), (sx * 0.08, -0.54, 0.22)], [0.04, 0.028, 0.008], sides=6, m=m_glow)
        for j, ly in enumerate((-0.14, 0.08, 0.28)):
            add_tube_path(f"leg_{sx}_{j}", [(sx * 0.18, ly, 0.22), (sx * 0.36, ly, 0.32), (sx * 0.44, ly, 0.03)], [0.032, 0.022, 0.012], sides=6, m=m_dark)
    finalize_and_export(_out("void_crawler"), target_height=0.82, max_width_ratio=1.55)


def build_cosmic_parasite():
    """Floating alien star-wasp parasite with glowing magenta energy wings & stinger sac."""
    clear_scene()
    m_body = mat("cpa_bd", 0x4c1d95, roughness=0.35, metallic=0.35)
    m_sac = mat("cpa_sc", 0xec4899, roughness=0.14, emission=0xdb2777, emission_strength=2.4)
    m_wing = mat("cpa_wg", 0x38bdf8, roughness=0.14, emission=0x0ea5e9, emission_strength=2.0, alpha=0.82)

    add_sphere("thorax", r=0.15, segs=10, rings=8, loc=(0, -0.06, 0.56), m=m_body)
    add_sphere("sac", r=0.20, segs=12, rings=8, scale=(0.95, 1.35, 0.95), loc=(0, 0.22, 0.48), m=m_sac)
    add_cone("stinger", r=0.045, depth=0.22, verts=6, loc=(0, 0.48, 0.38), rot=(-1.9, 0, 0), m=m_body)
    add_cone("proboscis", r=0.035, depth=0.22, verts=6, loc=(0, -0.26, 0.48), rot=(1.8, 0, 0), m=m_wing)
    for sx in (-1, 1):
        add_box(f"wing_{sx}", size=(0.48, 0.18, 0.018), loc=(sx * 0.30, 0.04, 0.72), rot=(0.25, sx * -0.45, sx * 0.2), m=m_wing, bevel=0.005)
    finalize_and_export(_out("cosmic_parasite"), target_height=0.96, anchor_z=0.16)


def build_ember_elemental():
    """Swirling molten tornado of fire-shards with rocky glowing magma core & flame fists."""
    clear_scene()
    m_fire = mat("ee_fr", 0xf97316, roughness=0.12, emission=0xff5500, emission_strength=2.8)
    m_core = mat("ee_cr", 0xfef08a, roughness=0.10, emission=0xfde047, emission_strength=3.2)
    m_rock = mat("ee_rk", 0x292524, roughness=0.82)

    add_cone("vortex", r=0.24, depth=0.52, verts=8, loc=(0, 0, 0.32), rot=(math.pi, 0, 0), m=m_fire)
    add_icosphere("torso", r=0.24, subdiv=1, loc=(0, 0, 0.68), m=m_rock, jitter=0.2, seed=8)
    add_sphere("heart", r=0.16, segs=10, rings=8, loc=(0, -0.10, 0.68), m=m_core)
    add_cone("crown_f", r=0.16, depth=0.34, verts=6, loc=(0, 0, 1.02), m=m_fire)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, segs=6, rings=4, loc=(sx * 0.065, -0.22, 0.76), m=m_core)
        add_icosphere(f"fist_{sx}", r=0.13, subdiv=1, loc=(sx * 0.38, -0.14, 0.62), m=m_fire, jitter=0.22, seed=sx + 4)
    finalize_and_export(_out("ember_elemental"), target_height=1.10)


def build_ash_specter():
    """Floating hooded charcoal-and-cinder ghost tapering to a smoking ash wisp tail."""
    clear_scene()
    m_ash = mat("ash_bd", 0x475569, roughness=0.78)
    m_dark = mat("ash_dk", 0x1e293b, roughness=0.88)
    m_ember = mat("ash_em", 0xf97316, roughness=0.12, emission=0xf97316, emission_strength=3.0)

    add_tube_path("wisp", [(0, 0.14, 0.12), (-0.06, 0.06, 0.34), (0, 0, 0.62)], [0.02, 0.15, 0.22], sides=10, m=m_ash)
    add_sphere("hood", r=0.16, segs=10, rings=8, scale=(1.0, 1.2, 1.1), loc=(0, 0.02, 0.84), m=m_dark)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, segs=6, rings=4, loc=(sx * 0.055, -0.14, 0.85), m=m_ember)
        add_tube_path(f"claw_{sx}", [(sx * 0.20, 0, 0.68), (sx * 0.30, -0.18, 0.56)], [0.05, 0.015], sides=6, m=m_ash)
    for i in range(5):
        a = (2 * math.pi * i) / 5.0
        add_sphere(f"cinder_{i}", r=0.03, segs=6, rings=4, loc=(math.cos(a) * 0.30, math.sin(a) * 0.30, 0.45 + i * 0.10), m=m_ember)
    finalize_and_export(_out("ash_specter"), target_height=1.04)


def build_living_nightmare():
    """Twisted floating Shadow-Demon Phantom with wicked swept horns, huge claws & screaming void maw."""
    clear_scene()
    m_void = mat("ln_vd", 0x0f0720, roughness=0.55)
    m_mag = mat("ln_mg", 0xec4899, roughness=0.12, emission=0xd946ef, emission_strength=2.8)
    m_purp = mat("ln_pp", 0x581c87, roughness=0.42, emission=0x7e22ce, emission_strength=1.0)

    add_tube_path("body", [(0, 0.12, 0.12), (0, 0.04, 0.42), (0, -0.02, 0.70)], [0.03, 0.18, 0.24], sides=10, m=m_void)
    add_sphere("head", r=0.16, segs=10, rings=8, scale=(0.95, 1.1, 1.2), loc=(0, -0.04, 0.90), m=m_void)
    add_sphere("maw", r=0.08, segs=8, rings=6, scale=(0.8, 0.5, 1.35), loc=(0, -0.18, 0.84), m=m_mag)
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, segs=6, rings=4, loc=(sx * 0.06, -0.18, 0.94), m=m_mag)
        add_tube_path(f"horn_{sx}", [(sx * 0.10, 0.0, 0.98), (sx * 0.26, 0.08, 1.14), (sx * 0.22, -0.06, 1.26)], [0.042, 0.026, 0.006], sides=6, m=m_purp)
        add_tube_path(f"arm_{sx}", [(sx * 0.22, 0, 0.72), (sx * 0.36, -0.14, 0.60), (sx * 0.32, -0.32, 0.50)], [0.06, 0.045, 0.035], sides=7, m=m_void)
        for ci in (-0.03, 0.0, 0.03):
            add_cone(f"cl_{sx}_{ci}", r=0.015, depth=0.16, verts=4, loc=(sx * 0.32 + ci, -0.38, 0.46), rot=(1.4, 0, 0), m=m_mag)
    finalize_and_export(_out("living_nightmare"), target_height=1.18)


def build_madness_eye():
    """Giant floating Beholder-style Eldritch Eyeball with slit pupil & 6 writhing eye-stalks."""
    clear_scene()
    m_flesh = mat("me_fl", 0x4c1d95, roughness=0.45)
    m_sclera = mat("me_sc", 0xfef3c7, roughness=0.18, emission=0xfde68a, emission_strength=0.6)
    m_iris = mat("me_ir", 0xec4899, roughness=0.10, emission=0xec4899, emission_strength=2.8)
    m_pupil = mat("me_pp", 0x09090b, roughness=0.20)
    m_gold = mat("me_gd", 0xfbbf24, roughness=0.24, metallic=0.88)

    add_sphere("orb", r=0.30, segs=16, rings=12, loc=(0, 0, 0.62), m=m_flesh)
    add_sphere("sclera", r=0.20, segs=14, rings=10, scale=(1.0, 0.45, 1.0), loc=(0, -0.24, 0.62), m=m_sclera)
    add_sphere("iris", r=0.13, segs=12, rings=8, scale=(1.0, 0.4, 1.0), loc=(0, -0.29, 0.62), m=m_iris)
    add_sphere("pupil", r=0.055, segs=8, rings=6, scale=(0.45, 0.4, 1.5), loc=(0, -0.32, 0.62), m=m_pupil)
    add_torus("ring", major_r=0.44, minor_r=0.022, major_segs=20, loc=(0, 0, 0.62), rot=(0.55, 0.35, 0), m=m_gold)
    # 6 writhing eye-stalks radiating from top & sides
    for i in range(6):
        a = (2 * math.pi * i) / 6.0 + 0.25
        p0 = (math.cos(a) * 0.22, math.sin(a) * 0.22, 0.72)
        p1 = (math.cos(a) * 0.40, math.sin(a) * 0.36, 0.92 + (i % 2) * 0.12)
        p2 = (math.cos(a) * 0.44, math.sin(a) * 0.30 - 0.10, 0.98 + (i % 2) * 0.10)
        add_tube_path(f"stalk_{i}", [p0, p1, p2], [0.04, 0.028, 0.022], sides=6, m=m_flesh)
        add_sphere(f"mini_eye_{i}", r=0.045, segs=8, rings=6, loc=p2, m=m_iris)
    finalize_and_export(_out("madness_eye"), target_height=1.12, anchor_z=0.12)


# Distinct Cyber Glitch Enemies (each completely unique!)
def build_glitch_enemies():
    m_obs = lambda n: mat(n, 0x090d1a, roughness=0.28, metallic=0.80)
    m_c = lambda n, c=0x06b6d4: mat(n, c, roughness=0.12, emission=c, emission_strength=2.8)
    m_m = lambda n, c=0xec4899: mat(n, c, roughness=0.12, emission=c, emission_strength=2.8)

    # 1. glitch_binary_assassin — lean cyber-blade prowler with dual cyan neon blades
    clear_scene()
    o, c, m = m_obs("gba_o"), m_c("gba_c"), m_m("gba_m")
    _humanoid_body(o, o, c, o, m, robe=False)
    add_box("helm", size=(0.20, 0.22, 0.20), loc=(0, 0, 0.82), m=o, bevel=0.012)
    add_box("visor", size=(0.18, 0.04, 0.045), loc=(0, -0.11, 0.83), m=c)
    add_blade("bl_r", length=0.58, width=0.075, thickness=0.02, loc=(0.28, -0.22, 0.44), rot=(0.8, 0.15, 0), m=c)
    add_blade("bl_l", length=0.58, width=0.075, thickness=0.02, loc=(-0.28, -0.22, 0.44), rot=(0.8, -0.15, 0), m=m)
    finalize_and_export(_out("glitch_binary_assassin"), target_height=1.06)

    # 2. glitch_corrupt_drone — floating hexagonal quad-thruster spy drone
    clear_scene()
    o, c, m = m_obs("gcd_o"), m_c("gcd_c", 0x22d3ee), m_m("gcd_m", 0xf43f5e)
    add_cylinder("hull", r1=0.28, r2=0.24, depth=0.18, verts=6, loc=(0, 0, 0.62), m=o, smooth=False)
    add_sphere("eye", r=0.11, segs=12, rings=8, loc=(0, -0.22, 0.62), m=m)
    add_torus("ring", major_r=0.38, minor_r=0.02, major_segs=6, loc=(0, 0, 0.62), m=c)
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + math.pi / 4.0
        add_cylinder(f"pod_{i}", r1=0.07, r2=0.05, depth=0.18, verts=8, loc=(math.cos(a) * 0.38, math.sin(a) * 0.38, 0.62), m=o)
        add_cone(f"thr_{i}", r=0.045, depth=0.14, verts=6, loc=(math.cos(a) * 0.38, math.sin(a) * 0.38, 0.46), rot=(math.pi, 0, 0), m=c)
    finalize_and_export(_out("glitch_corrupt_drone"), target_height=0.90, anchor_z=0.20)

    # 3. glitch_dead_pixel — floating fragmented RGB cube cluster
    clear_scene()
    o, c, m = m_obs("gdp_o"), m_c("gdp_c", 0x06b6d4), m_m("gdp_m", 0xa855f7)
    add_box("core", size=(0.34, 0.34, 0.34), loc=(0, 0, 0.56), rot=(0.45, 0.55, 0.3), m=o, bevel=0.01)
    for i, (dx, dy, dz, sz, mat_u) in enumerate([
        (-0.24, -0.14, 0.72, 0.11, c), (0.26, 0.12, 0.64, 0.12, m), (0.14, -0.22, 0.38, 0.09, c),
        (-0.20, 0.22, 0.40, 0.10, m), (0.0, 0.0, 0.90, 0.10, c), (-0.12, -0.18, 0.80, 0.07, m),
    ]):
        add_box(f"px_{i}", size=(sz, sz, sz), loc=(dx, dy, dz), m=mat_u, bevel=0.005)
    finalize_and_export(_out("glitch_dead_pixel"), target_height=0.86, anchor_z=0.16)

    # 4. glitch_error_weaver — hooded digital phantom with floating neon "X" error panels
    clear_scene()
    o, c, m = m_obs("gew_o"), m_c("gew_c", 0x38bdf8), m_m("gew_m", 0xec4899)
    add_lathe("robe", [(0.05, 0.10), (0.24, 0.36), (0.16, 0.72)], sides=6, m=o, smooth=False)
    add_box("head", size=(0.20, 0.20, 0.22), loc=(0, 0, 0.86), m=o, bevel=0.01)
    add_box("x1", size=(0.14, 0.03, 0.03), loc=(0, -0.11, 0.86), rot=(0, 0.78, 0), m=m)
    add_box("x2", size=(0.14, 0.03, 0.03), loc=(0, -0.11, 0.86), rot=(0, -0.78, 0), m=m)
    for sx in (-1, 1):
        add_box(f"win_{sx}", size=(0.24, 0.02, 0.18), loc=(sx * 0.36, -0.18, 0.64), rot=(0, 0, sx * -0.4), m=c)
        add_box(f"winb_{sx}", size=(0.22, 0.03, 0.04), loc=(sx * 0.36, -0.19, 0.71), rot=(0, 0, sx * -0.4), m=m)
    finalize_and_export(_out("glitch_error_weaver"), target_height=1.08)

    # 5. glitch_firewall_sentinel — heavy orange/red riot guardian with holographic Firewall Barrier Shield!
    clear_scene()
    o, c, m = m_obs("gfs_o"), m_c("gfs_c", 0xf97316), m_m("gfs_m", 0xef4444)
    _humanoid_body(o, o, c, o, m, robe=False, stout=True)
    add_box("helm", size=(0.24, 0.22, 0.22), loc=(0, 0, 0.84), m=o, bevel=0.015)
    add_box("visor", size=(0.20, 0.04, 0.05), loc=(0, -0.11, 0.84), m=c)
    # Huge translucent holographic Firewall Shield
    m_fw = mat("gfs_fw", 0xf97316, roughness=0.10, emission=0xef4444, emission_strength=2.2, alpha=0.72)
    add_box("fw_shield", size=(0.54, 0.04, 0.76), loc=(-0.28, -0.28, 0.50), rot=(0, 0, 0.22), m=m_fw, bevel=0.01)
    add_box("fw_frame", size=(0.58, 0.06, 0.05), loc=(-0.28, -0.28, 0.88), rot=(0, 0, 0.22), m=c)
    add_box("fw_frame2", size=(0.58, 0.06, 0.05), loc=(-0.28, -0.28, 0.12), rot=(0, 0, 0.22), m=c)
    finalize_and_export(_out("glitch_firewall_sentinel"), target_height=1.18)

    # 6. glitch_pixel_wraith — tall sliced horizontally shifted glitch phantom
    clear_scene()
    o, c, m = m_obs("gpw_o"), m_c("gpw_c", 0x22d3ee), m_m("gpw_m", 0xc084fc)
    for i, (dx, sz, zz) in enumerate([(0.0, 0.22, 0.24), (0.08, 0.28, 0.40), (-0.07, 0.32, 0.56), (0.06, 0.26, 0.72), (-0.04, 0.22, 0.88)]):
        add_box(f"sl_{i}", size=(sz, 0.20, 0.11), loc=(dx, 0, zz), m=o, bevel=0.008)
        add_box(f"st_{i}", size=(sz * 1.06, 0.22, 0.025), loc=(dx, 0, zz + 0.06), m=c if i % 2 == 0 else m)
    add_box("eyes", size=(0.16, 0.04, 0.04), loc=(-0.04, -0.11, 0.88), m=c)
    finalize_and_export(_out("glitch_pixel_wraith"), target_height=1.06)

    # 7. glitch_reboot_terminal — standing retro-cyber server console terminal with glowing green CRT & antenna!
    clear_scene()
    o, g, c = m_obs("grt_o"), m_c("grt_g", 0x4ade80), m_c("grt_c", 0x06b6d4)
    add_box("ped", size=(0.44, 0.36, 0.54), loc=(0, 0, 0.27), m=o, bevel=0.015)
    add_box("desk", size=(0.48, 0.26, 0.06), loc=(0, -0.14, 0.55), rot=(0.25, 0, 0), m=o, bevel=0.01)
    add_box("keys", size=(0.36, 0.14, 0.03), loc=(0, -0.16, 0.58), rot=(0.25, 0, 0), m=c)
    add_box("mon", size=(0.46, 0.32, 0.38), loc=(0, 0.02, 0.78), m=o, bevel=0.02)
    add_box("screen", size=(0.38, 0.04, 0.28), loc=(0, -0.14, 0.78), m=g)
    add_cylinder("ant", r1=0.018, r2=0.01, depth=0.30, verts=6, loc=(0.16, 0.08, 1.10), m=c)
    add_sphere("ant_b", r=0.04, segs=8, rings=6, loc=(0.16, 0.08, 1.26), m=g)
    finalize_and_export(_out("glitch_reboot_terminal"), target_height=1.14)

    # 8. glitch_static_golem — massive blocky voxel-golem with glowing static cubes
    clear_scene()
    o, c, m = m_obs("gsg_o"), m_c("gsg_c", 0x06b6d4), m_m("gsg_m", 0xec4899)
    for sx in (-0.20, 0.20):
        add_box(f"leg_{sx}", size=(0.18, 0.18, 0.38), loc=(sx, 0, 0.19), m=o, bevel=0.01)
    add_box("torso", size=(0.56, 0.36, 0.46), loc=(0, 0, 0.62), m=o, bevel=0.012)
    add_box("core", size=(0.20, 0.06, 0.20), loc=(0, -0.18, 0.62), m=m)
    add_box("head", size=(0.24, 0.22, 0.20), loc=(0, -0.04, 0.96), m=o, bevel=0.01)
    add_box("visor", size=(0.20, 0.04, 0.06), loc=(0, -0.15, 0.96), m=c)
    for sx in (-1, 1):
        add_box(f"arm_{sx}", size=(0.18, 0.18, 0.52), loc=(sx * 0.42, -0.06, 0.48), m=o, bevel=0.01)
        add_box(f"vox_{sx}", size=(0.12, 0.12, 0.12), loc=(sx * 0.42, 0.04, 0.86), m=c if sx < 0 else m)
    finalize_and_export(_out("glitch_static_golem"), target_height=1.22)


def main():
    print("=== Generating Redesigned & Differentiated Monsters (v2) ===")
    # Part 1: Requested Fixes
    build_volcanic_drake()
    build_chronos_drake()
    build_magma_lizard()
    build_lava_worm()
    build_iron_gargoyle()
    build_war_bear()
    build_abyssal_tentacle()
    build_void_blob()
    build_miasma_aberration()
    build_dark_valkyrie()
    build_fallen_seraph()
    # Part 2: Differentiated Humanoid Monsters
    build_thorn_witch()
    build_dark_mage()
    build_pyromancer()
    build_storm_shaman()
    build_glyph_weaver()
    build_fate_scribe()
    build_time_weaver()
    build_cronos_cultist()
    build_void_cultist()
    build_eclipse_herald()
    build_doom_inquisitor()
    build_abyssal_siren()
    build_rune_blade()
    build_celestial_slayer()
    build_black_sun_templar()
    build_chaos_praetorian()
    build_fallen_knight()
    build_twilight_reaper()
    build_astral_stalker()
    build_cursed_blacksmith()
    build_kobold_gunner()
    build_goblin()
    build_orc()
    build_berserker_warrior()
    build_steppe_hunter()
    # Part 3: Distinct Golems & Automatons
    build_basalt_golem()
    build_obsidian_colossus()
    build_megalith_guardian()
    build_rune_construct()
    build_steam_golem()
    build_gear_automaton()
    build_clockwork_guardian()
    # Part 4: Distinct Quadrupeds, Arachnids, Eldritch & Glitch
    _sculpt_wolf("spectral_wolf", 0x0e7490, 0x164e63, 0x67e8f9, 0x22d3ee, ghostly=True)
    _sculpt_wolf("thunder_wolf",  0x312e81, 0x1e1b4b, 0xfacc15, 0xfde047, mane_bolts=True)
    _sculpt_wolf("hell_hound",    0x450a0a, 0x1c1917, 0xf97316, 0xff5500, hell_horns=True)
    _sculpt_wolf("temporal_hound",0x0f766e, 0x134e4a, 0xfbbf24, 0x2dd4bf, chrono_ring=True)
    build_spider()
    build_void_crawler()
    build_cosmic_parasite()
    build_ember_elemental()
    build_ash_specter()
    build_living_nightmare()
    build_madness_eye()
    build_glitch_enemies()
    print("=== All Monsters v2 Complete! ===")


if __name__ == "__main__":
    main()
