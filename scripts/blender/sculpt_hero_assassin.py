"""
Custom High-Craft Chibi Miniature Sculpt: Assassino (assassin.glb) — Built 100% from scratch in Blender 5.3.
- Sleek obsidian-black & crimson chibi shadow infiltrator
- Mysterious masked chibi face: sculpted crimson lower-face ninja mask, sharp dark eyes with
  glowing crimson glints & furrowed brows under an open-front deep obsidian assassin cowl
- Dramatic billowing crimson scarf wrapped around neck & streaming back (+Y)
- Sleek dark stealth tunic with crossed leather chest straps, crimson sash belt & stealth boots
- Both hands firmly gripping Twin Curved Shadow Daggers with gleaming steel & glowing crimson-poison edges
"""
import math
import os
import sys
import bmesh
from mathutils import Vector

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
    add_ribbon,
    add_chibi_hood,
    finalize_and_preview,
)


def add_chibi_dagger(name, hand, blade_dir, length=0.38, mat_hilt=None, mat_blade=None, mat_edge=None):
    d = Vector(blade_dir).normalized()
    ref = Vector((0, 0, 1)) if abs(d.z) < 0.85 else Vector((1, 0, 0))
    side = d.cross(ref).normalized()
    fwd = side.cross(d).normalized()
    h = Vector(hand)
    add_tube(name + "_grip", [h - d * 0.08, h + d * 0.06], [0.022, 0.022], mat=mat_hilt, n=8)
    add_tube(name + "_guard", [h + d * 0.07 - side * 0.075, h + d * 0.07 + side * 0.075], [0.020, 0.020], mat=mat_hilt, n=8)
    bm = bmesh.new()
    segs = [0.00, 0.35, 0.78, 1.00]
    ws = [0.044, 0.048, 0.032, 0.004]
    ths = [0.015, 0.016, 0.012, 0.003]
    rings = []
    for t, w, th in zip(segs, ws, ths):
        p = h + d * (0.07 + t * length) + side * (0.045 * (t ** 1.8))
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
    # Glowing crimson-poison tip accent
    add_crystal(name + "_glow", h + d * (0.07 + length * 0.82) + side * 0.032, scale=(0.018, 0.012, 0.048), mat=mat_edge)


