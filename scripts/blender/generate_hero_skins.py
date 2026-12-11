"""
Generates all 57 bespoke 3D Chibi Hero Skin GLB models in public/models/skins/{skinId}.glb
using the updated high-craft hero GLB models in public/models/{avatarKey}.glb as the base.

Design principle:
- Multi-color, high-contrast palettes: clothes (main + contrasting secondary), armor metal,
  trim metal, natural leather/boots, dedicated weapon materials, and vibrant emissive accents.
- Never washes the entire character in a single monochrome hue.
- Preserves facial clarity (skin, eyes, catchlights, blush, eyebrows, natural hair/beards).

Run with:
  D:\\RKHJ\\blender\\blender.exe --background --python scripts/blender/generate_hero_skins.py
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
    s2l,
    make_mat,
    link_bm,
    add_sphere,
    add_box,
    add_tube,
    add_crystal,
    add_ribbon,
)

SKINS_DIR = os.path.join(MODELS_DIR, "skins")
os.makedirs(SKINS_DIR, exist_ok=True)


# ============================================================================
# EXTRA BMESH HELPERS FOR HIGH-CRAFT SKIN ACCESSORIES
# ============================================================================

def add_torus(name, major_r, minor_r, loc=(0, 0, 0), rot=(0, 0, 0), major_seg=28, minor_seg=10, arc=2.0 * math.pi, mat=None):
    bm = bmesh.new()
    closed = abs(arc - 2.0 * math.pi) < 1e-4
    steps = major_seg if closed else major_seg + 1
    rings = []
    for i in range(steps):
        u = (arc * i / major_seg)
        cu, su = math.cos(u), math.sin(u)
        ring = []
        for j in range(minor_seg):
            v = 2.0 * math.pi * j / minor_seg
            cv, sv = math.cos(v), math.sin(v)
            r = major_r + minor_r * cv
            p = Vector((r * cu, r * su, minor_r * sv))
            ring.append(bm.verts.new(p))
        rings.append(ring)

    for i in range(major_seg):
        ra = rings[i]
        rb = rings[(i + 1) % len(rings)]
        for j in range(minor_seg):
            jn = (j + 1) % minor_seg
            bm.faces.new((ra[j], ra[jn], rb[jn], rb[j]))

    if not closed:
        c0 = sum((v.co for v in rings[0]), Vector()) / minor_seg
        v0 = bm.verts.new(c0)
        c1 = sum((v.co for v in rings[-1]), Vector()) / minor_seg
        v1 = bm.verts.new(c1)
        for j in range(minor_seg):
            jn = (j + 1) % minor_seg
            bm.faces.new((rings[0][jn], rings[0][j], v0))
            bm.faces.new((rings[-1][j], rings[-1][jn], v1))

    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=True)


def add_cone(name, r_bottom, height, loc=(0, 0, 0), rot=(0, 0, 0), segs=8, r_top=0.0, mat=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r_bottom,
        radius2=r_top,
        depth=height,
    )
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=True)


# ============================================================================
# MULTI-PALETTE RECOLORING ENGINE (CLOTHES + WEAPONS, PRESERVING CONTRAST)
# ============================================================================

PRESERVE_MAT_SUBSTRINGS = (
    "skin",
    "eye_dark",
    "eye_catch",
    "blush",
    "brow",
    "void_face",
    "fletch_wht",
    "card_ivory",
    "bone",
    "ivory_bone",
    "snow_fur",
    "wolf_fur",
    "antler",
)

EYE_GLOW_PREFIX = "eye_"

TRIM_SUBSTRINGS = (
    "gold",
    "brass",
    "bronze",
    "trim",
    "amber_trm",
    "buckle",
    "clasp",
    "omni_gold",
    "bard_gold",
    "fate_gold",
    "sum_gold",
    "clock_gold",
)

HAIR_SUBSTRINGS = (
    "hair",
    "beard",
    "mane",
)

LEATHER_SUBSTRINGS = (
    "leather",
    "boot",
    "shoe",
    "keg_wood",
)

WOOD_WEAPON_SUBSTRINGS = (
    "bow_wood",
    "staff_wood",
    "lute_wood",
    "bark_oak",
    "earth_wd",
)

DARK_UNDER_SUBSTRINGS = (
    "_dk",
    "dark_",
    "char",
    "midnight",
    "slate",
    "navy",
    "suit",
    "obs_tab",
    "obs_cloth",
    "past_obs",
    "tac_dark",
    "obsidian",
)

# Mesh name substrings that belong to weapons / shields / held implements
WEAPON_MESH_KEYWORDS = (
    "sw_",
    "sword",
    "blade",
    "bow",
    "arrow",
    "quiver",
    "staff",
    "wand",
    "lance",
    "spear",
    "axe",
    "scythe",
    "dag",
    "knife",
    "kunai",
    "rap_",
    "rifle",
    "gun",
    "barrel",
    "cannon",
    "shield",
    "tome",
    "book",
    "lute",
    "harp",
    "card",
    "gbl_",
    "totem",
    "flask",
    "potion",
    "bottle",
    "wrench",
    "turret",
)


def hex_to_linear(hex_col):
    r = ((hex_col >> 16) & 0xFF) / 255.0
    g = ((hex_col >> 8) & 0xFF) / 255.0
    b = (hex_col & 0xFF) / 255.0
    return (s2l(r), s2l(g), s2l(b), 1.0)


def lerp_hex(hex_a, hex_b, t):
    ra, ga, ba = (hex_a >> 16) & 0xFF, (hex_a >> 8) & 0xFF, hex_a & 0xFF
    rb, gb, bb = (hex_b >> 16) & 0xFF, (hex_b >> 8) & 0xFF, hex_b & 0xFF
    r = int(ra + (rb - ra) * t)
    g = int(ga + (gb - ga) * t)
    b = int(ba + (bb - ba) * t)
    return (r << 16) | (g << 8) | b


def is_material_emissive(bsdf, mname):
    em_col_in = bsdf.inputs.get("Emission Color")
    em_str_in = bsdf.inputs.get("Emission Strength")
    if em_str_in is not None and em_str_in.default_value > 0.05:
        if em_col_in is None:
            return True
        ec = em_col_in.default_value
        if (ec[0] + ec[1] + ec[2]) > 0.05:
            return True
    return any(
        k in mname
        for k in ("glow", "gem", "neon", "flame", "rage", "fuse", "acid", "reag", "blossom", "laser", "soul", "fut_", "past_vio", "el_", "crimson_tr")
    )


def recolor_hero_materials(cfg):
    """
    Re-palettes clothing, armor, trim, leather, and energy materials using a rich
    multi-color palette so every part of the outfit retains distinct contrast.
    """
    cloth_main = cfg["cloth_main"]
    cloth_sub = cfg["cloth_sub"]
    armor = cfg["armor"]
    armor_dk = cfg.get("armor_dk", lerp_hex(armor, 0x0F172A, 0.48))
    trim = cfg["trim"]
    leather = cfg.get("leather", 0x4E2E1A)
    wood = cfg.get("wood", lerp_hex(leather, 0x3E2312, 0.4))
    glow = cfg["glow"]
    glow2 = cfg.get("glow2", glow)
    hair_tint = cfg.get("hair", None)
    metal_rough = cfg.get("metal_rough", 0.26)
    metal_val = cfg.get("metal_val", 0.84)

    emissive_idx = 0
    cloth_idx = 0

    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf is None:
            continue

        mname = mat.name.lower().split(".")[0]

        # 1. Preserve face, skin, eyes, bone, feathers, fur, antlers
        if any(p in mname for p in PRESERVE_MAT_SUBSTRINGS):
            continue

        base_in = bsdf.inputs["Base Color"]
        met_in = bsdf.inputs["Metallic"]
        rough_in = bsdf.inputs["Roughness"]
        em_col_in = bsdf.inputs.get("Emission Color")
        em_str_in = bsdf.inputs.get("Emission Strength")

        # 2. Glowing irises -> subtle skin accent glow
        if mname.startswith(EYE_GLOW_PREFIX):
            base_in.default_value = hex_to_linear(glow)
            if em_col_in is not None:
                em_col_in.default_value = hex_to_linear(glow)
            if em_str_in is not None:
                em_str_in.default_value = max(em_str_in.default_value, 1.3)
            continue

        # 3. Emissive / energy / gems -> alternating glow & glow2
        if is_material_emissive(bsdf, mname):
            gcol = glow if (emissive_idx % 2 == 0) else glow2
            emissive_idx += 1
            base_in.default_value = hex_to_linear(lerp_hex(gcol, 0xFFFFFF, 0.18))
            if em_col_in is not None:
                em_col_in.default_value = hex_to_linear(gcol)
            if em_str_in is not None:
                em_str_in.default_value = max(em_str_in.default_value, 2.0)
            continue

        # 4. Hair / beard / horse mane (only touch if skin explicitly specifies hair)
        if any(h in mname for h in HAIR_SUBSTRINGS):
            if hair_tint is not None:
                base_in.default_value = hex_to_linear(hair_tint)
            continue

        # 5. Horse body for Cavaleiro
        if "chestnut" in mname:
            if "horse" in cfg:
                base_in.default_value = hex_to_linear(cfg["horse"])
            continue

        # 6. Trim / gold / brass / clasps -> contrasting metallic trim
        if any(t in mname for t in TRIM_SUBSTRINGS):
            base_in.default_value = hex_to_linear(trim)
            met_in.default_value = 0.88
            rough_in.default_value = 0.24
            continue

        # 7. Leather / boots / belts -> natural contrasting leather tone
        if any(l in mname for l in LEATHER_SUBSTRINGS):
            if "dk" in mname or "boot" in mname:
                base_in.default_value = hex_to_linear(lerp_hex(leather, 0x111318, 0.42))
            else:
                base_in.default_value = hex_to_linear(leather)
            met_in.default_value = 0.05
            rough_in.default_value = 0.68
            continue

        # 8. Wooden weapon hafts/bows/staves -> rich wood or weapon-haft tint
        if any(w in mname for w in WOOD_WEAPON_SUBSTRINGS):
            base_in.default_value = hex_to_linear(wood)
            met_in.default_value = 0.08
            rough_in.default_value = 0.56
            continue

        # 9. Metallic armor plates / steel -> distinct armor metal palette (not monochrome cloth!)
        if met_in.default_value >= 0.45 or any(k in mname for k in ("steel", "iron", "plate", "plt", "armor", "silv", "slv", "titanium", "gunmetal", "dag_")):
            if "dk" in mname or "dark" in mname or "obs" in mname or "cyber" in mname:
                base_in.default_value = hex_to_linear(armor_dk)
            else:
                base_in.default_value = hex_to_linear(armor)
            met_in.default_value = metal_val
            rough_in.default_value = metal_rough
            continue

        # 10. Dark under-clothes / trousers / mantles / cloaks -> contrasting secondary color
        if any(d in mname for d in DARK_UNDER_SUBSTRINGS):
            base_in.default_value = hex_to_linear(cloth_sub)
            continue

        # 11. Primary clothing / robes / tunics / heraldry -> alternate cloth_main and cloth_sub
        # so heroes with 2 cloth materials (e.g. ivory_robe + mint_stole, tunic + leaf_deep, cloud_wht + gale_teal)
        # ALWAYS keep two distinct contrasting clothing colors!
        if cloth_idx == 0:
            base_in.default_value = hex_to_linear(cloth_main)
        elif cloth_idx == 1:
            base_in.default_value = hex_to_linear(cloth_sub)
        else:
            base_in.default_value = hex_to_linear(lerp_hex(cloth_main, trim, 0.35))
        cloth_idx += 1


def recolor_weapon_meshes(cfg):
    """
    Assigns dedicated weapon materials to weapon/shield meshes so weapons have their
    own crisp, contrasting finish (blade metal, handle/trim, and glowing edge/core)
    independent from the hero's armor and clothing!
    """
    w_blade_col = cfg.get("weapon", cfg["trim"])
    w_accent_col = cfg.get("weapon_accent", cfg["cloth_main"])
    w_glow_col = cfg.get("glow", 0x38BDF8)

    m_w_blade = make_mat("sk_wpn_blade", w_blade_col, roughness=0.20, metallic=0.90)
    m_w_accent = make_mat("sk_wpn_accent", w_accent_col, roughness=0.38, metallic=0.28)
    m_w_glow = make_mat("sk_wpn_glow", lerp_hex(w_glow_col, 0xFFFFFF, 0.15), roughness=0.12, metallic=0.10, emission_hex=w_glow_col, emission_strength=2.3)

    for obj in bpy.data.objects:
        if obj.type != "MESH" or not obj.data.materials:
            continue
        oname = obj.name.lower()
        if not any(k in oname for k in WEAPON_MESH_KEYWORDS):
            continue

        # Inspect existing material role to decide which weapon material to swap in
        orig_mat = obj.data.materials[0]
        if orig_mat is None:
            continue
        mname = orig_mat.name.lower().split(".")[0]

        # Keep leather grips, feathers, ivory cards, wood shafts (already recolored nicely)
        if any(keep in mname for keep in ("leather", "fletch", "card_ivory", "wood", "bark", "skin")):
            continue

        # Keep glowing weapon parts vivid with weapon glow
        if orig_mat.use_nodes:
            bsdf = orig_mat.node_tree.nodes.get("Principled BSDF")
            if bsdf and is_material_emissive(bsdf, mname):
                obj.data.materials[0] = m_w_glow
                continue

        # Shield faces, book covers, lute bodies get weapon accent; blades/barrels/heads get weapon blade
        if any(k in oname for k in ("shield_face", "holy_shield", "tome_cover", "quiver")):
            obj.data.materials[0] = m_w_accent
        elif any(k in oname for k in ("blade", "barrel", "cannon", "head", "scythe", "lance", "axe", "dag", "rap_", "recurve_bow")):
            obj.data.materials[0] = m_w_blade


# ============================================================================
# SCENE BOUNDS & ANCHOR DETECTION
# ============================================================================

def get_hero_anchors():
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    head_top = None
    head_center = None
    torso_back_y = 0.16
    has_existing_halo = False
    halo_center = None

    head_keywords = (
        "head", "chelm", "helm", "hair", "hood", "hat", "what_", "veil_band",
        "crown", "turban", "bandana", "cap", "beret", "feather_cr",
    )
    weapon_keywords = ("staff", "sword", "blade", "lance", "spear", "scythe", "bow", "cannon", "gun", "rifle", "wand", "tome", "shield")

    for o in meshes:
        oname = o.name.lower().split(".")[0]
        pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
        for w in pts:
            mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
            mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)

        if "halo" in oname:
            has_existing_halo = True
            halo_center = sum(pts, Vector()) / len(pts)

        is_weapon = any(wk in oname for wk in weapon_keywords)
        if not is_weapon and any(hk in oname for hk in head_keywords) and "halo" not in oname and "drape" not in oname:
            hz_max = max(p.z for p in pts)
            hc = sum(pts, Vector()) / len(pts)
            if head_top is None or hz_max > head_top:
                head_top = hz_max
            if oname in ("head", "chelm", "helm_dome", "head_base"):
                head_center = hc

    h = max(0.5, mx.z - mn.z)
    if head_top is None:
        head_top = mn.z + h * 0.92
    if head_center is None:
        head_center = Vector((0.0, 0.0, mn.z + h * 0.70))

    # Measure true back surface depth across torso/veil/cape region (ignoring wide weapons)
    for o in meshes:
        oname = o.name.lower().split(".")[0]
        if any(wk in oname for wk in weapon_keywords):
            continue
        pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
        oz_min = min(p.z for p in pts)
        oz_max = max(p.z for p in pts)
        if oz_max > mn.z + h * 0.28 and oz_min < mn.z + h * 0.78:
            oy_max = max(p.y for p in pts)
            if oy_max < 0.34:
                torso_back_y = max(torso_back_y, oy_max)

    return {
        "min": mn,
        "max": mx,
        "h": h,
        "head_top": min(head_top, mx.z + 0.01),
        "head_z": head_center.z,
        "shoulder_z": mn.z + h * 0.50,
        "waist_z": mn.z + h * 0.33,
        "back_y": min(max(torso_back_y, 0.18), 0.30),
        "shoulder_x": min((mx.x - mn.x) * 0.30, 0.24),
        "has_existing_halo": has_existing_halo,
        "halo_center": halo_center,
    }


# ============================================================================
# BESPOKE 3D SKIN ACCESSORY SCULPTORS (BLENDER BMESH)
# ============================================================================

def add_skin_accessories(features, anchors, m_cloth, m_armor, m_trim, m_glow, m_glow2):
    ht = anchors["head_top"]
    sz = anchors["shoulder_z"]
    wz = anchors["waist_z"]
    by = max(0.16, anchors["back_y"])
    sx_off = max(0.18, anchors["shoulder_x"])

    for feat in features:
        if feat == "spiked_pauldrons":
            for sx in (-1, 1):
                add_cone(
                    f"sk_pauld_spk_{sx}", 0.048, 0.16,
                    loc=(sx * (sx_off + 0.03), 0.0, sz + 0.05),
                    rot=(0.0, sx * 0.58, 0.0), segs=6, mat=m_armor
                )
                add_crystal(
                    f"sk_pauld_gem_{sx}",
                    loc=(sx * (sx_off + 0.01), -0.02, sz + 0.08),
                    scale=(0.024, 0.024, 0.036), mat=m_glow
                )

        elif feat == "crystal_pauldrons":
            for sx in (-1, 1):
                add_crystal(
                    f"sk_cry_pauld_{sx}",
                    loc=(sx * (sx_off + 0.03), 0.0, sz + 0.06),
                    scale=(0.042, 0.042, 0.095), rot=(0.0, sx * 0.45, 0.0), mat=m_glow
                )
                add_crystal(
                    f"sk_cry_pauld2_{sx}",
                    loc=(sx * (sx_off + 0.06), 0.03, sz + 0.02),
                    scale=(0.028, 0.028, 0.065), rot=(0.2, sx * 0.72, 0.0), mat=m_trim
                )

        elif feat == "royal_cape":
            add_ribbon(
                "sk_cape",
                [(0, by - 0.01, sz + 0.025), (0, by + 0.06, sz - 0.12), (0, by + 0.12, sz - 0.30), (0, by + 0.16, 0.09)],
                [0.23, 0.29, 0.34, 0.37], 0.022, mat=m_cloth
            )
            add_box("sk_cape_clasp", (0.15, 0.036, 0.032), (0, by - 0.015, sz + 0.035), bevel=0.008, mat=m_trim)

        elif feat == "laurel_halo":
            halo_z = ht + 0.11
            if anchors.get("has_existing_halo"):
                # Elevate cleanly above existing vertical halo so rings never intersect
                halo_z = max(halo_z, anchors["max"].z + 0.05)
            add_torus("sk_halo", 0.145, 0.015, loc=(0, 0.0, halo_z), mat=m_trim)
            for k in range(6):
                a = k * math.pi / 3.0
                add_crystal(
                    f"sk_halo_pip_{k}",
                    loc=(math.cos(a) * 0.145, math.sin(a) * 0.145, halo_z + 0.012),
                    scale=(0.015, 0.015, 0.024), mat=m_glow
                )

        elif feat == "sun_rays_halo":
            # Radial dawn rays framing an existing vertical back halo without intersecting it
            hc = anchors.get("halo_center") or Vector((0.0, by + 0.02, anchors["head_z"] + 0.12))
            ray_y = max(hc.y + 0.015, by + 0.02)
            for k in range(7):
                a = math.pi * 0.12 + k * (math.pi * 0.76 / 6.0)
                rx = math.cos(a) * 0.295
                rz = math.sin(a) * 0.295
                add_crystal(
                    f"sk_sun_ray_{k}",
                    loc=(rx, ray_y, hc.z + rz),
                    scale=(0.018, 0.012, 0.052),
                    rot=(0.0, math.pi * 0.5 - a, 0.0),
                    mat=m_glow if k % 2 == 0 else m_trim,
                )

        elif feat == "crown":
            add_torus("sk_crown_band", 0.125, 0.016, loc=(0, 0.0, ht + 0.03), mat=m_trim)
            for k in range(5):
                a = k * 2.0 * math.pi / 5.0 - math.pi * 0.5
                add_cone(
                    f"sk_crown_pt_{k}", 0.022, 0.085,
                    loc=(math.cos(a) * 0.12, math.sin(a) * 0.12, ht + 0.075),
                    segs=5, mat=m_trim
                )
            add_crystal("sk_crown_gem", loc=(0, -0.13, ht + 0.055), scale=(0.022, 0.016, 0.030), mat=m_glow)

        elif feat == "ice_crown":
            add_torus("sk_ice_band", 0.125, 0.014, loc=(0, 0.0, ht + 0.02), mat=m_armor)
            for k in range(6):
                a = k * math.pi / 3.0
                h_sp = 0.11 if k % 2 == 0 else 0.075
                add_crystal(
                    f"sk_ice_spk_{k}",
                    loc=(math.cos(a) * 0.12, math.sin(a) * 0.12, ht + 0.05 + h_sp * 0.35),
                    scale=(0.020, 0.020, h_sp * 0.55), mat=m_glow
                )

        elif feat == "spartan_crest":
            pts = [
                (0, -0.14, ht + 0.04),
                (0, -0.04, ht + 0.13),
                (0, 0.08, ht + 0.12),
                (0, 0.18, ht + 0.02),
            ]
            add_tube("sk_crest", pts, [0.022, 0.034, 0.032, 0.018], mat=m_cloth, n=8)
            add_box("sk_crest_base", (0.04, 0.22, 0.04), (0, 0.02, ht + 0.02), bevel=0.008, mat=m_trim)

        elif feat == "kabuto_crescent":
            add_torus(
                "sk_kabuto_maedate", 0.12, 0.016,
                loc=(0, -0.12, ht + 0.07),
                rot=(math.pi * 0.5, 0.0, math.pi * 0.1),
                arc=math.pi * 0.8, mat=m_trim
            )
            add_crystal("sk_kabuto_gem", loc=(0, -0.14, ht + 0.02), scale=(0.024, 0.016, 0.032), mat=m_glow)

        elif feat == "horns":
            for sx in (-1, 1):
                pts = [
                    (sx * 0.11, -0.01, ht - 0.02),
                    (sx * 0.19, 0.02, ht + 0.06),
                    (sx * 0.23, 0.06, ht + 0.14),
                ]
                add_tube(f"sk_horn_{sx}", pts, [0.034, 0.024, 0.008], mat=m_trim, n=8)

        elif feat == "cherry_antlers":
            for sx in (-1, 1):
                pts = [
                    (sx * 0.10, 0.0, ht - 0.01),
                    (sx * 0.18, 0.02, ht + 0.08),
                    (sx * 0.22, 0.03, ht + 0.16),
                ]
                add_tube(f"sk_antler_{sx}", pts, [0.022, 0.015, 0.008], mat=m_armor, n=7)
                for j, loc in enumerate([
                    (sx * 0.18, 0.01, ht + 0.10),
                    (sx * 0.23, 0.03, ht + 0.16),
                    (sx * 0.14, -0.02, ht + 0.06),
                ]):
                    add_sphere(f"sk_blossom_{sx}_{j}", r=0.030, loc=loc, segs=10, rings=8, mat=m_glow)

        elif feat == "wolf_ears":
            for sx in (-1, 1):
                add_cone(
                    f"sk_w_ear_{sx}", 0.044, 0.13,
                    loc=(sx * 0.11, 0.01, ht + 0.04),
                    rot=(0.0, sx * 0.28, 0.0), segs=6, mat=m_cloth
                )
                add_cone(
                    f"sk_w_ear_in_{sx}", 0.022, 0.08,
                    loc=(sx * 0.11, -0.015, ht + 0.035),
                    rot=(0.0, sx * 0.28, 0.0), segs=5, mat=m_trim
                )

        elif feat == "angel_wings":
            wing_y = by + 0.035
            for sx in (-1, 1):
                for tier, (dz, length, w) in enumerate([
                    (0.07, 0.28, 0.068),
                    (0.00, 0.23, 0.054),
                    (-0.07, 0.17, 0.042),
                ]):
                    add_ribbon(
                        f"sk_wing_{sx}_{tier}",
                        [
                            (sx * 0.09, wing_y, sz + dz),
                            (sx * (0.10 + length * 0.55), wing_y + 0.065, sz + dz + 0.05),
                            (sx * (0.10 + length), wing_y + 0.105, sz + dz + 0.02),
                        ],
                        [w * 0.6, w, w * 0.25], 0.016, mat=m_glow if tier == 0 else m_trim
                    )

        elif feat == "dragon_wings":
            for sx in (-1, 1):
                add_tube(
                    f"sk_dwing_spar_{sx}",
                    [
                        (sx * 0.07, by + 0.01, sz + 0.02),
                        (sx * 0.22, by + 0.10, sz + 0.15),
                        (sx * 0.34, by + 0.14, sz + 0.08),
                    ],
                    [0.020, 0.016, 0.008], mat=m_armor, n=7
                )
                add_ribbon(
                    f"sk_dwing_mem_{sx}",
                    [
                        (sx * 0.08, by + 0.02, sz - 0.01),
                        (sx * 0.20, by + 0.10, sz + 0.06),
                        (sx * 0.31, by + 0.14, sz + 0.01),
                    ],
                    [0.09, 0.13, 0.04], 0.012, mat=m_cloth
                )

        elif feat == "back_halo":
            add_torus(
                "sk_back_halo", 0.21, 0.018,
                loc=(0, by + 0.08, sz + 0.08),
                rot=(math.pi * 0.5, 0.0, 0.0), mat=m_glow
            )

        elif feat == "sun_disc":
            add_torus(
                "sk_sun_ring", 0.20, 0.018,
                loc=(0, by + 0.08, sz + 0.12),
                rot=(math.pi * 0.5, 0.0, 0.0), mat=m_glow
            )
            for k in range(8):
                a = k * math.pi / 4.0
                add_cone(
                    f"sk_sun_ray_{k}", 0.020, 0.08,
                    loc=(math.cos(a) * 0.24, by + 0.08, sz + 0.12 + math.sin(a) * 0.24),
                    rot=(0.0, math.pi * 0.5 - a, 0.0), segs=4, mat=m_trim
                )

        elif feat == "raijin_drums":
            add_torus(
                "sk_raijin_arc", 0.24, 0.012,
                loc=(0, by + 0.08, sz + 0.10),
                rot=(math.pi * 0.5, 0.0, 0.0), mat=m_trim
            )
            for k in range(5):
                a = math.pi * 0.15 + k * (math.pi * 0.70 / 4.0)
                dx = math.cos(a) * 0.24
                dz = math.sin(a) * 0.24
                add_cone(
                    f"sk_drum_{k}", 0.042, 0.032,
                    loc=(dx, by + 0.08, sz + 0.06 + dz),
                    rot=(math.pi * 0.5, 0.0, 0.0), segs=10, r_top=0.042, mat=m_trim
                )
                add_sphere(
                    f"sk_drum_core_{k}", r=0.020,
                    loc=(dx, by + 0.06, sz + 0.06 + dz), segs=8, rings=6, mat=m_glow
                )

        elif feat == "orbit_shards":
            # Graceful rear-flanking crystal arc (never obscures face or clips front weapons)
            shard_positions = [
                (-0.37, by + 0.04, sz + 0.12),
                ( 0.37, by + 0.04, sz + 0.14),
                ( 0.00, by + 0.15, sz + 0.28),
            ]
            for k, (px, py, pz) in enumerate(shard_positions):
                add_crystal(
                    f"sk_shard_{k}",
                    loc=(px, py, pz),
                    scale=(0.026, 0.026, 0.054),
                    rot=(0.15, (k - 1) * 0.22, k * 0.8),
                    mat=m_glow if k % 2 == 0 else m_glow2
                )

        elif feat == "orbit_orbs":
            # Rear-flanking orb trio framing the hero silhouette cleanly
            orb_positions = [
                (-0.37, by + 0.03, sz + 0.12),
                ( 0.37, by + 0.03, sz + 0.14),
                ( 0.00, by + 0.14, sz + 0.26),
            ]
            for k, (px, py, pz) in enumerate(orb_positions):
                add_sphere(
                    f"sk_orb_{k}", r=0.034,
                    loc=(px, py, pz),
                    segs=12, rings=8, mat=m_glow if k % 2 == 0 else m_glow2
                )

        elif feat == "orbit_elements":
            el_cols = [0xEF4444, 0x38BDF8, 0xFACC15, 0x22C55E]
            elem_positions = [
                (-0.39, by + 0.01, sz + 0.06),
                (-0.26, by + 0.12, sz + 0.26),
                ( 0.26, by + 0.12, sz + 0.26),
                ( 0.39, by + 0.01, sz + 0.06),
            ]
            for k, (col, (px, py, pz)) in enumerate(zip(el_cols, elem_positions)):
                m_el = make_mat(f"sk_el_{k}", col, roughness=0.14, emission_hex=col, emission_strength=2.2)
                add_sphere(
                    f"sk_el_orb_{k}", r=0.038,
                    loc=(px, py, pz),
                    segs=12, rings=8, mat=m_el
                )

        elif feat == "tesla_coils":
            for sx in (-1, 1):
                add_tube(
                    f"sk_coil_rod_{sx}",
                    [(sx * sx_off, 0.04, sz + 0.01), (sx * (sx_off + 0.04), 0.06, sz + 0.18)],
                    [0.020, 0.016], mat=m_armor, n=8
                )
                add_torus(
                    f"sk_coil_ring_{sx}", 0.034, 0.008,
                    loc=(sx * (sx_off + 0.03), 0.055, sz + 0.13), mat=m_trim
                )
                add_sphere(
                    f"sk_coil_tip_{sx}", r=0.030,
                    loc=(sx * (sx_off + 0.04), 0.06, sz + 0.19), segs=10, rings=8, mat=m_glow
                )

        elif feat == "quantum_fins":
            for sx in (-1, 1):
                add_box(
                    f"sk_qfin_{sx}", (0.022, 0.11, 0.20),
                    loc=(sx * 0.14, by + 0.07, sz + 0.04),
                    rot=(0.15, 0.0, sx * 0.35), bevel=0.006, mat=m_glow
                )
            add_box("sk_qcore", (0.12, 0.07, 0.14), (0, by + 0.04, sz), bevel=0.012, mat=m_armor)

        elif feat == "tactical_pack":
            add_box("sk_pack", (0.18, 0.10, 0.20), (0, by + 0.04, sz - 0.02), bevel=0.014, mat=m_armor)
            add_tube(
                "sk_antenna",
                [(0.06, by + 0.06, sz + 0.06), (0.07, by + 0.07, sz + 0.28)],
                [0.010, 0.006], mat=m_trim, n=6
            )
            add_sphere("sk_ant_tip", r=0.018, loc=(0.07, by + 0.07, sz + 0.29), segs=8, rings=6, mat=m_glow)

        elif feat == "mist_ribbons":
            for sx in (-1, 1):
                add_ribbon(
                    f"sk_ribbon_{sx}",
                    [
                        (sx * 0.11, by + 0.02, sz + 0.02),
                        (sx * 0.16, by + 0.09, sz - 0.12),
                        (sx * 0.19, by + 0.14, sz - 0.28),
                    ],
                    [0.055, 0.075, 0.025], 0.014, mat=m_glow
                )

        elif feat == "waist_ring":
            add_torus("sk_waist_ring", 0.27, 0.016, loc=(0, 0.0, wz), mat=m_glow)

        elif feat == "ground_aura":
            add_torus("sk_ground_aura", 0.32, 0.016, loc=(0, 0.0, 0.04), mat=m_glow)

        elif feat == "scythe_crescent":
            add_torus(
                "sk_scythe_arc", 0.22, 0.018,
                loc=(0.04, by + 0.09, sz + 0.05),
                rot=(math.pi * 0.5, 0.0, -0.4),
                arc=math.pi * 0.85, mat=m_glow
            )

        elif feat == "floating_prism":
            add_crystal("sk_top_prism", loc=(0, 0.0, ht + 0.13), scale=(0.044, 0.044, 0.072), mat=m_glow)
            add_torus("sk_gyro_ring", 0.29, 0.013, loc=(0, 0.0, sz), rot=(0.45, 0.25, 0.0), mat=m_trim)


# ============================================================================
# ALL 57 MULTI-COLOR SKIN PALETTES (CLOTHES + ARMOR + TRIM + LEATHER + WEAPON)
# ============================================================================

SKINS = [
    # 1. GUERREIRO
    # Obsidiana: placas negras obsidiana + capa roxa + detalhes dourados + couro marrom escuro + espada de obsidiana/ametista
    {"id": "guerreiro_obsidiana", "base": "warrior", "cloth_main": 0x6D28D9, "cloth_sub": 0x1F2430, "armor": 0x22202E, "trim": 0xF59E0B, "leather": 0x3F2618, "weapon": 0x3B2854, "weapon_accent": 0x5B21B6, "glow": 0xC084FC, "features": ["spiked_pauldrons", "orbit_shards"]},
    # Imperial: armadura platina-prata + capa/escudo carmesim imperial + ouro solar + couro mogno + espada dourada
    {"id": "guerreiro_imperial",  "base": "warrior", "cloth_main": 0xBE123C, "cloth_sub": 0x1E293B, "armor": 0xCBD5E1, "trim": 0xF59E0B, "leather": 0x5C2D16, "weapon": 0xE2E8F0, "weapon_accent": 0xBE123C, "glow": 0xFBBF24, "features": ["royal_cape", "laurel_halo"]},

    # 2. ARQUEIRO
    # Silvestre: túnica esmeralda + capa musgo escuro + couro caramelo + arco de freixo dourado + latão
    {"id": "arqueiro_silvestre",  "base": "archer",  "cloth_main": 0x10B981, "cloth_sub": 0x1E3A2F, "armor": 0x94A3B8, "trim": 0xD97706, "leather": 0x7C4A24, "wood": 0x854D27, "weapon": 0xA16207, "glow": 0x34D399, "features": ["royal_cape", "orbit_shards"]},
    # Estelar: túnica azul-noite + capa ciano-celeste + prata estelar + couro ardósia + arco de cristal celeste
    {"id": "arqueiro_estelar",    "base": "archer",  "cloth_main": 0x0284C7, "cloth_sub": 0x1E1B4B, "armor": 0xE2E8F0, "trim": 0xFDE047, "leather": 0x334155, "wood": 0x1E3A8A, "weapon": 0x7DD3FC, "glow": 0x38BDF8, "hair": 0xE0F2FE, "features": ["angel_wings", "orbit_orbs"]},

    # 3. MAGO
    # Cinzas: manto basalto cinza-escuro + faixas brasa laranja + bronze escuro + cajado de carvão/magma
    {"id": "mago_cinzas",         "base": "mage",    "cloth_main": 0x3F3B3A, "cloth_sub": 0xB45309, "armor": 0x57534E, "trim": 0xF97316, "leather": 0x292524, "wood": 0x262120, "weapon": 0x7C2D12, "glow": 0xFB923C, "glow2": 0xEF4444, "features": ["spiked_pauldrons", "orbit_orbs"]},
    # Primordial: vestes marfim-solar + manto carmesim-ouro + ouro puro + cajado solar dourado
    {"id": "mago_primordial",     "base": "mage",    "cloth_main": 0xFEF3C7, "cloth_sub": 0xB91C1C, "armor": 0xF59E0B, "trim": 0xF59E0B, "leather": 0x6B3410, "wood": 0xB45309, "weapon": 0xFBBF24, "glow": 0xFDE047, "glow2": 0xF97316, "hair": 0xFDE68A, "features": ["sun_disc", "laurel_halo"]},

    # 4. CURANDEIRO
    # Aurora: batina marfim creme + estola dourado-âmbar + ouro + sapatos couro claro + cajado dourado
    {"id": "curandeiro_aurora",   "base": "cleric",  "cloth_main": 0xFFFBEB, "cloth_sub": 0xD97706, "armor": 0xF59E0B, "trim": 0xF59E0B, "leather": 0x854D27, "weapon": 0xFBBF24, "weapon_accent": 0xFEF3C7, "glow": 0xFDE047, "features": ["sun_rays_halo", "orbit_shards"]},
    # Celeste: batina branca pura + estola azul celeste + prata/ouro branco + cajado de prata e safira
    {"id": "curandeiro_celeste",  "base": "cleric",  "cloth_main": 0xF8FAFC, "cloth_sub": 0x0284C7, "armor": 0xCBD5E1, "trim": 0xE2E8F0, "leather": 0x475569, "weapon": 0x7DD3FC, "weapon_accent": 0x0369A1, "glow": 0x38BDF8, "hair": 0xE0F2FE, "features": ["angel_wings", "ground_aura"]},

    # 5. ASSASSINO
    # Fantasma: traje azul-petróleo escuro + faixas ciano-gelo + adagas de prata espectral + couro carvão
    {"id": "assassino_fantasma",  "base": "assassin","cloth_main": 0x164E63, "cloth_sub": 0x0F172A, "armor": 0x94A3B8, "trim": 0x67E8F9, "leather": 0x1E293B, "weapon": 0xA5F3FC, "glow": 0x22D3EE, "features": ["mist_ribbons", "orbit_orbs"]},
    # Eclipse: seda púrpura-real + manto negro + detalhes prata/carmesim + adagas de ferro estelar roxo
    {"id": "assassino_eclipse",   "base": "assassin","cloth_main": 0x6B21A8, "cloth_sub": 0x18181B, "armor": 0xCBD5E1, "trim": 0xE11D48, "leather": 0x27272A, "weapon": 0xC084FC, "glow": 0xA855F7, "glow2": 0xF43F5E, "features": ["back_halo", "mist_ribbons"]},

    # 6. CAVALEIRO ARCANO
    # Astral: placas aço-prata + tabardo azul-safira + sub-traje marinho + ouro branco + espada de plasma azul
    {"id": "cavaleiro_arcano_astral", "base": "arcane_knight", "cloth_main": 0x2563EB, "cloth_sub": 0x0F172A, "armor": 0xCBD5E1, "trim": 0xF59E0B, "leather": 0x334155, "weapon": 0x60A5FA, "glow": 0x38BDF8, "features": ["back_halo", "crystal_pauldrons"]},
    # Vazio: placas ônix escuras + tabardo violeta cósmico + trim prata + espada do vazio ametista
    {"id": "cavaleiro_arcano_vazio",  "base": "arcane_knight", "cloth_main": 0x7C3AED, "cloth_sub": 0x181326, "armor": 0x272738, "trim": 0xE2E8F0, "leather": 0x1E1B2E, "weapon": 0xA78BFA, "glow": 0x8B5CF6, "features": ["horns", "orbit_shards"]},

    # 7. NECROMANTE
    # Lamentos: manto cinza-fúnebre + estola verde-esmeralda + detalhes prata velha + cajado de osso e jade
    {"id": "necromante_lamentos",     "base": "necromancer", "cloth_main": 0x1E293B, "cloth_sub": 0x059669, "armor": 0x64748B, "trim": 0xCBD5E1, "leather": 0x18181B, "weapon": 0x10B981, "glow": 0x34D399, "features": ["spiked_pauldrons", "orbit_orbs"]},
    # Crepúsculo: veludo púrpura imperial + manto negro + coroa/detalhes ferro-ouro + foice ametista
    {"id": "necromante_crepusculo",   "base": "necromancer", "cloth_main": 0x701A75, "cloth_sub": 0x18181B, "armor": 0x475569, "trim": 0xF59E0B, "leather": 0x27172A, "weapon": 0xE879F9, "glow": 0xC026D3, "features": ["crown", "scythe_crescent"]},

    # 8. DRUIDA
    # Primavera: túnica verde-menta suave + capa/flores rosa cerejeira + couro mel + cajado de madeira clara
    {"id": "druida_primavera",        "base": "druid",   "cloth_main": 0x34D399, "cloth_sub": 0xEC4899, "armor": 0xD97706, "trim": 0xFBBF24, "leather": 0x7C4A24, "wood": 0x92400E, "weapon": 0xF472B6, "glow": 0xF472B6, "glow2": 0xFDE047, "features": ["cherry_antlers", "orbit_orbs"]},
    # Lobo: túnica ocre-âmbar + capa marrom-lobo escuro + bronze + couro rústico + cajado ancestral âmbar
    {"id": "druida_lobo",             "base": "druid",   "cloth_main": 0xB45309, "cloth_sub": 0x3F2E21, "armor": 0x78716C, "trim": 0xF59E0B, "leather": 0x451A03, "wood": 0x573B26, "weapon": 0xD97706, "glow": 0xFBBF24, "features": ["wolf_ears", "spiked_pauldrons"]},

    # 9. MAGO RÚNICO
    # Astral: túnica azul-safira + tabardo marinho + runas/bordas douradas + cajado safira e ouro
    {"id": "mago_runico_astral",      "base": "rune_mage", "cloth_main": 0x1D4ED8, "cloth_sub": 0x1E1B4B, "armor": 0xCBD5E1, "trim": 0xF59E0B, "leather": 0x312E81, "weapon": 0xF59E0B, "glow": 0x60A5FA, "features": ["back_halo", "orbit_shards"]},
    # Prateado: manto cinza-prateado + tabardo azul-ardósia + prata espelhada + cajado prismático
    {"id": "mago_runico_prateado",    "base": "rune_mage", "cloth_main": 0xCBD5E1, "cloth_sub": 0x334155, "armor": 0xE2E8F0, "trim": 0x38BDF8, "leather": 0x1E293B, "weapon": 0xF8FAFC, "glow": 0x7DD3FC, "hair": 0xF1F5F9, "features": ["back_halo", "floating_prism"]},

    # 10. BERSERKER
    # Vulcão: couro/calças cinza-cinza + placas ferro vulcânico + faixas laranja-magma + machados em brasa
    {"id": "berserker_vulcao",        "base": "berserker", "cloth_main": 0xEA580C, "cloth_sub": 0x292524, "armor": 0x44403C, "trim": 0xF59E0B, "leather": 0x3B2314, "weapon": 0xF97316, "glow": 0xFB923C, "features": ["spiked_pauldrons", "horns"]},
    # Gladiador: placas bronze-aço + saia/faixas carmesim de arena + ouro romano + machados de aço ensanguentado
    {"id": "berserker_gladiador",     "base": "berserker", "cloth_main": 0xB91C1C, "cloth_sub": 0x3B2314, "armor": 0x94A3B8, "trim": 0xF59E0B, "leather": 0x5C2D16, "weapon": 0xCBD5E1, "glow": 0xEF4444, "features": ["spartan_crest", "spiked_pauldrons"]},

    # 11. CARRASCO DO VAZIO
    # Samurai: armadura laqueada preta + quimono roxo-índigo + laços dourados + katana aço-ametista
    {"id": "carrasco_samurai",        "base": "void_executioner", "cloth_main": 0x6B21A8, "cloth_sub": 0x18181B, "armor": 0x27272A, "trim": 0xF59E0B, "leather": 0x3F2618, "weapon": 0xE2E8F0, "glow": 0xC084FC, "features": ["kabuto_crescent", "spiked_pauldrons"]},
    # Prateado: armadura prata polida + quimono índigo-real + faixa lavanda + katana prateada brilhante
    {"id": "carrasco_prateado",       "base": "void_executioner", "cloth_main": 0x4338CA, "cloth_sub": 0xF1F5F9, "armor": 0xE2E8F0, "trim": 0xC084FC, "leather": 0x334155, "weapon": 0xF8FAFC, "glow": 0xE0AAFF, "features": ["royal_cape", "kabuto_crescent"]},

    # 12. PALADINO
    # Solar: armadura marfim-dourada + capa carmesim-sol + placas ouro solar + espada de luz solar
    {"id": "paladino_solar",          "base": "paladin", "cloth_main": 0xFFFBEB, "cloth_sub": 0xB91C1C, "armor": 0xF59E0B, "trim": 0xFBBF24, "leather": 0x6B3410, "weapon": 0xFDE047, "weapon_accent": 0xFEF3C7, "glow": 0xF59E0B, "features": ["angel_wings", "sun_disc"]},
    # Platina: armadura platina branca + capa azul-celeste + trim prata-safira + espada de platina
    {"id": "paladino_platina",        "base": "paladin", "cloth_main": 0xF8FAFC, "cloth_sub": 0x0284C7, "armor": 0xCBD5E1, "trim": 0x38BDF8, "leather": 0x334155, "weapon": 0xE2E8F0, "weapon_accent": 0x0369A1, "glow": 0x7DD3FC, "features": ["angel_wings", "crown"]},

    # 13. LANCEIRO
    # Dragão: placas aço-escuro + capa/traje carmesim dracônico + trim ouro + lança rubi-aço
    {"id": "lanceiro_dragao",         "base": "lancer",  "cloth_main": 0xBE123C, "cloth_sub": 0x1F2937, "armor": 0x334155, "trim": 0xF59E0B, "leather": 0x3F1D1D, "weapon": 0xE11D48, "glow": 0xFB7185, "features": ["dragon_wings", "horns"]},
    # Relâmpago: placas prata-titânio + traje azul-tempestade + trim dourado-elétrico + lança raio ciano
    {"id": "lanceiro_relampago",      "base": "lancer",  "cloth_main": 0x0284C7, "cloth_sub": 0x1E293B, "armor": 0xCBD5E1, "trim": 0xFACC15, "leather": 0x27272A, "weapon": 0x38BDF8, "glow": 0x60A5FA, "features": ["angel_wings", "tesla_coils"]},

    # 14. BARDO
    # Lua: casaco azul-índigo noturno + colete prata-marfim + detalhes prateados + alaúde de ébano e prata
    {"id": "bardo_lua",               "base": "bard",    "cloth_main": 0x3730A3, "cloth_sub": 0xE2E8F0, "armor": 0xCBD5E1, "trim": 0xE0E7FF, "leather": 0x1E1B4B, "wood": 0x312E81, "weapon": 0xC7D2FE, "glow": 0x818CF8, "features": ["scythe_crescent", "orbit_orbs"]},
    # Maestro: fraque púrpura-real + colete branco-gala + botões/clave ouro + alaúde dourado
    {"id": "bardo_maestro",           "base": "bard",    "cloth_main": 0x86198F, "cloth_sub": 0xF8FAFC, "armor": 0xF59E0B, "trim": 0xF59E0B, "leather": 0x2E1065, "wood": 0x7C2D12, "weapon": 0xFBBF24, "glow": 0xE879F9, "features": ["laurel_halo", "royal_cape"]},

    # 15. MAGO DE GELO
    # Príncipe: manto azul-real glacial + forro branco-neve + prata gélida + cajado de cristal azul
    {"id": "mago_gelo_principe",      "base": "ice_mage","cloth_main": 0x0369A1, "cloth_sub": 0xE0F2FE, "armor": 0xCBD5E1, "trim": 0x7DD3FC, "leather": 0x1E3A5F, "weapon": 0x7DD3FC, "glow": 0x38BDF8, "features": ["ice_crown", "crystal_pauldrons"]},
    # Cósmico: manto índigo-espacial + estola ciano-aurora + prata estelar + cajado cósmico violeta/ciano
    {"id": "mago_gelo_cosmico",       "base": "ice_mage","cloth_main": 0x312E81, "cloth_sub": 0x0E7490, "armor": 0x94A3B8, "trim": 0xC084FC, "leather": 0x0F172A, "weapon": 0xA855F7, "glow": 0x7DD3FC, "glow2": 0xC084FC, "features": ["back_halo", "orbit_shards"]},

    # 16. SNIPER
    # Tático: jaqueta verde-oliva militar + calça/colete grafite + rifle aço-gunmetal + laser verde
    {"id": "sniper_tatico",           "base": "sniper",  "cloth_main": 0x15803D, "cloth_sub": 0x27272A, "armor": 0x475569, "trim": 0xA3E635, "leather": 0x3F2E21, "weapon": 0x334155, "glow": 0x4ADE80, "features": ["tactical_pack"]},
    # Cósmico: traje branco-tático + manto azul-marinho espacial + rifle titânio-ciano + mira neon
    {"id": "sniper_cosmico",          "base": "sniper",  "cloth_main": 0xE2E8F0, "cloth_sub": 0x0F172A, "armor": 0x38BDF8, "trim": 0x38BDF8, "leather": 0x1E293B, "weapon": 0x1E3A8A, "glow": 0x38BDF8, "features": ["quantum_fins", "back_halo"]},

    # 17. MAGO ELÉTRICO
    # Plasma: manto azul-petróleo + ombros/faixas grafite + cobre-prata + cajado de plasma ciano
    {"id": "mago_eletrico_plasma",    "base": "electric_mage", "cloth_main": 0x0284C7, "cloth_sub": 0x1E293B, "armor": 0x94A3B8, "trim": 0x38BDF8, "leather": 0x334155, "weapon": 0x7DD3FC, "glow": 0x38BDF8, "features": ["tesla_coils", "orbit_orbs"]},
    # Dourado: vestes brancas ceremoniais + faixas carmesim-ouro + tambores ouro Raijin + cajado dourado
    {"id": "mago_eletrico_dourado",   "base": "electric_mage", "cloth_main": 0xFFFBEB, "cloth_sub": 0xB45309, "armor": 0xF59E0B, "trim": 0xF59E0B, "leather": 0x451A03, "weapon": 0xFACC15, "glow": 0xFDE047, "features": ["raijin_drums", "laurel_halo"]},

    # 18. OMNIMAGO
    # Celestial: manto azul-celeste + forro branco-marfim + detalhes ouro-estrela + cajado prismático
    {"id": "omnimago_celestial",      "base": "omnimage","cloth_main": 0x1D4ED8, "cloth_sub": 0xF1F5F9, "armor": 0xCBD5E1, "trim": 0xF59E0B, "leather": 0x1E293B, "weapon": 0x7DD3FC, "glow": 0x38BDF8, "glow2": 0xC084FC, "features": ["floating_prism", "back_halo"]},
    # Avatar: vestes marfim-real + manto índigo-imperial + ouro solar + 4 orbes elementais
    {"id": "omnimago_avatar",         "base": "omnimage","cloth_main": 0xFEF3C7, "cloth_sub": 0x312E81, "armor": 0xF59E0B, "trim": 0xFACC15, "leather": 0x451A03, "weapon": 0xF59E0B, "glow": 0xFDE047, "features": ["orbit_elements", "sun_disc"]},

    # 19. MAGO DE VENTO
    # Tufões: manto verde-jade + faixas creme-areia + detalhes bronze/esmeralda + cajado de jade
    {"id": "mago_vento_tufoes",       "base": "wind_mage","cloth_main": 0x059669, "cloth_sub": 0xFEF3C7, "armor": 0x94A3B8, "trim": 0xD97706, "leather": 0x4E2E1A, "weapon": 0x34D399, "glow": 0x10B981, "features": ["waist_ring", "mist_ribbons"]},
    # Celestial: vestes branco-nuvem + faixas azul-turquesa + prata celeste + cajado de vento cristalino
    {"id": "mago_vento_celestial",    "base": "wind_mage","cloth_main": 0xF8FAFC, "cloth_sub": 0x0891B2, "armor": 0xE2E8F0, "trim": 0x38BDF8, "leather": 0x334155, "weapon": 0x67E8F9, "glow": 0x67E8F9, "features": ["angel_wings", "laurel_halo"]},

    # 20. CARTOMANTE
    # Arcana: vestido magenta-rubi + capa noite-escura + detalhes ouro rosa + cartas/leque brilhantes
    {"id": "cartomante_arcana",       "base": "cartomante","cloth_main": 0xBE185D, "cloth_sub": 0x1E1B4B, "armor": 0xF472B6, "trim": 0xF59E0B, "leather": 0x3B0726, "weapon": 0xEC4899, "glow": 0xF472B6, "features": ["back_halo", "orbit_shards"]},
    # Celestial: vestido azul-astral + capa marfim-dourada + ouro solar + orbe/roda cósmica
    {"id": "cartomante_celestial",    "base": "cartomante","cloth_main": 0x1E3A8A, "cloth_sub": 0xFEF3C7, "armor": 0xF59E0B, "trim": 0xFACC15, "leather": 0x312E81, "weapon": 0xFDE047, "glow": 0xFDE047, "features": ["sun_disc", "floating_prism"]},

    # 21. CEIFADOR
    # Esmeralda: manto grafite-espectro + capuz/forro verde-submundo + aço escuro + foice de jade brilhante
    {"id": "ceifador_esmeralda",      "base": "ceifador","cloth_main": 0x1F2937, "cloth_sub": 0x065F46, "armor": 0x475569, "trim": 0x34D399, "leather": 0x111827, "weapon": 0x10B981, "glow": 0x34D399, "features": ["scythe_crescent", "orbit_orbs"]},
    # Apocalipse: manto negro-cinza + forro carmesim-sangue + aço forjado escuro + foice rubra
    {"id": "ceifador_apocalipse",     "base": "ceifador","cloth_main": 0x18181B, "cloth_sub": 0x991B1B, "armor": 0x52525B, "trim": 0xF59E0B, "leather": 0x271212, "weapon": 0xDC2626, "glow": 0xEF4444, "features": ["horns", "dragon_wings"]},

    # 22. INVOCADOR
    # Xamã: túnica turquesa-profundo + manto marfim-areia + detalhes bronze + cajado espiritual ciano
    {"id": "invocador_xama",          "base": "invocador","cloth_main": 0x0E7490, "cloth_sub": 0xE7E5E4, "armor": 0x94A3B8, "trim": 0xD97706, "leather": 0x5C3A21, "weapon": 0x22D3EE, "glow": 0x22D3EE, "features": ["back_halo", "orbit_orbs"]},
    # Soberano: túnica carmesim-real + manto marfim-imperial + coroa/detalhes ouro + cajado soberano
    {"id": "invocador_soberano",      "base": "invocador","cloth_main": 0x991B1B, "cloth_sub": 0xFEF3C7, "armor": 0xF59E0B, "trim": 0xF59E0B, "leather": 0x451A03, "weapon": 0xFBBF24, "glow": 0xFBBF24, "features": ["crown", "orbit_elements"]},

    # 23. ALQUIMISTA
    # Toxicologista: jaleco grafite-escuro + avental verde-ácido + couro marrom + frascos/reagentes tóxicos
    {"id": "alquimista_toxicologista","base": "alquimista","cloth_main": 0x27272A, "cloth_sub": 0x3F6212, "armor": 0x64748B, "trim": 0xA3E635, "leather": 0x4E2E1A, "weapon": 0x84CC16, "glow": 0xA3E635, "glow2": 0x22C55E, "features": ["ground_aura", "orbit_orbs"]},
    # Filosofal: jaleco branco-alquímico + colete rubi-filosofal + latão/ouro puro + reagentes rubi e ouro
    {"id": "alquimista_filosofal",    "base": "alquimista","cloth_main": 0xFEFCE8, "cloth_sub": 0x991B1B, "armor": 0xEAB308, "trim": 0xF59E0B, "leather": 0x5C2D16, "weapon": 0xFACC15, "glow": 0xFDE047, "glow2": 0xEF4444, "features": ["floating_prism", "laurel_halo"]},

    # 24. DANÇARINA DO TEMPO
    # Prima Ballerina Astral: corpete carmesim-rubi + tutu marfim-ouro + ouro astral + véus de seda (sem argolas!)
    {"id": "dancarina_tempo_noiva",   "base": "dancarina_tempo","cloth_main": 0x991B1B, "cloth_sub": 0xFFFBEB, "armor": 0xF59E0B, "trim": 0xFBBF24, "leather": 0x271218, "weapon": 0xFDE68A, "glow": 0xF43F5E, "glow2": 0xFBBF24, "features": ["mist_ribbons"]},

    # 25. XAMÃ
    # Tempestade: manto azul-tempestade + faixas jade-esmeralda + detalhes prata + cajado totêmico elétrico
    {"id": "xama_tempestade",         "base": "xama",    "cloth_main": 0x0E7490, "cloth_sub": 0x1E293B, "armor": 0xCBD5E1, "trim": 0x38BDF8, "leather": 0x4E2E1A, "wood": 0x334155, "weapon": 0x38BDF8, "glow": 0x38BDF8, "features": ["laurel_halo", "tesla_coils"]},
    # Ancestral: manto marfim-cerimonial + faixas douradas/terracota + ouro tribal + cajado ancestral dourado
    {"id": "xama_ancestral",          "base": "xama",    "cloth_main": 0xFEF3C7, "cloth_sub": 0xB45309, "armor": 0xF59E0B, "trim": 0xF59E0B, "leather": 0x5C2D16, "wood": 0x78350F, "weapon": 0xFBBF24, "glow": 0xFBBF24, "features": ["crown", "ground_aura"]},

    # 26. ARTÍFICE
    # Voltaico: avental azul-grafite + exoesqueleto cobre-dourado + bobinas elétricas ciano + carabina cobre/plasma
    {"id": "artifice_voltaico",       "base": "artifice","cloth_main": 0x1E293B, "cloth_sub": 0xCA8A04, "armor": 0xD97706, "trim": 0xFDE047, "leather": 0x4E2E1A, "weapon": 0xB45309, "glow": 0x38BDF8, "glow2": 0xFACC15, "features": ["tesla_coils", "waist_ring"]},
    # Aegis: traje roxo-imperial + placas titânio-branco + detalhes ouro + carabina prismática aegis
    {"id": "artifice_aegis",          "base": "artifice","cloth_main": 0x6B21A8, "cloth_sub": 0xF8FAFC, "armor": 0xE2E8F0, "trim": 0xF59E0B, "leather": 0x2E1065, "weapon": 0xA855F7, "glow": 0xC084FC, "features": ["quantum_fins", "ground_aura"]},

    # 27. CAVALEIRO
    # Carmesim: armadura ébano-aço + manto/escudo carmesim + ouro + corcel negro + crina flamejante + lança rubra
    {"id": "cavaleiro_carmesim",      "base": "cavaleiro","cloth_main": 0xB91C1C, "cloth_sub": 0x18181B, "armor": 0x334155, "trim": 0xF59E0B, "leather": 0x3F1D1D, "weapon": 0xDC2626, "weapon_accent": 0x991B1B, "horse": 0x1C1917, "hair": 0xEF4444, "glow": 0xF87171, "features": ["spartan_crest", "spiked_pauldrons"]},
    # Campeão: armadura ouro-marfim + manto azul-celeste + corcel branco + lança solar dourada
    {"id": "cavaleiro_campeao",       "base": "cavaleiro","cloth_main": 0x0284C7, "cloth_sub": 0xFEF3C7, "armor": 0xF59E0B, "trim": 0xFEF08A, "leather": 0x6B3410, "weapon": 0xFBBF24, "weapon_accent": 0xF8FAFC, "horse": 0xF1F5F9, "hair": 0xFDE047, "glow": 0xFDE047, "features": ["laurel_halo", "angel_wings"]},

    # 28. CANHONEIRO
    # Corsário: casaco azul-petróleo naval + colete creme/couro + canhão ferro negro com bronze e brasas turquesa
    {"id": "canhoneiro_corsario",     "base": "canhoneiro","cloth_main": 0x0F766E, "cloth_sub": 0x1E293B, "armor": 0x334155, "trim": 0xF59E0B, "leather": 0x5C3A21, "wood": 0x6B3E26, "weapon": 0x1F2937, "glow": 0x2DD4BF, "features": ["ground_aura", "spartan_crest"]},
    # Imperial: uniforme de gala branco e carmesim + dragonas douradas + canhão imperial dourado
    {"id": "canhoneiro_imperial",     "base": "canhoneiro","cloth_main": 0xB91C1C, "cloth_sub": 0xF8FAFC, "armor": 0xF59E0B, "trim": 0xFEF08A, "leather": 0x451A03, "wood": 0x7C2D12, "weapon": 0xEAB308, "glow": 0xFBBF24, "features": ["crown", "royal_cape"]},

    # 29. SHINOBI DA RUPTURA
    # Kernel Ciano: armadura grafite-titânio + traje azul-profundo + lâminas e neon ciano/verde-matrix
    {"id": "shinobi_ruptura_neon",    "base": "shinobi_ruptura","cloth_main": 0x0F172A, "cloth_sub": 0x0E7490, "armor": 0xCBD5E1, "trim": 0x22D3EE, "leather": 0x1E293B, "weapon": 0x22D3EE, "glow": 0x22D3EE, "glow2": 0x34D399, "features": ["quantum_fins", "orbit_shards"]},
    # Soberano Null-0: armadura ônix-escuro + manto púrpura-real + fragmentos dourados + lâmina azul-BSOD
    {"id": "shinobi_ruptura_null",    "base": "shinobi_ruptura","cloth_main": 0x6B21A8, "cloth_sub": 0x111827, "armor": 0x1E1B2E, "trim": 0xFACC15, "leather": 0x18181B, "weapon": 0x3B82F6, "glow": 0xF472B6, "glow2": 0xFACC15, "features": ["crown", "floating_prism", "orbit_shards"]},
]


def build_skin(cfg):
    skin_id = cfg["id"]
    base_key = cfg["base"]
    base_glb = os.path.join(MODELS_DIR, f"{base_key}.glb")
    if not os.path.exists(base_glb):
        print(f"[SKIP] Missing base model: {base_glb}")
        return False

    clear_scene()
    bpy.ops.import_scene.gltf(filepath=base_glb)
    bpy.context.view_layer.update()

    # Strip any imported Armatures/animations/pose offsets so we always build on clean rest-pose meshes
    for obj in list(bpy.data.objects):
        if obj.type == "ARMATURE" and obj.pose:
            for pb in obj.pose.bones:
                pb.location = (0.0, 0.0, 0.0)
                pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
                pb.rotation_euler = (0.0, 0.0, 0.0)
                pb.scale = (1.0, 1.0, 1.0)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)
    bpy.context.view_layer.update()

    # Remove Blender glTF importer's hidden bone-shape collection ("glTF_not_exported")
    for col in list(bpy.data.collections):
        if "not_exported" in col.name.lower():
            for o in list(col.objects):
                bpy.data.objects.remove(o, do_unlink=True)
            bpy.data.collections.remove(col)

    scene_objs = set(bpy.context.scene.objects)
    meshes = [
        o for o in list(bpy.data.objects)
        if o.type == "MESH" and o in scene_objs and "not_exported" not in o.name.lower() and not o.name.lower().startswith("icosphere")
    ]
    for m in meshes:
        world_mat = m.matrix_world.copy()
        m.parent = None
        m.matrix_world = world_mat
        m.modifiers.clear()
        m.vertex_groups.clear()

    mesh_set = set(meshes)
    for obj in list(bpy.data.objects):
        if obj not in mesh_set:
            bpy.data.objects.remove(obj, do_unlink=True)

    # Apply transforms so world coordinates match mesh vertices cleanly
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    if meshes:
        bpy.context.view_layer.objects.active = meshes[0]
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        bpy.ops.object.select_all(action="DESELECT")

    # Ensure base hero feet rest cleanly at Z = 0.0 before computing skin anchors
    bpy.context.view_layer.update()
    if meshes:
        base_min_z = min((o.matrix_world @ Vector(c)).z for o in meshes for c in o.bound_box)
        if abs(base_min_z) > 0.001:
            for o in meshes:
                o.location.z -= base_min_z
            bpy.ops.object.select_all(action="DESELECT")
            for o in meshes:
                o.select_set(True)
            bpy.context.view_layer.objects.active = meshes[0]
            bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
            bpy.ops.object.select_all(action="DESELECT")

    # 1. Recolor outfit/armor/trim/leather with multi-color palette
    recolor_hero_materials(cfg)

    # 2. Apply dedicated weapon palette to weapon/shield meshes
    recolor_weapon_meshes(cfg)

    # 2.5 Remove overlapping base accessories that this skin's 3D features explicitly replace
    feats = set(cfg["features"])
    to_remove = []
    for o in list(bpy.data.objects):
        if o.type != "MESH":
            continue
        oname = o.name.lower().split(".")[0]
        if "royal_cape" in feats and (
            oname in ("cape", "cloak", "rcape", "half_cape", "back_cloak")
            or oname.startswith(("cape_", "cloak_"))
        ) and oname not in ("capelet", "cloak_brooch"):
            to_remove.append(o)
        elif "tactical_pack" in feats and oname in ("cape", "cloak", "back_cloak"):
            to_remove.append(o)
        elif "spartan_crest" in feats and oname in ("rplume", "helm_plume", "plume_holder", "dhelm_plume"):
            to_remove.append(o)
        elif "sun_disc" in feats and (oname == "sun_halo" or oname.startswith("sray_")):
            to_remove.append(o)
        elif "crown" in feats and oname in ("helm_crown", "helm_sun", "omni_crown"):
            to_remove.append(o)
    for o in to_remove:
        bpy.data.objects.remove(o, do_unlink=True)
    if to_remove:
        bpy.context.view_layer.update()

    # 3. Compute exact anchors on the imported hero
    anchors = get_hero_anchors()

    # 4. Build dedicated skin accessory materials using contrasting palette slots
    m_cloth = make_mat(f"sk_cloth_{skin_id}", cfg["cloth_main"], roughness=0.46, metallic=0.14)
    m_armor = make_mat(f"sk_armor_{skin_id}", cfg["armor"], roughness=cfg.get("metal_rough", 0.26), metallic=cfg.get("metal_val", 0.84))
    m_trim = make_mat(f"sk_trim_{skin_id}", cfg["trim"], roughness=0.22, metallic=0.88)
    m_glow = make_mat(f"sk_glow_{skin_id}", cfg["glow"], roughness=0.14, metallic=0.10, emission_hex=cfg["glow"], emission_strength=2.2)
    m_glow2 = make_mat(f"sk_glow2_{skin_id}", cfg.get("glow2", cfg["glow"]), roughness=0.14, metallic=0.10, emission_hex=cfg.get("glow2", cfg["glow"]), emission_strength=2.0)

    # 5. Sculpt 3D skin accessories
    add_skin_accessories(cfg["features"], anchors, m_cloth, m_armor, m_trim, m_glow, m_glow2)

    bpy.context.view_layer.update()
    out_glb = os.path.join(SKINS_DIR, f"{skin_id}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_glb,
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
    size = os.path.getsize(out_glb)
    print(f"[SKIN GLB] {skin_id}.glb ({size:,} bytes) <- {base_key}.glb")
    return True


def main():
    only = set(sys.argv[sys.argv.index("--") + 1:]) if "--" in sys.argv else None
    built = 0
    for cfg in SKINS:
        if only and cfg["id"] not in only:
            continue
        if build_skin(cfg):
            built += 1
    print(f"Done! Built {built} multi-palette skin GLB models in {SKINS_DIR}")


if __name__ == "__main__":
    main()
