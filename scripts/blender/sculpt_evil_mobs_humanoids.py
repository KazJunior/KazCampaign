"""
Stylized Evil Tabletop-Miniature Humanoid Monster Sculptor (Blender 5.3).
Matches the exact smooth, polished, beveled craftsmanship of the 29 Hero Classes
(chibi_sculpt_utils.py) — WITHOUT looking cute ("sem deixar fofinho") and WITH
fierce, menacing, evil faces ("cara de mal"):
  - Sturdy, muscular villain miniature proportions (NOT big-head cute chibi!)
  - Smooth-shaded sculpted armor, robes, muscles, rounded pauldrons & beveled plates
  - Menacing evil faces: heavy furrowed V-brows, sharp slanted glowing eyes (zero cute
    catchlights!), angular jaw/cheekbones, snarling fanged mouths, protruding tusks,
    skull masks, or grim horned knight visors
  - Solidly gripped chunky weapons & sweeping capes
  - Normalized by body height so staves/wings/horns never shrink the body!

Covers all 32 humanoid normal monsters (bosses untouched):
  13 Champions & Glitch Champions
   6 Raiders & Warriors
  10 Cultists, Witches & Dark Casters
   3 Spectral / Glitch Humanoids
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
    MODELS_DIR,
    PREVIEW_DIR,
)

PREVIEW_PNG = os.path.join(PREVIEW_DIR, "preview_evil_humanoids.png")


def add_evil_horn(name, pts, rads, mat, n=10):
    add_tube(name, pts, rads, mat=mat, n=n, cap_start=True, cap_end=True, smooth=True)


def add_blade_mesh(name, hand, direction, length, width, thick, mat_blade, mat_edge=None):
    """Crisp beveled stylized sword/dagger blade firmly attached to grip."""
    d = Vector(direction).normalized()
    ref = Vector((0, 1, 0)) if abs(d.y) < 0.85 else Vector((1, 0, 0))
    side = d.cross(ref).normalized()
    fwd = side.cross(d).normalized()
    h = Vector(hand)
    bm = bmesh.new()
    rings = []
    for t, w, th in [(0.0, width, thick), (0.20, width * 1.06, thick * 1.02), (0.78, width * 0.82, thick * 0.78), (1.0, 0.004, 0.003)]:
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
    link_bm(name, bm, mat_blade, smooth=False)


def add_evil_face(head_z, head_r, m_skin, m_brow, m_eye_glow, m_dark, m_fang,
                  face_type="fanged", jaw_scale=1.0):
    """
    Sculpts a fierce, menacing, NON-CUTE stylized head & evil expression:
    - Angular sculpted cranium + strong jaw (smaller ratio than cute chibi!)
    - Heavy furrowed V-shaped angry brow ridge casting shadow over eyes
    - Sharp slanted glowing evil eyes (no cute round eyes, no white catchlights!)
    - Snarling open mouth with fangs / protruding tusks / grim sneer
    """
    # Cranium + cheekbones (slightly narrower, tougher than cute round chibi ball)
    add_sphere("head_cran", r=head_r, loc=(0, 0.0, head_z + 0.015), scale=(0.94, 0.96, 0.96), segs=18, rings=14, mat=m_skin)
    # Strong angular jaw & chin
    add_box("head_jaw", (head_r * 1.18 * jaw_scale, head_r * 1.05, head_r * 0.72),
            (0, -head_r * 0.22, head_z - head_r * 0.42), bevel=0.032, segments=2, mat=m_skin)
    # Prominent angry brow ridge overhanging the eye sockets
    add_box("brow_ridge", (head_r * 1.42, head_r * 0.56, head_r * 0.30),
            (0, -head_r * 0.68, head_z + head_r * 0.24), rot=(0.14, 0, 0), bevel=0.020, segments=2, mat=m_skin)
    # Dark sunken eye sockets
    for sx in (-1, 1):
        add_sphere(f"sock_{sx}", r=head_r * 0.24, loc=(sx * head_r * 0.38, -head_r * 0.80, head_z + head_r * 0.04),
                   scale=(1.15, 0.45, 0.68), rot=(0, sx * -0.25, 0), segs=12, rings=8, mat=m_dark)
        # Sharp slanted glowing evil eye!
        add_box(f"eye_{sx}", (head_r * 0.34, head_r * 0.14, head_r * 0.11),
                (sx * head_r * 0.38, -head_r * 0.88, head_z + head_r * 0.04),
                rot=(0.0, sx * -0.34, sx * 0.18), bevel=0.005, segments=1, mat=m_eye_glow, smooth=False)
        # Thick furrowed angry eyebrow slamming down toward the nose bridge!
        add_box(f"eyebrow_{sx}", (head_r * 0.48, head_r * 0.18, head_r * 0.11),
                (sx * head_r * 0.36, -head_r * 0.90, head_z + head_r * 0.18),
                rot=(0.08, sx * -0.42, sx * 0.14), bevel=0.008, segments=2, mat=m_brow)

    # Sharp hooked nose ridge (not a cute button nose!)
    add_box("nose", (head_r * 0.20, head_r * 0.26, head_r * 0.28),
            (0, -head_r * 0.92, head_z - head_r * 0.12), rot=(-0.22, 0, 0), bevel=0.010, segments=2, mat=m_skin)

    # Snarling mouth & fangs / tusks
    if face_type in ("fanged", "orc", "goblin"):
        # Dark snarling open mouth cavity
        add_box("mouth_cav", (head_r * 0.72, head_r * 0.22, head_r * 0.20),
                (0, -head_r * 0.80, head_z - head_r * 0.44), rot=(0.08, 0, 0), bevel=0.010, segments=1, mat=m_dark)
        if face_type == "orc":
            # Heavy lower jaw tusks jutting upward!
            for sx in (-1, 1):
                add_tube(f"tusk_{sx}",
                         [(sx * head_r * 0.34, -head_r * 0.82, head_z - head_r * 0.50),
                          (sx * head_r * 0.38, -head_r * 0.98, head_z - head_r * 0.36),
                          (sx * head_r * 0.36, -head_r * 1.00, head_z - head_r * 0.18)],
                         [0.022, 0.017, 0.004], mat=m_fang, n=8)
        else:
            # Sharp upper/lower fangs
            for sx in (-1, 1):
                add_crystal(f"fang_u_{sx}", (sx * head_r * 0.22, -head_r * 0.89, head_z - head_r * 0.39),
                            scale=(0.013, 0.012, 0.028), rot=(0.15, 0, 0), mat=m_fang)
                add_crystal(f"fang_l_{sx}", (sx * head_r * 0.12, -head_r * 0.89, head_z - head_r * 0.49),
                            scale=(0.011, 0.010, 0.022), rot=(-0.15, 0, 0), mat=m_fang)
    elif face_type == "grim":
        # Hard scowling grim mouth line + scarred chin
        add_box("scowl", (head_r * 0.56, head_r * 0.14, head_r * 0.065),
                (0, -head_r * 0.86, head_z - head_r * 0.44), rot=(0, 0, 0), bevel=0.006, segments=1, mat=m_dark)


def add_evil_helm(head_z, head_r, m_armor, m_dark, m_trim, m_glow, style="knight"):
    """Smooth stylized dark-fantasy knight greathelm / horned helm / shadowed cowl with glowing evil eyes!"""
    if style in ("knight", "horned_knight", "crown_knight"):
        # Smooth sculpted dark knight helm shell
        add_loft("helm_shell", [
            ring_ellipse((0, -0.01, head_z - head_r * 0.72), head_r * 0.86, head_r * 0.92, n=14),
            ring_ellipse((0, -0.02, head_z - head_r * 0.10), head_r * 1.04, head_r * 1.08, n=14),
            ring_ellipse((0, -0.01, head_z + head_r * 0.52), head_r * 0.96, head_r * 1.00, n=14),
            ring_ellipse((0,  0.00, head_z + head_r * 0.96), head_r * 0.56, head_r * 0.62, n=14),
        ], mat=m_armor)
        # Angular menacing visor faceplate + nasal ridge
        add_box("visor_mask", (head_r * 1.38, head_r * 0.48, head_r * 0.54),
                (0, -head_r * 0.86, head_z - head_r * 0.06), bevel=0.016, segments=2, mat=m_dark)
        add_box("nasal_bar", (head_r * 0.20, head_r * 0.34, head_r * 0.76),
                (0, -head_r * 1.00, head_z - head_r * 0.04), bevel=0.008, segments=2, mat=m_trim)
        # Heavy angled brow plate over the glowing eyes
        add_box("helm_brow", (head_r * 1.48, head_r * 0.52, head_r * 0.24),
                (0, -head_r * 0.84, head_z + head_r * 0.24), rot=(0.18, 0, 0), bevel=0.012, segments=2, mat=m_trim)
        # Fierce slanted glowing V-eyes inside the dark visor!
        for sx in (-1, 1):
            add_box(f"v_eye_{sx}", (head_r * 0.38, head_r * 0.14, head_r * 0.11),
                    (sx * head_r * 0.38, -head_r * 1.05, head_z + head_r * 0.04),
                    rot=(0.0, sx * -0.35, sx * 0.18), bevel=0.004, segments=1, mat=m_glow, smooth=False)
        # Top crest ridge
        add_box("helm_crest", (0.036, head_r * 1.42, head_r * 0.52),
                (0, 0.01, head_z + head_r * 0.92), bevel=0.008, segments=2, mat=m_trim)
        if style == "horned_knight":
            for sx in (-1, 1):
                add_evil_horn(f"khorn_{sx}", [
                    (sx * head_r * 0.75, -0.02, head_z + head_r * 0.38),
                    (sx * head_r * 1.45, -0.04, head_z + head_r * 0.82),
                    (sx * head_r * 1.25, -0.08, head_z + head_r * 1.45),
                ], [0.038, 0.026, 0.006], mat=m_trim)
        elif style == "crown_knight":
            add_ring("kcrown", (0, -0.01, head_z + head_r * 0.78), head_r * 0.92, 0.020, segs=16, rot=(0, 0, 0), mat=m_trim)
            for k in range(5):
                a = -1.1 + k * 0.55
                add_crystal(f"kc_sp_{k}", (math.sin(a) * head_r * 0.92, -0.01 - math.cos(a) * head_r * 0.92, head_z + head_r * 1.08),
                            scale=(0.024, 0.020, 0.072 if k == 2 else 0.050), mat=m_glow if k == 2 else m_trim)

    elif style in ("hood", "horned_hood", "witch", "crown_hood"):
        # Deep pitch-black shadowed face protruding cleanly into the hood opening + blazing slanted evil eyes!
        add_sphere("sh_face", r=head_r * 0.90, loc=(0, -0.055, head_z), scale=(0.90, 0.94, 0.96), segs=16, rings=12, mat=m_dark)
        for sx in (-1, 1):
            add_box(f"h_eye_{sx}", (head_r * 0.38, head_r * 0.16, head_r * 0.12),
                    (sx * head_r * 0.34, -head_r * 1.16, head_z + head_r * 0.04),
                    rot=(0.0, sx * -0.38, sx * 0.16), bevel=0.004, segments=1, mat=m_glow, smooth=False)
        # Thick sculpted smooth hood cowl draping behind & over the shadowed face (shifted +Y so face opens cleanly!)
        add_loft("hood_cowl", [
            ring_ellipse((0, 0.08, head_z - head_r * 0.88), head_r * 1.24, head_r * 1.12, n=14),
            ring_ellipse((0, 0.08, head_z + head_r * 0.05), head_r * 1.22, head_r * 1.14, n=14),
            ring_ellipse((0, 0.12, head_z + head_r * 0.82), head_r * 0.86, head_r * 0.88, n=14),
            ring_ellipse((0, 0.24, head_z + head_r * 1.02), head_r * 0.22, head_r * 0.24, n=14),
        ], mat=m_armor)
        # Trim rim framing the dark face opening
        add_ring("hood_rim", (0, -head_r * 0.58, head_z + 0.02), head_r * 0.98, 0.024, segs=16, rot=(math.pi * 0.5 + 0.14, 0, 0), mat=m_trim)
        if style == "horned_hood":
            for sx in (-1, 1):
                add_evil_horn(f"hhorn_{sx}", [
                    (sx * head_r * 0.82, -0.02, head_z + head_r * 0.42),
                    (sx * head_r * 1.55, -0.04, head_z + head_r * 0.86),
                    (sx * head_r * 1.32, -0.08, head_z + head_r * 1.48),
                ], [0.036, 0.024, 0.006], mat=m_trim)
        elif style == "witch":
            # Wicked crooked dark witch hat (NOT cute — jagged & sharp!)
            add_loft("what_brim", [
                ring_ellipse((0, 0.0, head_z + head_r * 0.65), head_r * 2.05, head_r * 1.92, n=16, wave_amp=0.06, wave_freq=5),
                ring_ellipse((0, 0.0, head_z + head_r * 0.82), head_r * 1.02, head_r * 1.02, n=16),
                ring_ellipse((0.06, 0.04, head_z + head_r * 1.50), head_r * 0.56, head_r * 0.56, n=16),
                ring_ellipse((0.18, 0.14, head_z + head_r * 2.15), 0.018, 0.018, n=16),
            ], mat=m_armor)
            add_ring("what_band", (0, 0, head_z + head_r * 0.86), head_r * 1.04, 0.026, segs=16, rot=(0, 0, 0), mat=m_trim)
        elif style == "crown_hood":
            add_ring("ccrown", (0, 0.0, head_z + head_r * 0.84), head_r * 1.02, 0.022, segs=16, rot=(0, 0, 0), mat=m_trim)
            for k in range(5):
                a = -1.1 + k * 0.55
                add_crystal(f"cc_sp_{k}", (math.sin(a) * head_r * 1.02, -math.cos(a) * head_r * 1.02, head_z + head_r * 1.18),
                            scale=(0.025, 0.020, 0.082 if k == 2 else 0.052), mat=m_glow if k == 2 else m_trim)


def add_stylized_body(m_armor, m_dark, m_trim, m_cloth, m_glow,
                      bulk=1.0, skirt=False, with_cape=True, pauldron_style="spiked"):
    """
    Smooth stylized tabletop-miniature body matching Hero Classes' craftsmanship,
    with athletic, trim, menacing villain proportions (lean waist, strong shoulders, NOT chubby!).
    Body height (feet to top of head): ~0.98 (head center at Z = 0.80, top ~0.96).
    """
    b = bulk
    if not skirt:
        # Athletic sturdy armored boots, greaves & knee-guards (slightly longer legs!)
        for sx in (-1, 1):
            lx = sx * 0.115 * b
            add_sphere(f"boot_{sx}", r=0.068 * b, loc=(lx, -0.025, 0.050), scale=(0.98, 1.38, 0.72), mat=m_armor)
            add_box(f"toe_cap_{sx}", (0.088 * b, 0.075, 0.048), (lx, -0.090, 0.038), bevel=0.010, mat=m_trim)
            add_loft(f"greave_{sx}", [
                ring_ellipse((lx, 0.0, 0.055), 0.060 * b, 0.064 * b, n=12),
                ring_ellipse((lx * 0.96, -0.01, 0.23), 0.070 * b, 0.074 * b, n=12),
            ], mat=m_armor)
            add_box(f"knee_{sx}", (0.078 * b, 0.055, 0.082), (lx * 0.96, -0.072 * b, 0.235), rot=(0.15, 0, 0), bevel=0.014, mat=m_trim)
            add_loft(f"thigh_{sx}", [
                ring_ellipse((lx * 0.96, 0.0, 0.22), 0.064 * b, 0.068 * b, n=12),
                ring_ellipse((lx * 0.85, 0.0, 0.39), 0.074 * b, 0.074 * b, n=12),
            ], mat=m_dark)
    else:
        # Sleek flared battle-mage robe skirt (trimmer silhouette!)
        add_loft("robe_skirt", [
            ring_ellipse((0, 0.01, 0.00), 0.245 * b, 0.205 * b, n=18, wave_amp=0.06, wave_freq=6),
            ring_ellipse((0, 0.00, 0.18), 0.205 * b, 0.172 * b, n=18, wave_amp=0.04, wave_freq=6),
            ring_ellipse((0, 0.00, 0.37), 0.158 * b, 0.135 * b, n=18),
        ], mat=m_armor)
        add_loft("robe_hem", [
            ring_ellipse((0, 0.01, 0.00), 0.252 * b, 0.212 * b, n=18, wave_amp=0.06, wave_freq=6),
            ring_ellipse((0, 0.01, 0.05), 0.240 * b, 0.200 * b, n=18, wave_amp=0.05, wave_freq=6),
        ], mat=m_trim)
        add_box("stole_f", (0.095 * b, 0.036, 0.34), (0, -0.175 * b, 0.19), rot=(-0.20, 0, 0), bevel=0.010, mat=m_trim)

    # Athletic V-Tapered Cuirass / Torso (Z = 0.34 .. 0.68 — lean waist, strong chest!)
    add_loft("cuirass", [
        ring_ellipse((0, 0.0, 0.35), 0.145 * b, 0.122 * b, n=16),
        ring_ellipse((0, -0.01, 0.48), 0.185 * b, 0.145 * b, n=16),
        ring_ellipse((0, -0.01, 0.61), 0.215 * b, 0.160 * b, n=16),
        ring_ellipse((0, 0.0, 0.68), 0.148 * b, 0.130 * b, n=16),
    ], mat=m_armor)
    # Trim sculpted chest plates + glowing core + collar gorget
    for sx in (-1, 1):
        add_box(f"pec_{sx}", (0.112 * b, 0.068, 0.125), (sx * 0.074 * b, -0.130 * b, 0.56),
                rot=(0.08, 0, sx * -0.18), bevel=0.018, segments=2, mat=m_armor)
    add_crystal("chest_gem", (0, -0.170 * b, 0.55), scale=(0.036, 0.020, 0.052), mat=m_glow)
    add_loft("gorget", [
        ring_ellipse((0, 0.0, 0.63), 0.155 * b, 0.142 * b, n=14),
        ring_ellipse((0, 0.0, 0.70), 0.142 * b, 0.132 * b, n=14),
    ], mat=m_dark)

    # Trim Belt, Buckle & Hip Tassets
    add_loft("belt", [
        ring_ellipse((0, 0.0, 0.355), 0.162 * b, 0.136 * b, n=16),
        ring_ellipse((0, 0.0, 0.415), 0.162 * b, 0.136 * b, n=16),
    ], mat=m_dark)
    add_box("buckle", (0.092 * b, 0.044, 0.072), (0, -0.144 * b, 0.385), bevel=0.012, mat=m_trim)
    add_crystal("belt_gem", (0, -0.168 * b, 0.385), scale=(0.025, 0.015, 0.032), mat=m_glow)
    if not skirt:
        add_box("loin_b", (0.092 * b, 0.030, 0.24), (0, -0.138 * b, 0.25), rot=(-0.06, 0, 0), bevel=0.008, mat=m_cloth)
        for sx in (-1, 1):
            add_box(f"tasset_{sx}", (0.096 * b, 0.135, 0.160), (sx * 0.172 * b, -0.01, 0.31),
                    rot=(0.05, sx * -0.22, 0), bevel=0.014, mat=m_armor)

    # Sleek Armored Villain Pauldrons with Spikes/Ridges (trimmer, less puffy!)
    p_r = 0.096 * b if pauldron_style == "mantle" else 0.112 * b
    p_x = (0.215 if pauldron_style == "mantle" else 0.228) * b
    for sx in (-1, 1):
        add_sphere(f"pauld_{sx}", r=p_r, loc=(sx * p_x, 0.0, 0.625),
                   scale=(1.12, 1.00, 0.80), mat=m_armor)
        add_box(f"pauld_rim_{sx}", (p_r * 1.15, p_r * 1.22, 0.028), (sx * (p_x + 0.016 * b), 0.0, 0.575),
                rot=(0, sx * -0.28, 0), bevel=0.007, mat=m_trim)
        if pauldron_style in ("spiked", "brute"):
            add_crystal(f"pspk_{sx}", (sx * (p_x + 0.045 * b), 0.0, 0.725),
                        scale=(0.028, 0.028, 0.085), rot=(0, sx * 0.36, 0), mat=m_trim)
            add_crystal(f"pspk2_{sx}", (sx * (p_x + 0.105 * b), 0.0, 0.645),
                        scale=(0.024, 0.024, 0.068), rot=(0, sx * 0.85, 0), mat=m_trim)

    # Sweeping Cape (+Y)
    if with_cape:
        add_loft("cape", [
            ring_ellipse((0, 0.13 * b, 0.64), 0.18 * b, 0.036, n=12),
            ring_ellipse((0, 0.20 * b, 0.40), 0.25 * b, 0.038, n=12),
            ring_ellipse((0, 0.26 * b, 0.10), 0.31 * b, 0.036, n=12),
        ], mat=m_cloth)

    # Athletic Smooth Arms & Armored Gauntlets
    r_hand = Vector((-0.285 * b, -0.145, 0.475))
    l_hand = Vector(( 0.285 * b, -0.145, 0.475))
    add_tube("arm_R", [(-0.195 * b, 0, 0.60), (-0.255 * b, -0.06, 0.525), r_hand], [0.064 * b, 0.058 * b, 0.054 * b], mat=m_armor, n=12)
    add_tube("arm_L", [( 0.195 * b, 0, 0.60), ( 0.255 * b, -0.06, 0.525), l_hand], [0.064 * b, 0.058 * b, 0.054 * b], mat=m_armor, n=12)
    add_sphere("gaunt_R", r=0.058 * b, loc=r_hand, mat=m_dark)
    add_sphere("gaunt_L", r=0.058 * b, loc=l_hand, mat=m_dark)
    return r_hand, l_hand


def add_stylized_wings(style, m_bone, m_web, m_blade):
    if style == "bat":
        for sx in (-1, 1):
            p0 = Vector((sx * 0.14, 0.16, 0.56))
            p1 = Vector((sx * 0.34, 0.28, 0.76))
            p2 = Vector((sx * 0.56, 0.34, 0.84))
            p3 = Vector((sx * 0.48, 0.36, 0.42))
            p4 = Vector((sx * 0.28, 0.28, 0.38))
            add_tube(f"wb_a_{sx}", [p0, p1, p2], [0.032, 0.024, 0.010], mat=m_bone, n=8)
            add_tube(f"wb_s1_{sx}", [p1, p3], [0.018, 0.008], mat=m_bone, n=6)
            add_tube(f"wb_s2_{sx}", [p1, p4], [0.018, 0.008], mat=m_bone, n=6)
            bm = bmesh.new()
            vs = [bm.verts.new(p0), bm.verts.new(p1), bm.verts.new(p2), bm.verts.new(p3), bm.verts.new(p4)]
            vs_b = [bm.verts.new(v.co + Vector((0, 0.020, 0))) for v in vs]
            for tri in ((0, 1, 4), (1, 3, 4), (1, 2, 3)):
                bm.faces.new((vs[tri[0]], vs[tri[1]], vs[tri[2]]))
                bm.faces.new((vs_b[tri[2]], vs_b[tri[1]], vs_b[tri[0]]))
            link_bm(f"wb_w_{sx}", bm, m_web, smooth=False)
    elif style == "blade":
        for sx in (-1, 1):
            for k, (dz, span) in enumerate([(0.32, 0.52), (0.14, 0.48), (-0.04, 0.40), (-0.20, 0.30)]):
                base = Vector((sx * 0.16, 0.18, 0.58 - k * 0.045))
                tip = base + Vector((sx * span, 0.18 + k * 0.02, dz))
                add_crystal(f"bw_{sx}_{k}", (base + tip) * 0.5, scale=(0.035, 0.016, (tip - base).length * 0.52),
                            rot=(0.25, sx * (-1.1 + k * 0.26), 0), mat=m_blade if k % 2 == 0 else m_bone)


def add_stylized_weapon(weapon, r_hand, l_hand, m_hilt, m_metal, m_glow, m_body):
    if weapon == "greatsword":
        d = Vector((-0.24, -0.45, 0.86)).normalized()
        add_tube("gs_g", [r_hand - d * 0.12, r_hand + d * 0.08], [0.026, 0.028], mat=m_hilt, n=8)
        add_sphere("gs_pom", r=0.040, loc=r_hand - d * 0.14, mat=m_metal)
        side = d.cross(Vector((0, 1, 0))).normalized()
        add_tube("gs_grd", [r_hand + d * 0.09 - side * 0.16, r_hand + d * 0.09 + side * 0.16], [0.030, 0.030], mat=m_metal, n=8)
        add_crystal("gs_gem", r_hand + d * 0.09, scale=(0.034, 0.034, 0.040), mat=m_glow)
        add_blade_mesh("gs_bl", r_hand, d, 0.68, 0.078, 0.026, m_glow)

    elif weapon == "sword_shield":
        d = Vector((-0.20, -0.50, 0.84)).normalized()
        add_tube("sw_g", [r_hand - d * 0.10, r_hand + d * 0.07], [0.024, 0.026], mat=m_hilt, n=8)
        side = d.cross(Vector((0, 1, 0))).normalized()
        add_tube("sw_grd", [r_hand + d * 0.08 - side * 0.13, r_hand + d * 0.08 + side * 0.13], [0.026, 0.026], mat=m_metal, n=8)
        add_blade_mesh("sw_bl", r_hand, d, 0.56, 0.064, 0.022, m_metal)
        sh_c = l_hand + Vector((0.08, -0.07, 0.03))
        add_box("sh_b", (0.30, 0.08, 0.44), sh_c, rot=(0.05, 0, -0.40), bevel=0.024, segments=2, mat=m_body)
        add_crystal("sh_g", sh_c + Vector((0.03, -0.06, 0.02)), scale=(0.065, 0.028, 0.11), mat=m_glow)

    elif weapon == "dual_blades":
        for tag, hd, sx in (("R", r_hand, -1), ("L", l_hand, 1)):
            d = Vector((sx * 0.30, -0.60, 0.74)).normalized()
            add_tube(f"db_g_{tag}", [hd - d * 0.10, hd + d * 0.06], [0.022, 0.024], mat=m_hilt, n=8)
            add_blade_mesh(f"db_bl_{tag}", hd, d, 0.52, 0.056, 0.020, m_glow)

    elif weapon == "spear":
        d = Vector((-0.14, -0.36, 0.92)).normalized()
        add_tube("sp_sh", [r_hand - d * 0.38, r_hand + d * 0.54], [0.024, 0.026], mat=m_hilt, n=8)
        add_crystal("sp_hd", r_hand + d * 0.64, scale=(0.058, 0.028, 0.16), rot=(0.35, 0, 0), mat=m_glow)

    elif weapon == "scythe":
        d = Vector((-0.12, -0.26, 0.96)).normalized()
        top = r_hand + d * 0.56
        add_tube("sc_sh", [r_hand - d * 0.40, top], [0.026, 0.028], mat=m_hilt, n=8)
        add_sphere("sc_hub", r=0.048, loc=top, mat=m_metal)
        add_blade_mesh("sc_bl", top - Vector((0.08, 0, 0)), (0.92, -0.18, -0.34), 0.44, 0.082, 0.020, m_glow)

    elif weapon == "axe_shield":
        d = Vector((-0.16, -0.40, 0.90)).normalized()
        top = r_hand + d * 0.42
        add_tube("ax_sh", [r_hand - d * 0.24, top], [0.028, 0.032], mat=m_hilt, n=8)
        add_box("ax_hd", (0.055, 0.24, 0.20), top + Vector((0, -0.06, -0.02)), rot=(0.35, 0, 0), bevel=0.014, mat=m_metal)
        sh_c = l_hand + Vector((0.08, -0.06, 0.02))
        add_box("osh", (0.28, 0.085, 0.38), sh_c, rot=(0.05, 0, -0.38), bevel=0.022, mat=m_body)
        add_sphere("osh_b", r=0.055, loc=sh_c + Vector((0.03, -0.055, 0)), mat=m_metal)

    elif weapon == "dual_axe":
        for tag, hd, sx in (("R", r_hand, -1), ("L", l_hand, 1)):
            d = Vector((sx * 0.26, -0.48, 0.84)).normalized()
            top = hd + d * 0.36
            add_tube(f"da_sh_{tag}", [hd - d * 0.18, top], [0.026, 0.028], mat=m_hilt, n=8)
            add_box(f"da_hd_{tag}", (0.05, 0.20, 0.17), top + Vector((0, -0.05, -0.02)), rot=(0.38, 0, 0), bevel=0.012, mat=m_metal)

    elif weapon == "hammer":
        d = Vector((-0.14, -0.36, 0.92)).normalized()
        top = r_hand + d * 0.46
        add_tube("hm_sh", [r_hand - d * 0.26, top], [0.028, 0.032], mat=m_hilt, n=8)
        add_box("hm_hd", (0.20, 0.30, 0.20), top, rot=(0.36, 0, 0), bevel=0.026, mat=m_metal)
        add_crystal("hm_gl", top + Vector((0, -0.15, -0.05)), scale=(0.065, 0.03, 0.065), mat=m_glow)

    elif weapon == "dagger":
        d = Vector((-0.26, -0.74, 0.62)).normalized()
        add_tube("dg_g", [r_hand - d * 0.08, r_hand + d * 0.05], [0.022, 0.024], mat=m_hilt, n=8)
        add_blade_mesh("dg_bl", r_hand, d, 0.38, 0.052, 0.018, m_metal)

    elif weapon == "gun":
        add_box("gun_st", (0.10, 0.34, 0.12), r_hand + Vector((0.04, -0.14, 0.03)), bevel=0.018, mat=m_hilt)
        add_tube("gun_bar", [r_hand + Vector((0.04, -0.28, 0.06)), r_hand + Vector((0.04, -0.52, 0.06))], [0.050, 0.072], mat=m_metal, n=12)
        add_sphere("gun_fl", r=0.048, loc=r_hand + Vector((0.04, -0.54, 0.06)), mat=m_glow)

    elif weapon == "bow":
        add_tube("hbow", [l_hand + Vector((0, 0.14, -0.36)), l_hand + Vector((0, -0.04, 0)), l_hand + Vector((0, 0.14, 0.36))], [0.020, 0.032, 0.020], mat=m_metal, n=10)
        add_tube("harr", [l_hand + Vector((0, 0.14, 0)), l_hand + Vector((0, -0.32, 0))], [0.012, 0.012], mat=m_glow, n=6)

    elif weapon == "staff":
        d = Vector((-0.12, -0.20, 0.97)).normalized()
        bot = r_hand - d * 0.44
        top = r_hand + d * 0.56
        add_tube("st_sh", [bot, r_hand, top], [0.026, 0.028, 0.032], mat=m_hilt, n=10)
        for sx in (-1, 1):
            add_tube(f"st_p_{sx}", [top, top + Vector((sx * 0.10, 0, 0.08)), top + Vector((sx * 0.06, 0, 0.18))], [0.024, 0.018, 0.008], mat=m_metal, n=8)
        add_crystal("st_gem", top + Vector((0, 0, 0.10)), scale=(0.065, 0.065, 0.105), mat=m_glow)
        add_crystal("l_orb", l_hand + Vector((0.02, -0.04, 0.11)), scale=(0.065, 0.065, 0.085), mat=m_glow)


def finalize_evil_mob(key, target_body_h=1.12, ref_body_h=0.98):
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    mob = bpy.context.view_layer.objects.active
    mob.name = key

    s = target_body_h / ref_body_h
    mob.scale = (s, s, s)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bb = [mob.matrix_world @ Vector(c) for c in mob.bound_box]
    cx = (min(v.x for v in bb) + max(v.x for v in bb)) * 0.5
    cy = (min(v.y for v in bb) + max(v.y for v in bb)) * 0.5
    min_z = min(v.z for v in bb)
    mob.location = (-cx, -cy, -min_z)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)

    out_path = os.path.join(MODELS_DIR, f"{key}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
    )
    print(f"[EVIL-MINI] {key}.glb -> {os.path.getsize(out_path):,} B ({len(mob.data.polygons)} tris)")


# =============================================================================
# BUILDERS FOR ALL 32 HUMANOID NORMAL MONSTERS
# =============================================================================
def build_champion(key, c_armor, c_dark, c_trim, c_cloth, c_glow,
                   helm="knight", wings="none", halo=False, weapon="greatsword", bulk=1.02, target_h=1.14):
    clear_scene()
    m_armor = make_mat("armor", c_armor, roughness=0.34, metallic=0.68)
    m_dark  = make_mat("dark",  c_dark,  roughness=0.48, metallic=0.40)
    m_trim  = make_mat("trim",  c_trim,  roughness=0.26, metallic=0.86)
    m_cloth = make_mat("cloth", c_cloth, roughness=0.62, metallic=0.08)
    m_glow  = make_mat("glow",  c_glow,  roughness=0.10, emission_hex=c_glow, emission_strength=2.6)

    r_hand, l_hand = add_stylized_body(m_armor, m_dark, m_trim, m_cloth, m_glow, bulk=bulk)
    add_evil_helm(0.80, 0.156 * bulk, m_armor, m_dark, m_trim, m_glow, style=helm)
    if halo:
        add_ring("halo", (0, 0.15, 0.86), 0.24 * bulk, 0.016, segs=18, mat=m_glow)
    if wings != "none":
        add_stylized_wings(wings, m_trim, m_cloth, m_glow)
    add_stylized_weapon(weapon, r_hand, l_hand, m_dark, m_trim, m_glow, m_armor)
    finalize_evil_mob(key, target_body_h=target_h)


def build_raider(key, c_armor, c_dark, c_trim, c_cloth, c_skin, c_glow,
                 kind="orc", weapon="axe_shield", bulk=1.08, target_h=1.10):
    clear_scene()
    m_armor = make_mat("armor", c_armor, roughness=0.48, metallic=0.38)
    m_dark  = make_mat("dark",  c_dark,  roughness=0.62, metallic=0.22)
    m_trim  = make_mat("trim",  c_trim,  roughness=0.30, metallic=0.82)
    m_cloth = make_mat("cloth", c_cloth, roughness=0.68, metallic=0.05)
    m_skin  = make_mat("skin",  c_skin,  roughness=0.58, metallic=0.02)
    m_brow  = make_mat("brow",  0x181414, roughness=0.78)
    m_fang  = make_mat("fang",  0xF5EFE0, roughness=0.35)
    m_glow  = make_mat("glow",  c_glow,  roughness=0.10, emission_hex=c_glow, emission_strength=2.4)

    r_hand, l_hand = add_stylized_body(m_armor, m_dark, m_trim, m_cloth, m_glow, bulk=bulk,
                                       with_cape=(kind in ("orc", "berserker", "hunter")), pauldron_style="brute")
    head_r = 0.156 * bulk
    if kind == "orc":
        add_evil_face(0.80, head_r, m_skin, m_brow, m_glow, m_dark, m_fang, face_type="orc", jaw_scale=1.14)
        # War-helm cap + curved iron horns
        add_loft("ocap", [
            ring_ellipse((0, 0, 0.86), head_r * 1.06, head_r * 1.06, n=14),
            ring_ellipse((0, 0, 0.96), head_r * 0.72, head_r * 0.74, n=14),
        ], mat=m_armor)
        for sx in (-1, 1):
            add_evil_horn(f"oh_{sx}", [(sx * head_r * 0.85, 0, 0.88), (sx * head_r * 1.50, -0.02, 0.98), (sx * head_r * 1.32, -0.06, 1.10)], [0.030, 0.020, 0.005], m_fang)
    elif kind == "goblin":
        add_evil_face(0.79, head_r, m_skin, m_brow, m_glow, m_dark, m_fang, face_type="goblin", jaw_scale=0.92)
        for sx in (-1, 1):
            add_tube(f"gear_{sx}", [(sx * head_r * 0.85, 0, 0.81), (sx * head_r * 1.75, 0.04, 0.85), (sx * head_r * 2.15, 0.08, 0.89)], [0.042, 0.026, 0.006], mat=m_skin, n=8)
    elif kind == "kobold":
        add_evil_face(0.79, head_r, m_skin, m_brow, m_glow, m_dark, m_fang, face_type="fanged", jaw_scale=0.92)
        add_box("ksnout", (0.10, 0.15, 0.080), (0, -head_r * 1.05, 0.74), bevel=0.016, mat=m_skin)
        add_loft("khelm", [ring_ellipse((0, 0, 0.86), head_r * 1.06, head_r * 1.08, n=14), ring_ellipse((0, 0, 0.96), head_r * 0.74, head_r * 0.78, n=14)], mat=m_armor)
    elif kind == "berserker":
        add_evil_face(0.80, head_r, m_skin, m_brow, m_glow, m_dark, m_fang, face_type="fanged", jaw_scale=1.12)
        add_loft("bhelm", [ring_ellipse((0, 0, 0.86), head_r * 1.08, head_r * 1.08, n=14), ring_ellipse((0, 0, 0.97), head_r * 0.72, head_r * 0.74, n=14)], mat=m_trim)
        for sx in (-1, 1):
            add_evil_horn(f"bh_{sx}", [(sx * head_r * 0.85, 0, 0.88), (sx * head_r * 1.55, -0.02, 0.98), (sx * head_r * 1.40, -0.06, 1.14)], [0.032, 0.022, 0.006], m_fang)
    elif kind == "hunter":
        add_evil_face(0.80, head_r, m_skin, m_brow, m_glow, m_dark, m_fang, face_type="grim", jaw_scale=0.98)
        add_loft("h_hood", [
            ring_ellipse((0, 0.04, 0.70), head_r * 1.24, head_r * 1.20, n=14),
            ring_ellipse((0, 0.04, 0.86), head_r * 1.20, head_r * 1.18, n=14),
            ring_ellipse((0, 0.12, 0.98), head_r * 0.62, head_r * 0.68, n=14),
        ], mat=m_armor)
    elif kind == "smith":
        add_evil_helm(0.80, head_r * 1.04, m_armor, m_dark, m_trim, m_glow, style="knight")
        add_box("s_grill", (0.13, 0.055, 0.050), (0, -head_r * 1.02, 0.75), bevel=0.010, mat=m_glow)

    add_stylized_weapon(weapon, r_hand, l_hand, m_dark, m_trim, m_glow, m_armor)
    finalize_evil_mob(key, target_body_h=target_h)


def build_caster(key, c_robe, c_dark, c_trim, c_cloth, c_glow,
                 helm="hood", back="halo", wings=False, bulk=1.02, target_h=1.12):
    clear_scene()
    m_robe  = make_mat("robe",  c_robe,  roughness=0.52, metallic=0.14)
    m_dark  = make_mat("dark",  c_dark,  roughness=0.68, metallic=0.12)
    m_trim  = make_mat("trim",  c_trim,  roughness=0.28, metallic=0.82)
    m_cloth = make_mat("cloth", c_cloth, roughness=0.60, metallic=0.08)
    m_glow  = make_mat("glow",  c_glow,  roughness=0.10, emission_hex=c_glow, emission_strength=2.6)

    r_hand, l_hand = add_stylized_body(m_robe, m_dark, m_trim, m_cloth, m_glow, bulk=bulk, skirt=True, pauldron_style="mantle")
    add_evil_helm(0.80, 0.156 * bulk, m_robe, m_dark, m_trim, m_glow, style=helm)
    if back == "halo":
        add_ring("chalo", (0, 0.17, 0.86), 0.24 * bulk, 0.015, segs=18, mat=m_glow)
    elif back == "clock":
        add_ring("cclk", (0, 0.17, 0.86), 0.26 * bulk, 0.017, segs=18, mat=m_trim)
        add_box("ch1", (0.028, 0.02, 0.20), (0, 0.17, 0.92), rot=(0, 0.45, 0), bevel=0.004, mat=m_glow)
    elif back == "tablets":
        for sx in (-1, 1):
            add_box(f"ctab_{sx}", (0.095, 0.034, 0.22), (sx * 0.30, 0.14, 0.84), bevel=0.008, mat=m_dark)
            add_crystal(f"ctabg_{sx}", (sx * 0.30, 0.11, 0.84), scale=(0.030, 0.015, 0.064), mat=m_glow)
    if wings:
        add_stylized_wings("bat", m_trim, m_cloth, m_glow)
    add_stylized_weapon("staff", r_hand, l_hand, m_dark, m_trim, m_glow, m_robe)
    finalize_evil_mob(key, target_body_h=target_h)


def build_wraith(key, c_main, c_dark, c_trim, c_cloth, c_glow, helm="hood", glitch=False, target_h=1.14):
    clear_scene()
    m_main  = make_mat("main",  c_main,  roughness=0.45, metallic=0.35)
    m_dark  = make_mat("dark",  c_dark,  roughness=0.65, metallic=0.20)
    m_trim  = make_mat("trim",  c_trim,  roughness=0.28, metallic=0.78)
    m_cloth = make_mat("cloth", c_cloth, roughness=0.58, metallic=0.10)
    m_glow  = make_mat("glow",  c_glow,  roughness=0.10, emission_hex=c_glow, emission_strength=2.8)

    r_hand, l_hand = add_stylized_body(m_main, m_dark, m_trim, m_cloth, m_glow, bulk=1.04, skirt=True, pauldron_style="spiked")
    for hd, sx in ((r_hand, -1), (l_hand, 1)):
        for fi, foff in enumerate((-0.025, 0.0, 0.025)):
            add_crystal(f"clw_{sx}_{fi}", hd + Vector((0, foff - 0.03, -0.07)), scale=(0.014, 0.014, 0.065), rot=(0.25, 0, 0), mat=m_glow)
    add_evil_helm(0.80, 0.158, m_main, m_dark, m_trim, m_glow, style=helm)
    if glitch:
        add_ring("ghalo", (0, 0.17, 0.86), 0.24, 0.016, segs=12, mat=m_glow)
        for i, (px, py, pz) in enumerate([(-0.36, 0.10, 0.78), (0.36, 0.10, 0.72), (-0.30, 0.16, 0.44), (0.32, 0.16, 0.48)]):
            add_box(f"gp_{i}", (0.08, 0.08, 0.08), (px, py, pz), rot=(0.4 * i, 0.5, 0.2), bevel=0.008, mat=m_glow if i % 2 == 0 else m_trim)
    finalize_evil_mob(key, target_body_h=target_h)


def render_preview():
    clear_scene()
    samples = [
        ("warrior",           -3.0),
        ("orc",               -1.8),
        ("goblin",            -0.6),
        ("fallen_knight",      0.6),
        ("dark_mage",          1.8),
        ("berserker_warrior",  3.0),
    ]
    for key, x_pos in samples:
        bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, f"{key}.glb"))
        for o in bpy.context.selected_objects:
            if o.parent is None:
                o.location.x += x_pos
    bpy.context.view_layer.update()

    sun_d = bpy.data.lights.new("sun", "SUN")
    sun_d.energy = 3.0
    sun = bpy.data.objects.new("sun", sun_d)
    sun.rotation_euler = Euler((0.72, 0.2, 0.55), "XYZ")
    bpy.context.scene.collection.objects.link(sun)

    fill_d = bpy.data.lights.new("fill", "AREA")
    fill_d.energy = 260
    fill_d.size = 6.0
    fill = bpy.data.objects.new("fill", fill_d)
    fill.location = (-3.5, -5.0, 3.2)
    fill.rotation_euler = Euler((1.1, 0.0, -0.55), "XYZ")
    bpy.context.scene.collection.objects.link(fill)

    cam_d = bpy.data.cameras.new("cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("cam", cam_d)
    cam.location = (0.0, -7.2, 1.45)
    direction = Vector((0.0, 0.0, 0.62)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.03, 0.035, 0.055, 1.0)
    bg.inputs[1].default_value = 0.85

    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 1440
    sc.render.resolution_y = 560
    sc.render.filepath = PREVIEW_PNG
    os.makedirs(os.path.dirname(PREVIEW_PNG), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW] {PREVIEW_PNG}")


if __name__ == "__main__":
    # 13 Champions & Glitch Champions
    build_champion("fallen_knight",     0x3E2723, 0x1A0F0D, 0xA1887F, 0x5D1E18, 0xFF7043, helm="knight",        weapon="sword_shield")
    build_champion("dark_valkyrie",     0x2A143B, 0x13081C, 0xCE93D8, 0x581C87, 0xE040FB, helm="horned_knight", wings="bat",   weapon="spear")
    build_champion("astral_stalker",    0x1A103D, 0x0B061E, 0x7C4DFF, 0x2E1065, 0x00E5FF, helm="knight",        weapon="dual_blades")
    build_champion("black_sun_templar", 0x1C1917, 0x0C0A09, 0xF59E0B, 0x78350F, 0xFACC15, helm="crown_knight",  halo=True,     weapon="greatsword")
    build_champion("eclipse_herald",    0x241620, 0x10080E, 0xFF9800, 0x9A3412, 0xFF6D00, helm="horned_knight", halo=True,     weapon="spear")
    build_champion("doom_inquisitor",   0x281414, 0x120606, 0xD97706, 0x7F1D1D, 0xFF3D00, helm="crown_knight",  halo=True,     weapon="greatsword")
    build_champion("fallen_seraph",     0x221234, 0x10071A, 0xE2E8F0, 0x581C87, 0xE040FB, helm="crown_knight",  wings="blade", halo=True, weapon="greatsword")
    build_champion("twilight_reaper",   0x20121C, 0x0E060C, 0x94A3B8, 0x7F1D1D, 0xFF1744, helm="horned_hood",   wings="bat",   weapon="scythe")
    build_champion("celestial_slayer",  0xCBD5E1, 0x475569, 0xF59E0B, 0xB45309, 0xFEF08A, helm="crown_knight",  wings="blade", halo=True, weapon="dual_blades")
    build_champion("chaos_praetorian",  0x2B1116, 0x140609, 0xF59E0B, 0x991B1B, 0xFF1744, helm="horned_knight", weapon="sword_shield", bulk=1.08)
    build_champion("cataclysm_avatar",  0x200C10, 0x0E0406, 0xFF6D00, 0xB71C1C, 0xFF1744, helm="horned_knight", wings="blade", halo=True, weapon="greatsword", bulk=1.08, target_h=1.18)
    build_champion("glitch_binary_assassin", 0x141828, 0x080A14, 0x22D3EE, 0x701A75, 0xD946EF, helm="knight",       halo=True, weapon="dual_blades")
    build_champion("glitch_error_weaver",    0x1E1B4B, 0x0C0A24, 0x8B5CF6, 0x4C1D95, 0x38BDF8, helm="crown_knight", halo=True, weapon="spear")

    # 6 Raiders & Warriors (MENACING EVIL FACES!)
    build_raider("goblin",            0x5D4037, 0x2C1B17, 0x9E9E9E, 0x3E2723, 0x43A047, 0xFFEA00, kind="goblin",    weapon="dagger",     bulk=0.96, target_h=0.92)
    build_raider("orc",               0x4E342E, 0x221512, 0x78909C, 0x3E2723, 0x2E7D32, 0xFF1744, kind="orc",       weapon="axe_shield", bulk=1.14, target_h=1.14)
    build_raider("kobold_gunner",     0x455A64, 0x1E282E, 0xF59E0B, 0x37474F, 0xBF360C, 0xFFAB00, kind="kobold",    weapon="gun",        bulk=0.98, target_h=0.96)
    build_raider("berserker_warrior", 0x7F1D1D, 0x300909, 0x94A3B8, 0x450A0A, 0xC68B6B, 0xFF1744, kind="berserker", weapon="dual_axe",   bulk=1.12, target_h=1.14)
    build_raider("steppe_hunter",     0x2E5D34, 0x152E18, 0xA1887F, 0x3E2723, 0xBA8B68, 0x69F0AE, kind="hunter",    weapon="bow",        bulk=1.00, target_h=1.08)
    build_raider("cursed_blacksmith", 0x263238, 0x12181C, 0xA1887F, 0x3E2723, 0x5D4037, 0xFF6D00, kind="smith",     weapon="hammer",     bulk=1.14, target_h=1.14)

    # 10 Cultists, Witches & Dark Casters
    build_caster("dark_mage",      0x311B92, 0x12092E, 0x9575CD, 0x4527A0, 0xE040FB, helm="hood",        back="halo")
    build_caster("thorn_witch",    0x1B5E20, 0x0A240C, 0x66BB6A, 0x2E1C16, 0x76FF03, helm="witch",       back="none")
    build_caster("pyromancer",     0x991B1B, 0x2E0808, 0xFF9800, 0x450A0A, 0xFF5722, helm="horned_hood", back="halo")
    build_caster("storm_shaman",   0x01579B, 0x062038, 0x38BDF8, 0x1E293B, 0xFFEA00, helm="horned_hood", back="halo")
    build_caster("glyph_weaver",   0x1A237E, 0x0A0E38, 0xF59E0B, 0x283593, 0x40C4FF, helm="crown_hood",  back="tablets")
    build_caster("void_cultist",   0x4A148C, 0x140528, 0xAB47BC, 0x311B92, 0xE040FB, helm="hood",        back="halo")
    build_caster("cronos_cultist", 0x78350F, 0x2E1405, 0xF59E0B, 0x451A03, 0xFDE047, helm="hood",        back="clock")
    build_caster("time_weaver",    0x581C87, 0x1E0830, 0xF59E0B, 0x3B0764, 0x38BDF8, helm="crown_hood",  back="clock")
    build_caster("fate_scribe",    0x4A148C, 0x18072E, 0xF59E0B, 0x1E293B, 0xC084FC, helm="crown_hood",  back="tablets")
    build_caster("abyssal_siren",  0x006064, 0x052428, 0x26C6DA, 0x0D1B2A, 0x00E5FF, helm="crown_hood",  back="none", wings=True)

    # 3 Spectral / Glitch Humanoids
    build_wraith("ash_specter",         0x455A64, 0x1E282E, 0xB0BEC5, 0x37474F, 0xFF7043, helm="hood")
    build_wraith("living_nightmare",    0x1A0A24, 0x0A0410, 0xF48FB1, 0x880E4F, 0xFF1744, helm="horned_hood")
    build_wraith("glitch_pixel_wraith", 0x0E7490, 0x062438, 0x22D3EE, 0x701A75, 0x06B6D4, helm="hood", glitch=True)

    render_preview()