def build_assassin():
    clear_scene()

    m_skin     = make_mat("skin",       0xECC09C, roughness=0.60, metallic=0.0)
    m_eye      = make_mat("eye_dark",   0x120E12, roughness=0.12, metallic=0.05)
    m_red_eye  = make_mat("eye_red",    0xF87171, roughness=0.10, emission_hex=0xEF4444, emission_strength=2.2)
    m_catch    = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_obsidian = make_mat("obs_cloth",  0x181922, roughness=0.58, metallic=0.18)
    m_charcoal = make_mat("char_gear",  0x2B2E3B, roughness=0.48, metallic=0.35)
    m_crimson  = make_mat("crimson",    0xC81E2B, roughness=0.50, metallic=0.12)
    m_steel    = make_mat("dag_steel",  0xCBD5E1, roughness=0.22, metallic=0.90)
    m_glow     = make_mat("poison_red", 0xFB7185, roughness=0.12, emission_hex=0xEF4444, emission_strength=3.0)

    # 1. STEALTH BOOTS & LEGS (Dynamic subtle lunging stance)
    for sx, ly in ((-1, -0.02), (1, 0.02)):
        lx = sx * 0.108
        add_sphere(f"boot_{sx}", r=0.066, loc=(lx, ly - 0.025, 0.050), scale=(0.92, 1.28, 0.74), mat=m_obsidian)
        add_loft(f"shin_{sx}", [
            ring_ellipse((lx, ly, 0.06), 0.058, 0.062, n=12),
            ring_ellipse((lx, ly, 0.16), 0.062, 0.066, n=12),
        ], mat=m_charcoal)
        add_loft(f"thigh_{sx}", [
            ring_ellipse((lx, ly * 0.5, 0.15), 0.058, 0.060, n=12),
            ring_ellipse((lx, 0.0, 0.25), 0.064, 0.066, n=12),
        ], mat=m_obsidian)

    # 2. SLEEK OBSIDIAN STEALTH TUNIC, CROSSED STRAPS & CRIMSON SASH
    add_loft("tunic", [
        ring_ellipse((0, 0.0, 0.17), 0.205, 0.185, n=16),
        ring_ellipse((0, 0.0, 0.31), 0.195, 0.178, n=16),
        ring_ellipse((0, 0.0, 0.45), 0.205, 0.185, n=16),
        ring_ellipse((0, 0.0, 0.51), 0.160, 0.148, n=16),
    ], mat=m_obsidian)
    # Crossed leather chest straps
    add_tube("xstrap_1", [(-0.15, -0.11, 0.47), (0.0, -0.190, 0.38), (0.15, -0.11, 0.29)], [0.022, 0.024, 0.022], mat=m_charcoal, n=8)
    add_tube("xstrap_2", [( 0.15, -0.11, 0.47), (0.0, -0.190, 0.38), (-0.15, -0.11, 0.29)], [0.022, 0.024, 0.022], mat=m_charcoal, n=8)
    # Crimson sash belt & glowing ruby clasp
    add_loft("sash", [
        ring_ellipse((0, 0.0, 0.265), 0.206, 0.188, n=16),
        ring_ellipse((0, 0.0, 0.315), 0.206, 0.188, n=16),
    ], mat=m_crimson)
    add_crystal("sash_ruby", (0, -0.196, 0.290), scale=(0.032, 0.018, 0.036), mat=m_glow)
    # Sleek asymmetrical stealth shoulder guards
    for sx in (-1, 1):
        add_sphere(f"sh_guard_{sx}", r=0.095, loc=(sx * 0.210, 0.0, 0.475), scale=(1.08, 1.00, 0.76), mat=m_charcoal)

    # Billowing Crimson Assassin Scarf wrapping neck & streaming behind (+Y)!
    add_ring("scarf_neck", (0, 0.0, 0.515), 0.185, 0.042, segs=16, rot=(0, 0, 0), mat=m_crimson)
    add_ribbon(
        "scarf_tail_1",
        [(0.04, 0.18, 0.50), (0.12, 0.34, 0.46), (0.20, 0.48, 0.34), (0.26, 0.58, 0.20)],
        [0.14, 0.12, 0.09, 0.03],
        0.024,
        mat=m_crimson,
        side_vec=(0, 0, 1),
    )
    add_ribbon(
        "scarf_tail_2",
        [(-0.05, 0.18, 0.48), (-0.12, 0.32, 0.38), (-0.18, 0.44, 0.24)],
        [0.10, 0.08, 0.025],
        0.020,
        mat=m_crimson,
        side_vec=(0, 0, 1),
    )

    # 3. DUAL-WIELDING ARMS & TWIN CURVED SHADOW DAGGERS
    r_hand = Vector((-0.285, -0.155, 0.370))
    l_hand = Vector(( 0.285, -0.175, 0.400))
    add_tube("arm_R", [(-0.185, 0.0, 0.455), (-0.250, -0.070, 0.405), (-0.278, -0.135, 0.375)], [0.062, 0.056, 0.052], mat=m_obsidian, n=12)
    add_sphere("glove_R", r=0.054, loc=r_hand, mat=m_crimson)
    add_tube("arm_L", [( 0.185, 0.0, 0.455), ( 0.250, -0.085, 0.425), ( 0.278, -0.155, 0.404)], [0.062, 0.056, 0.052], mat=m_obsidian, n=12)
    add_sphere("glove_L", r=0.054, loc=l_hand, mat=m_crimson)

    # Right dagger swept outward-downward; Left dagger thrust forward-upward!
    add_chibi_dagger("dagger_R", r_hand, (-0.52, -0.78, -0.34), length=0.38, mat_hilt=m_crimson, mat_blade=m_steel, mat_edge=m_glow)
    add_chibi_dagger("dagger_L", l_hand, ( 0.40, -0.78,  0.48), length=0.40, mat_hilt=m_crimson, mat_blade=m_steel, mat_edge=m_glow)

    # 4. MASKED CHIBI SHADOW FACE, SHARP CRIMSON EYES & DEEP OBSIDIAN COWL
    head_c = Vector((0, 0.0, 0.695))
    add_sphere("head", r=0.218, loc=head_c, scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    # Sculpted Crimson Ninja Lower-Face Mask covering nose & mouth!
    add_loft("face_mask", [
        ring_ellipse((0, -0.01, 0.535), 0.210, 0.205, n=16),
        ring_ellipse((0, -0.02, 0.615), 0.228, 0.220, n=16),
        ring_ellipse((0, -0.02, 0.678), 0.226, 0.218, n=16),
    ], mat=m_crimson)
    # Sharp intense dark eyes with glowing crimson lower iris & furrowed brows
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.198, 0.714), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"iris_{sx}", r=0.017, loc=(sx * 0.078, -0.210, 0.702), scale=(0.9, 0.4, 0.8), mat=m_red_eye)
        add_sphere(f"catch_{sx}", r=0.010, loc=(sx * 0.070, -0.214, 0.724), mat=m_catch)
        add_box(f"brow_{sx}", (0.072, 0.024, 0.020), (sx * 0.078, -0.204, 0.758), rot=(0, sx * -0.24, 0), bevel=0.005, mat=m_obsidian)

    # Deep Obsidian Assassin Hood framing the upper face cleanly
    add_chibi_hood("assassin_hood", head_z=0.695, mat_hood=m_obsidian, mat_trim=m_charcoal)

    finalize_and_preview("assassin", target_h=1.05, rim_color=(1.0, 0.28, 0.35))


if __name__ == "__main__":
    build_assassin()

