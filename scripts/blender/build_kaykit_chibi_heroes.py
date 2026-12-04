"""
Upgrades the 24 non-KayKit Hero Classes to authentic CC0 KayKit Adventurers Chibi models
(matching warrior, mage, archer, ceifador & necromancer) in Blender 5.3.
Each class gets:
- Authentic KayKit CC0 chibi character base (Knight, Barbarian, Mage, Rogue, Rogue_Hooded)
- Distinct baked RPG pose & weapon/shield/hat/cape configuration
- Smart texture color-tinting (preserving skin tones & hand-painted shading!)
- Cohesive chibi-proportioned signature accessories (halos, antlers, elemental crystals,
  Tarot cards, clockwork halo, brass goggles, mini-drone, hand-cannon, warhorse, etc.)
- Compact web-ready .glb exported to public/models/{class}.glb.
"""
import colorsys
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_UNITS = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))

KAYKIT_ADV = r"C:\Users\Aluno\.gemini\antigravity\brain\c47fdee1-9578-461d-a4e0-50e7d15fdf4d\scratch\kaykit\KayKit-Character-Pack-Adventures-1.0\addons\kaykit_character_pack_adventures\Characters\gltf"

BASE_PATHS = {
    "knight":       os.path.join(KAYKIT_ADV, "Knight.glb"),
    "barbarian":    os.path.join(KAYKIT_ADV, "Barbarian.glb"),
    "mage":         os.path.join(KAYKIT_ADV, "Mage.glb"),
    "rogue":        os.path.join(KAYKIT_ADV, "Rogue.glb"),
    "rogue_hooded": os.path.join(KAYKIT_ADV, "Rogue_Hooded.glb"),
}

ALL_WEAPONS = {
    "1H_Sword", "1H_Sword_Offhand", "2H_Sword",
    "Badge_Shield", "Rectangle_Shield", "Round_Shield", "Spike_Shield",
    "1H_Axe", "1H_Axe_Offhand", "2H_Axe", "Barbarian_Round_Shield", "Mug",
    "1H_Wand", "2H_Staff", "Spellbook", "Spellbook_open",
    "1H_Crossbow", "2H_Crossbow", "Knife", "Knife_Offhand", "Throwable",
}


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.45, metallic=0.18, emission_hex=None, emission_strength=0.0):
    m = bpy.data.materials.get(name)
    if m is not None:
        return m
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    r = ((hex_col >> 16) & 0xFF) / 255.0
    g = ((hex_col >> 8) & 0xFF) / 255.0
    b = (hex_col & 0xFF) / 255.0
    bsdf.inputs["Base Color"].default_value = (s2l(r), s2l(g), s2l(b), 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_hex is not None and emission_strength > 0.0:
        er = ((emission_hex >> 16) & 0xFF) / 255.0
        eg = ((emission_hex >> 8) & 0xFF) / 255.0
        eb = (emission_hex & 0xFF) / 255.0
        bsdf.inputs["Emission Color"].default_value = (s2l(er), s2l(eg), s2l(eb), 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return m


def _link_mesh(name, bm, mat, smooth=True):
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = smooth
    return obj


def add_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.008, smooth=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return _link_mesh(name, bm, mat, smooth=smooth)


def add_cyl(name, r1, r2, depth, loc, rot=(0, 0, 0), verts=10, mat=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=r1, radius2=r2, depth=depth)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return _link_mesh(name, bm, mat, smooth=smooth)


def add_gem(name, loc, scale=(0.05, 0.05, 0.09), rot=(0, 0, 0), mat=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return _link_mesh(name, bm, mat, smooth=False)


def add_torus(name, major_r, minor_r, loc, rot=(math.pi * 0.5, 0, 0), segs=18, mat=None, gap_every=None):
    c = Vector(loc)
    R = Euler(rot, "XYZ").to_matrix()
    bm = bmesh.new()
    for i in range(segs):
        if gap_every and (i % gap_every == 0):
            continue
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * (i + (0.82 if gap_every else 1.0)) / segs
        p0 = c + R @ Vector((math.cos(a0) * major_r, math.sin(a0) * major_r, 0))
        p1 = c + R @ Vector((math.cos(a1) * major_r, math.sin(a1) * major_r, 0))
        r0 = R @ Vector((math.cos(a0), math.sin(a0), 0))
        r1 = R @ Vector((math.cos(a1), math.sin(a1), 0))
        nz = R @ Vector((0, 0, 1))
        t = minor_r
        v0 = [bm.verts.new(p0 + r0 * t), bm.verts.new(p0 + nz * t), bm.verts.new(p0 - r0 * t), bm.verts.new(p0 - nz * t)]
        v1 = [bm.verts.new(p1 + r1 * t), bm.verts.new(p1 + nz * t), bm.verts.new(p1 - r1 * t), bm.verts.new(p1 - nz * t)]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((v0[s], v0[sn], v1[sn], v1[s]))
    return _link_mesh(name, bm, mat, smooth=False)


def add_tube(name, pts, rads, mat=None, n=8):
    bm = bmesh.new()
    P = [Vector(p) for p in pts]
    rings = []
    for i, p in enumerate(P):
        if i == 0:
            d = (P[1] - P[0]).normalized()
        elif i == len(P) - 1:
            d = (P[-1] - P[-2]).normalized()
        else:
            d = ((P[i + 1] - P[i]).normalized() + (P[i] - P[i - 1]).normalized()).normalized()
        ref = Vector((0, -1, 0)) if abs(d.y) < 0.85 else Vector((1, 0, 0))
        side = d.cross(ref).normalized()
        fwd = side.cross(d).normalized()
        r = rads[i]
        rings.append([bm.verts.new(p + side * (math.cos(2 * math.pi * k / n) * r) + fwd * (math.sin(2 * math.pi * k / n) * r)) for k in range(n)])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(n):
            sn = (s + 1) % n
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    return _link_mesh(name, bm, mat, smooth=True)


def tint_kaykit_textures(tint_rgb=None, hue_shift=0.0, sat_mult=1.0, val_mult=1.0, preserve_skin=True):
    """Tints KayKit textures cleanly while optionally preserving cute warm chibi skin tones!"""
    if tint_rgb is None and hue_shift == 0.0 and sat_mult == 1.0 and val_mult == 1.0:
        return
    tr, tg, tb = tint_rgb if tint_rgb else (1.0, 1.0, 1.0)
    for img in bpy.data.images:
        if img.size[0] == 0 or img.size[1] == 0:
            continue
        px = list(img.pixels[:])
        for i in range(0, len(px), 4):
            r, g, b, a = px[i], px[i + 1], px[i + 2], px[i + 3]
            h, s, v = colorsys.rgb_to_hsv(r, g, b)
            # Detect KayKit peach skin tones (warm hue ~0.04..0.11, medium sat, bright val)
            if preserve_skin and (0.035 <= h <= 0.115 and 0.18 <= s <= 0.55 and v >= 0.55):
                continue
            if hue_shift != 0.0 or sat_mult != 1.0 or val_mult != 1.0:
                h = (h + hue_shift) % 1.0
                s = min(1.0, max(0.0, s * sat_mult))
                v = min(1.0, max(0.0, v * val_mult))
                r, g, b = colorsys.hsv_to_rgb(h, s, v)
            if tint_rgb is not None:
                r = min(1.0, r * (0.38 + 0.62 * tr))
                g = min(1.0, g * (0.38 + 0.62 * tg))
                b = min(1.0, b * (0.38 + 0.62 * tb))
            px[i], px[i + 1], px[i + 2], px[i + 3] = r, g, b, a
        img.pixels[:] = px
        img.pack()


def bake_pose_and_strip(pose_name="Idle"):
    arm = next((o for o in bpy.data.objects if o.type == "ARMATURE"), None)
    if arm is not None:
        action = bpy.data.actions.get(pose_name) or bpy.data.actions.get("Idle")
        if action is not None:
            if arm.animation_data is None:
                arm.animation_data_create()
            arm.animation_data.action = action
            bpy.context.scene.frame_set(1)
            bpy.context.view_layer.update()

    depsgraph = bpy.context.evaluated_depsgraph_get()
    baked = []
    for obj in list(bpy.data.objects):
        if obj.type != "MESH":
            continue
        if obj.name.startswith("Icosphere") or obj.hide_viewport:
            bpy.data.objects.remove(obj, do_unlink=True)
            continue
        eval_obj = obj.evaluated_get(depsgraph)
        new_mesh = bpy.data.meshes.new_from_object(eval_obj, preserve_all_data_layers=True, depsgraph=depsgraph)
        new_obj = bpy.data.objects.new(obj.name + "_baked", new_mesh)
        new_obj.matrix_world = eval_obj.matrix_world.copy()
        bpy.context.scene.collection.objects.link(new_obj)
        baked.append(new_obj)
        bpy.data.objects.remove(obj, do_unlink=True)

    for obj in list(bpy.data.objects):
        if obj not in baked:
            bpy.data.objects.remove(obj, do_unlink=True)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)
    for ad in list(bpy.data.armatures):
        bpy.data.armatures.remove(ad)
    return baked


def normalize_scene(target_h=1.05):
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
    sc = target_h / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * sc, (o.location.y - cy) * sc, (o.location.z - mn.z) * sc))
        o.scale = o.scale * sc
    bpy.context.view_layer.update()


def export_glb(key):
    out = os.path.join(OUT_UNITS, f"{key}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=80,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
    )
    print(f"[KayKit Chibi] {key}.glb ({os.path.getsize(out):,} bytes)")


def build_chibi_hero(key, base, keep_weapons=(), hide_parts=(), pose="Idle", tint=None, extra_fn=None, target_h=1.05):
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=BASE_PATHS[base])

    keep_set = set(keep_weapons)
    hide_set = set(hide_parts)
    for o in list(bpy.data.objects):
        if o.type == "MESH":
            if (o.name in ALL_WEAPONS and o.name not in keep_set) or (o.name in hide_set):
                bpy.data.objects.remove(o, do_unlink=True)

    bake_pose_and_strip(pose_name=pose)
    if tint:
        tint_kaykit_textures(**tint)

    # Normalize base KayKit character first to height 1.05 so accessories align predictably!
    # In KayKit Adventurers after bake, character faces +Y or -Y? Let's check:
    # Knight.glb in Blender faces +Y? Wait: in import_kaykit.py, no rotation was applied and warrior.glb faces +Z in Three.js!
    # That means KayKit characters in Blender face -Y (so +Y is BACK, -Y is FRONT, +Z is UP, feet at Z=0, head ~0.55..1.05).
    normalize_scene(target_h=target_h)

    if extra_fn:
        extra_fn()

    # Re-ground if accessories dipped below Z=0 (e.g., cavaleiro horse!)
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    min_z = min((o.matrix_world @ Vector(c)).z for o in meshes for c in o.bound_box)
    if abs(min_z) > 0.005:
        for o in meshes:
            o.location.z -= min_z

    export_glb(key)


# =============================================================================
# CHIBI-PROPORTIONED SIGNATURE ACCESSORIES (Z=0..1.05, -Y front, +Y back)
# Note: KayKit chibi head spans roughly Z = 0.48..1.00, torso Z = 0.20..0.50!
# Wait: let's confirm orientation! In KayKit glTF, default forward is +Y in Blender?
# Let's check warrior.glb's orientation first — wait, in Three.js GLTFLoader, +Z is forward.
# In Blender glTF export with export_yup=True: Blender +Y becomes Three.js -Z, Blender -Y becomes Three.js +Z!
# Wait: when KayKit Knight.glb is imported into Blender, glTF +Z becomes Blender -Y!
# So in Blender: FRONT = -Y, BACK = +Y, UP = +Z!
# =============================================================================

def acc_paladin():
    m_gold = make_mat("pal_gold", 0xF59E0B, roughness=0.25, metallic=0.88)
    m_glow = make_mat("pal_glow", 0xFEF08A, roughness=0.15, emission_hex=0xFACC15, emission_strength=2.6)
    add_torus("sun_halo", 0.28, 0.018, (0, 0.18, 0.80), mat=m_glow)
    for k in range(8):
        a = 2.0 * math.pi * k / 8
        add_gem(f"sun_ray_{k}", (math.cos(a) * 0.34, 0.18, 0.80 + math.sin(a) * 0.34), (0.022, 0.018, 0.055), (0, -a + math.pi * 0.5, 0), mat=m_gold)


def acc_berserker():
    m_horn = make_mat("ber_horn", 0xE7E5E4, roughness=0.45, metallic=0.10)
    for sx in (-1, 1):
        add_tube(f"ber_horn_{sx}", [(sx * 0.20, 0.0, 0.82), (sx * 0.32, -0.02, 0.92), (sx * 0.30, -0.06, 1.08)], [0.042, 0.032, 0.008], mat=m_horn)


def acc_lancer():
    m_shaft = make_mat("lan_shaft", 0x475569, roughness=0.40, metallic=0.70)
    m_gold = make_mat("lan_gold", 0xF59E0B, roughness=0.28, metallic=0.85)
    m_tip = make_mat("lan_tip", 0x38BDF8, roughness=0.16, metallic=0.40, emission_hex=0x0EA5E9, emission_strength=2.2)
    m_plume = make_mat("lan_plume", 0x0EA5E9, roughness=0.50)
    # Long azure-tipped spear held diagonally in front
    add_tube("spear_shaft", [(0.26, 0.24, 0.22), (-0.28, -0.42, 0.62)], [0.022, 0.024], mat=m_shaft)
    add_gem("spear_tip", (-0.36, -0.52, 0.68), (0.05, 0.03, 0.16), (0.85, 0.0, -0.62), mat=m_tip)
    add_box("helm_plume", (0.06, 0.24, 0.12), (0, 0.06, 1.04), rot=(-0.25, 0, 0), mat=m_plume)


def acc_cavaleiro():
    # Lift the chibi Knight onto a cute chunky chibi armored warhorse!
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.location.z += 0.42
    m_horse = make_mat("cav_horse", 0x5C3A21, roughness=0.65)
    m_armor = make_mat("cav_armor", 0x2563EB, roughness=0.42, metallic=0.28)
    m_steel = make_mat("cav_steel", 0xCBD5E1, roughness=0.28, metallic=0.85)
    m_mane = make_mat("cav_mane", 0x1E293B, roughness=0.70)
    # Chunky chibi horse body
    add_box("horse_body", (0.44, 0.78, 0.34), (0, 0.02, 0.44), mat=m_horse, bevel=0.07, smooth=True)
    add_box("horse_barding", (0.48, 0.56, 0.24), (0, 0.04, 0.42), mat=m_armor, bevel=0.03)
    # Cute chunky horse head & neck (-Y front)
    add_cyl("horse_neck", 0.14, 0.11, 0.30, (0, -0.34, 0.60), rot=(0.45, 0, 0), mat=m_horse)
    add_box("horse_head", (0.20, 0.30, 0.20), (0, -0.46, 0.74), rot=(0.25, 0, 0), mat=m_steel, bevel=0.05, smooth=True)
    for sx in (-1, 1):
        add_gem(f"h_ear_{sx}", (sx * 0.08, -0.38, 0.87), (0.03, 0.03, 0.07), mat=m_horse)
    add_box("horse_tail", (0.10, 0.14, 0.30), (0, 0.44, 0.36), rot=(-0.35, 0, 0), mat=m_mane, bevel=0.03)
    # 4 chunky chibi horse legs
    for tag, lx, ly in (("FL", 0.15, -0.26), ("FR", -0.15, -0.26), ("BL", 0.15, 0.28), ("BR", -0.15, 0.28)):
        add_cyl(f"hleg_{tag}", 0.062, 0.055, 0.32, (lx, ly, 0.16), mat=m_horse)
        add_cyl(f"hhoof_{tag}", 0.068, 0.064, 0.07, (lx, ly, 0.035), mat=m_mane)
    # Jousting lance
    add_cyl("cav_lance", 0.048, 0.008, 1.10, (-0.30, -0.44, 0.80), rot=(1.32, 0, 0), mat=m_armor)


def acc_void_executioner():
    m_gold = make_mat("ve_silver", 0xE2E8F0, roughness=0.25, metallic=0.88)
    m_glow = make_mat("ve_void", 0xC084FC, roughness=0.14, emission_hex=0xA855F7, emission_strength=2.8)
    add_torus("void_halo", 0.30, 0.018, (0, 0.20, 0.74), segs=12, mat=m_glow, gap_every=6)
    for sx in (-1, 1):
        add_tube(f"kabuto_{sx}", [(0, -0.24, 0.92), (sx * 0.16, -0.22, 1.02), (sx * 0.22, -0.18, 1.14)], [0.025, 0.022, 0.008], mat=m_gold)


def acc_arcane_knight():
    m_silv = make_mat("ak_silv", 0xE2E8F0, roughness=0.25, metallic=0.88)
    m_cyan = make_mat("ak_cyan", 0x22D3EE, roughness=0.14, emission_hex=0x06B6D4, emission_strength=2.8)
    add_torus("ak_circlet", 0.24, 0.016, (0, 0.0, 0.86), rot=(0, 0, 0), mat=m_silv)
    add_gem("ak_gem", (0, -0.24, 0.90), (0.04, 0.025, 0.07), mat=m_cyan)
    add_torus("ak_sigil", 0.15, 0.014, (0.34, -0.22, 0.44), rot=(math.pi * 0.5, 0, 0.3), segs=6, mat=m_cyan)


def acc_sniper():
    m_gun = make_mat("sn_gun", 0x334155, roughness=0.30, metallic=0.85)
    m_glow = make_mat("sn_glow", 0x34D399, roughness=0.12, emission_hex=0x10B981, emission_strength=3.0)
    # Glowing tactical monocle visor on chibi eye + extended sniper scope
    add_cyl("sn_monocle", 0.045, 0.045, 0.04, (-0.09, -0.25, 0.68), rot=(math.pi * 0.5, 0, 0), mat=m_gun)
    add_gem("sn_lens", (-0.09, -0.27, 0.68), (0.032, 0.012, 0.032), mat=m_glow)


def acc_assassin():
    m_scarf = make_mat("as_scarf", 0xDC2626, roughness=0.52)
    add_torus("as_neck", 0.16, 0.035, (0, 0.0, 0.48), rot=(0, 0, 0), mat=m_scarf)
    add_box("as_tail1", (0.12, 0.34, 0.04), (0.08, 0.28, 0.42), rot=(-0.45, 0, -0.25), mat=m_scarf, bevel=0.01)


def acc_shinobi_ruptura():
    m_mag = make_mat("sh_mag", 0xEC4899, roughness=0.14, emission_hex=0xF43F5E, emission_strength=3.0)
    m_cyn = make_mat("sh_cyn", 0x22D3EE, roughness=0.14, emission_hex=0x06B6D4, emission_strength=3.0)
    add_box("sh_visor", (0.28, 0.06, 0.055), (0, -0.22, 0.75), mat=m_mag, bevel=0.01)
    add_torus("sh_halo", 0.28, 0.018, (0, 0.20, 0.78), segs=8, mat=m_mag, gap_every=4)
    for i, (px, py, pz, m) in enumerate([(-0.36, 0.12, 0.86, m_cyn), (0.38, 0.10, 0.72, m_mag), (0.30, 0.24, 0.48, m_cyn)]):
        add_box(f"sh_pix_{i}", (0.065, 0.065, 0.065), (px, py, pz), rot=(0.4 * i, 0.5, 0.3), mat=m, bevel=0.005)


def acc_cleric():
    m_gold = make_mat("cl_gold", 0xF59E0B, roughness=0.24, metallic=0.90)
    m_mint = make_mat("cl_mint", 0x34D399, roughness=0.14, emission_hex=0x10B981, emission_strength=2.8)
    add_torus("cl_halo", 0.26, 0.018, (0, 0.16, 0.82), mat=m_gold)
    add_gem("cl_gem", (0, -0.23, 0.88), (0.04, 0.025, 0.06), mat=m_mint)


def acc_bard():
    m_hat = make_mat("bd_hat", 0xDB2777, roughness=0.48)
    m_gold = make_mat("bd_gold", 0xF59E0B, roughness=0.26, metallic=0.86)
    m_glow = make_mat("bd_glow", 0xFDE047, roughness=0.14, emission_hex=0xFACC15, emission_strength=2.8)
    m_wood = make_mat("bd_wood", 0xB45309, roughness=0.55)
    # Cavalier feathered hat sitting on chibi head
    add_cyl("bd_brim", 0.34, 0.32, 0.04, (0, 0.0, 0.90), rot=(0.08, 0.10, 0), verts=14, mat=m_hat)
    add_cyl("bd_crown", 0.18, 0.15, 0.16, (0.01, 0.0, 0.99), rot=(0.08, 0.10, 0), verts=12, mat=m_hat)
    add_box("bd_feather", (0.04, 0.08, 0.26), (0.20, 0.04, 1.06), rot=(0.2, -0.45, 0), mat=m_glow, bevel=0.01)
    # Cute chibi lute across front
    add_gem("bd_lute", (-0.04, -0.22, 0.36), (0.14, 0.06, 0.16), (0, -0.4, 0), mat=m_wood)
    add_cyl("bd_neck", 0.024, 0.020, 0.30, (0.12, -0.22, 0.48), rot=(0, 0.85, 0), mat=m_gold)
    for i, (nx, ny, nz) in enumerate([(-0.36, -0.05, 0.86), (0.38, -0.05, 0.94)]):
        add_gem(f"bd_note_{i}", (nx, ny, nz), (0.045, 0.025, 0.065), mat=m_glow)


def acc_druid():
    m_wood = make_mat("dr_wood", 0x5C3A21, roughness=0.75)
    m_glow = make_mat("dr_glow", 0x4ADE80, roughness=0.14, emission_hex=0x10B981, emission_strength=2.6)
    for sx in (-1, 1):
        add_tube(f"antler_{sx}", [(sx * 0.16, 0.0, 0.88), (sx * 0.30, 0.02, 1.00), (sx * 0.38, 0.04, 1.16)], [0.032, 0.024, 0.008], mat=m_wood)
        add_tube(f"antler_b_{sx}", [(sx * 0.30, 0.02, 1.00), (sx * 0.24, -0.06, 1.14)], [0.020, 0.008], mat=m_wood)
    add_gem("dr_orb", (0.32, -0.22, 0.48), (0.055, 0.055, 0.085), mat=m_glow)


def acc_ice_mage():
    m_ice = make_mat("ic_ice", 0x67E8F9, roughness=0.12, emission_hex=0x06B6D4, emission_strength=2.8)
    m_silv = make_mat("ic_silv", 0xBAE6FD, roughness=0.22, metallic=0.75)
    add_torus("ic_band", 0.24, 0.018, (0, 0.0, 0.88), rot=(0, 0, 0), mat=m_silv)
    for k in range(5):
        a = -math.pi * 0.80 + k * (math.pi * 0.60 / 4)
        add_gem(f"ic_spk_{k}", (math.cos(a) * 0.23, math.sin(a) * 0.23, 0.98 + (0.04 if k == 2 else 0)), (0.028, 0.022, 0.10 if k == 2 else 0.07), mat=m_ice)
    for sx in (-1, 1):
        add_gem(f"ic_float_{sx}", (sx * 0.38, 0.10, 0.72), (0.04, 0.03, 0.12), mat=m_ice)


def acc_electric_mage():
    m_gold = make_mat("el_gold", 0xD97706, roughness=0.25, metallic=0.88)
    m_bolt = make_mat("el_bolt", 0xFDE047, roughness=0.12, emission_hex=0xEAB308, emission_strength=3.0)
    add_torus("el_band", 0.24, 0.016, (0, 0.0, 0.88), rot=(0, 0, 0), mat=m_gold)
    add_torus("el_halo", 0.30, 0.016, (0, 0.18, 0.76), segs=6, mat=m_bolt, gap_every=3)
    for sx in (-1, 1):
        add_gem(f"el_fin_{sx}", (sx * 0.28, 0.0, 0.94), (0.04, 0.02, 0.12), (0, sx * -0.5, 0), mat=m_bolt)


def acc_wind_mage():
    m_wind = make_mat("wd_wind", 0x5EEAD4, roughness=0.14, emission_hex=0x14B8A6, emission_strength=2.6)
    add_torus("wd_ring1", 0.32, 0.018, (0, 0.0, 0.08), rot=(0.1, -0.08, 0), segs=12, mat=m_wind, gap_every=6)
    add_torus("wd_ring2", 0.36, 0.015, (0, 0.0, 0.42), rot=(-0.12, 0.15, 0.5), segs=12, mat=m_wind, gap_every=6)


def acc_rune_mage():
    m_gold = make_mat("rn_gold", 0xF59E0B, roughness=0.25, metallic=0.88)
    m_blue = make_mat("rn_blue", 0x60A5FA, roughness=0.12, emission_hex=0x3B82F6, emission_strength=3.0)
    m_dark = make_mat("rn_dark", 0x1E293B, roughness=0.45, metallic=0.45)
    add_torus("rn_halo", 0.30, 0.016, (0, 0.18, 0.72), segs=8, mat=m_gold)
    for sx in (-1, 1):
        add_box(f"rn_tab_{sx}", (0.09, 0.04, 0.20), (sx * 0.40, 0.12, 0.72), mat=m_dark, bevel=0.008)
        add_gem(f"rn_gem_{sx}", (sx * 0.40, 0.09, 0.72), (0.03, 0.018, 0.065), mat=m_blue)


def acc_omnimage():
    m_gold = make_mat("om_gold", 0xF59E0B, roughness=0.22, metallic=0.90)
    m_fire = make_mat("om_fire", 0xFF5722, roughness=0.10, emission_hex=0xFF5722, emission_strength=3.0)
    m_ice  = make_mat("om_ice",  0x38BDF8, roughness=0.10, emission_hex=0x06B6D4, emission_strength=3.0)
    m_wind = make_mat("om_wind", 0x2DD4BF, roughness=0.10, emission_hex=0x14B8A6, emission_strength=3.0)
    m_volt = make_mat("om_volt", 0xFDE047, roughness=0.10, emission_hex=0xEAB308, emission_strength=3.0)
    add_torus("om_crown", 0.24, 0.018, (0, 0.0, 0.88), rot=(0, 0, 0), mat=m_gold)
    add_torus("om_halo", 0.38, 0.020, (0, 0.20, 0.76), segs=12, mat=m_gold)
    for i, (ex, ez, em) in enumerate([(-0.38, 0.90, m_fire), (0.38, 0.90, m_ice), (-0.36, 0.58, m_volt), (0.36, 0.58, m_wind)]):
        add_gem(f"om_el_{i}", (ex, 0.18, ez), (0.06, 0.05, 0.10), mat=em)


def acc_cartomante():
    m_gold = make_mat("ct_gold", 0xF59E0B, roughness=0.25, metallic=0.88)
    m_glow = make_mat("ct_glow", 0xC4B5FD, roughness=0.12, emission_hex=0x8B5CF6, emission_strength=2.8)
    m_card = make_mat("ct_card", 0xFEF3C7, roughness=0.35)
    for k in range(5):
        a = -0.90 + k * (1.80 / 4)
        cx = math.sin(a) * 0.42
        cy = -0.18 - math.cos(a) * 0.22
        cz = 0.36 + math.cos(a) * 0.09
        add_box(f"ct_b_{k}", (0.095, 0.016, 0.145), (cx, cy, cz), rot=(0.12, 0, -a * 0.7), mat=m_gold, bevel=0.004)
        add_box(f"ct_f_{k}", (0.072, 0.020, 0.115), (cx, cy, cz), rot=(0.12, 0, -a * 0.7), mat=m_glow if k % 2 == 0 else m_card, bevel=0.002)


def acc_invocador():
    m_gold = make_mat("in_gold", 0xF59E0B, roughness=0.25, metallic=0.88)
    m_ast  = make_mat("in_ast",  0x34D399, roughness=0.12, emission_hex=0x10B981, emission_strength=3.0)
    add_torus("in_ring", 0.20, 0.016, (0.36, 0.14, 0.82), rot=(math.pi * 0.5, 0, -0.35), segs=8, mat=m_gold)
    add_gem("in_wolf", (0.36, 0.10, 0.82), (0.09, 0.12, 0.09), mat=m_ast)
    for sx in (-1, 1):
        add_gem(f"in_ear_{sx}", (0.36 + sx * 0.06, 0.12, 0.93), (0.025, 0.02, 0.06), mat=m_ast)


def acc_alquimista():
    m_brass = make_mat("al_brass", 0xF59E0B, roughness=0.26, metallic=0.88)
    m_dark  = make_mat("al_dark",  0x451A03, roughness=0.70)
    m_green = make_mat("al_green", 0xA3E635, roughness=0.12, emission_hex=0x84CC16, emission_strength=2.8)
    m_red   = make_mat("al_red",   0xFB7185, roughness=0.14, emission_hex=0xF43F5E, emission_strength=2.6)
    # Brass goggles on chibi forehead
    for sx in (-1, 1):
        add_torus(f"al_gog_{sx}", 0.065, 0.018, (sx * 0.09, -0.24, 0.82), mat=m_brass)
        add_gem(f"al_len_{sx}", (sx * 0.09, -0.25, 0.82), (0.045, 0.015, 0.045), mat=m_green)
    # Dual potion tank backpack (+Y)
    add_box("al_pack", (0.28, 0.10, 0.28), (0, 0.20, 0.42), mat=m_dark, bevel=0.015)
    for sx, m in ((-1, m_green), (1, m_red)):
        add_cyl(f"al_tank_{sx}", 0.065, 0.065, 0.26, (sx * 0.085, 0.26, 0.44), mat=m)
        add_cyl(f"al_cap_{sx}", 0.072, 0.072, 0.04, (sx * 0.085, 0.26, 0.58), mat=m_brass)


def acc_dancarina_tempo():
    m_gold = make_mat("dt_gold", 0xF59E0B, roughness=0.22, metallic=0.90)
    m_red  = make_mat("dt_red",  0xFB7185, roughness=0.12, emission_hex=0xEF4444, emission_strength=3.0)
    m_past = make_mat("dt_past", 0xA78BFA, roughness=0.12, emission_hex=0x7C3AED, emission_strength=2.8)
    add_torus("dt_clock", 0.36, 0.020, (0, 0.20, 0.72), segs=12, mat=m_gold)
    add_box("dt_h1", (0.028, 0.022, 0.28), (0, 0.20, 0.84), rot=(0, 0.35, 0), mat=m_gold, bevel=0.004)
    add_box("dt_h2", (0.028, 0.022, 0.20), (0.08, 0.20, 0.74), rot=(0, 1.45, 0), mat=m_gold, bevel=0.004)
    # Twin glowing Future (Red) & Past (Violet) rapiers flanking hands
    add_cyl("dt_rap_R", 0.018, 0.004, 0.56, (-0.36, -0.22, 0.60), rot=(0.65, -0.35, 0), mat=m_red)
    add_cyl("dt_rap_L", 0.018, 0.004, 0.56, (0.36, -0.22, 0.60), rot=(0.65, 0.35, 0), mat=m_past)


def acc_xama():
    m_teal = make_mat("xm_teal", 0x2DD4BF, roughness=0.14, emission_hex=0x14B8A6, emission_strength=2.8)
    m_red  = make_mat("xm_red",  0xDC2626, roughness=0.50)
    m_bone = make_mat("xm_bone", 0xFEF3C7, roughness=0.50)
    # Feathered tribal crown on chibi head + floating spirit ring
    add_torus("xm_band", 0.24, 0.022, (0, 0.0, 0.88), rot=(0, 0, 0), mat=m_bone)
    for k in range(5):
        a = -0.85 + k * (1.70 / 4)
        add_gem(f"xm_f_{k}", (math.sin(a) * 0.26, 0.02, 0.98 + math.cos(a) * 0.14), (0.035, 0.016, 0.13), (0, a, 0), mat=m_red if k % 2 == 0 else m_teal)
    add_torus("xm_halo", 0.28, 0.016, (0, 0.18, 0.72), segs=8, mat=m_teal)


def acc_artifice():
    m_steel = make_mat("ar_steel", 0x475569, roughness=0.30, metallic=0.85)
    m_brass = make_mat("ar_brass", 0xF59E0B, roughness=0.25, metallic=0.90)
    m_cyan  = make_mat("ar_cyan",  0x38BDF8, roughness=0.10, emission_hex=0x0EA5E9, emission_strength=3.0)
    # Glowing arcane tech visor on chibi face
    add_box("ar_visor", (0.32, 0.08, 0.08), (0, -0.24, 0.72), mat=m_brass, bevel=0.012)
    add_box("ar_lens",  (0.26, 0.04, 0.05), (0, -0.27, 0.72), mat=m_cyan, bevel=0.006)
    # Gear backpack + hovering mini turret-drone!
    add_box("ar_pack", (0.28, 0.14, 0.28), (0, 0.20, 0.42), mat=m_steel, bevel=0.015)
    add_torus("ar_gear", 0.12, 0.020, (0, 0.28, 0.44), segs=8, mat=m_brass)
    add_gem("ar_drone", (0.40, 0.0, 0.88), (0.09, 0.09, 0.09), mat=m_steel)
    add_torus("ar_dring", 0.13, 0.014, (0.40, 0.0, 0.88), rot=(0.2, 0.2, 0), segs=8, mat=m_brass)
    add_gem("ar_deye", (0.40, -0.09, 0.88), (0.035, 0.02, 0.035), mat=m_cyan)


def acc_canhoneiro():
    m_iron  = make_mat("cn_iron",  0x1E293B, roughness=0.34, metallic=0.85)
    m_brass = make_mat("cn_brass", 0xF59E0B, roughness=0.25, metallic=0.90)
    m_wood  = make_mat("cn_wood",  0x78350F, roughness=0.75)
    m_glow  = make_mat("cn_glow",  0xFB923C, roughness=0.12, emission_hex=0xFF5722, emission_strength=3.0)
    # Chunky brass-banded shoulder hand-cannon (-X side)
    add_cyl("cn_barrel", 0.12, 0.15, 0.62, (-0.30, -0.14, 0.56), rot=(1.50, 0, 0), verts=10, mat=m_iron)
    add_torus("cn_band1", 0.145, 0.022, (-0.30, -0.40, 0.58), mat=m_brass)
    add_torus("cn_band2", 0.132, 0.020, (-0.30, 0.06, 0.54), mat=m_brass)
    add_gem("cn_muzzle", (-0.30, -0.46, 0.58), (0.07, 0.025, 0.07), mat=m_glow)
    # Oak gunpowder barrel at side (+X) with lit fuse!
    add_cyl("cn_keg", 0.12, 0.12, 0.26, (0.34, -0.12, 0.30), verts=10, mat=m_wood)
    add_torus("cn_keg_r1", 0.125, 0.014, (0.34, -0.12, 0.24), rot=(0, 0, 0), mat=m_brass)
    add_torus("cn_keg_r2", 0.125, 0.014, (0.34, -0.12, 0.36), rot=(0, 0, 0), mat=m_brass)
    add_gem("cn_fuse", (0.34, -0.12, 0.46), (0.04, 0.04, 0.055), mat=m_glow)


# =============================================================================
# 24 REMAINING HERO CLASSES (warrior, mage, archer, ceifador, necromancer kept!)
# =============================================================================
HERO_SPECS = [
    ("paladin",          "knight",       ("1H_Sword", "Rectangle_Shield"), (),                   "Blocking",          dict(tint_rgb=(1.0, 0.92, 0.62), val_mult=1.22), acc_paladin, 1.05),
    ("berserker",        "barbarian",    ("2H_Axe",),                      (),                   "2H_Melee_Idle",     dict(tint_rgb=(1.0, 0.52, 0.48), sat_mult=1.18), acc_berserker, 1.08),
    ("lancer",           "knight",       (),                               ("Knight_Cape",),     "2H_Melee_Idle",     dict(tint_rgb=(0.52, 0.85, 1.0), val_mult=1.08), acc_lancer, 1.05),
    ("cavaleiro",        "knight",       ("Round_Shield",),                (),                   "Idle",              dict(tint_rgb=(0.48, 0.68, 1.0), sat_mult=1.20), acc_cavaleiro, 0.92),
    ("void_executioner", "knight",       ("2H_Sword",),                    (),                   "2H_Melee_Idle",     dict(tint_rgb=(0.62, 0.38, 0.95), val_mult=0.68), acc_void_executioner, 1.05),
    ("arcane_knight",    "knight",       ("2H_Sword",),                    ("Knight_Helmet",),   "Idle",              dict(tint_rgb=(0.45, 0.92, 1.0), val_mult=1.12), acc_arcane_knight, 1.05),
    ("sniper",           "rogue_hooded", ("2H_Crossbow",),                 (),                   "2H_Ranged_Aiming",  dict(tint_rgb=(0.38, 0.82, 0.65), val_mult=0.82), acc_sniper, 1.05),
    ("assassin",         "rogue_hooded", ("Knife", "Knife_Offhand"),       (),                   "Idle",              dict(tint_rgb=(0.55, 0.32, 0.38), val_mult=0.68), acc_assassin, 1.05),
    ("shinobi_ruptura",  "rogue_hooded", ("Knife", "Knife_Offhand"),       (),                   "2H_Melee_Idle",     dict(tint_rgb=(0.42, 0.32, 0.65), val_mult=0.65), acc_shinobi_ruptura, 1.05),
    ("cleric",           "mage",         ("2H_Staff", "Spellbook"),        ("Mage_Hat",),        "Spellcast_Raise",   dict(tint_rgb=(0.78, 1.0, 0.88), sat_mult=0.55, val_mult=1.28), acc_cleric, 1.05),
    ("bard",             "rogue",        (),                               (),                   "Cheer",             dict(tint_rgb=(1.0, 0.45, 0.78), sat_mult=1.25), acc_bard, 1.05),
    ("druid",            "mage",         ("2H_Staff",),                    ("Mage_Hat",),        "Idle",              dict(tint_rgb=(0.42, 0.92, 0.55), sat_mult=1.18), acc_druid, 1.05),
    ("ice_mage",         "mage",         ("2H_Staff",),                    ("Mage_Hat",),        "Spellcast_Long",    dict(tint_rgb=(0.58, 0.92, 1.0), val_mult=1.18), acc_ice_mage, 1.05),
    ("electric_mage",    "mage",         ("1H_Wand",),                     ("Mage_Hat",),        "Spellcast_Raise",   dict(tint_rgb=(1.0, 0.90, 0.38), sat_mult=1.25), acc_electric_mage, 1.05),
    ("wind_mage",        "mage",         ("1H_Wand", "Spellbook_open"),    ("Mage_Hat",),        "Spellcast_Long",    dict(tint_rgb=(0.48, 1.0, 0.88), val_mult=1.15), acc_wind_mage, 1.05),
    ("rune_mage",        "mage",         ("2H_Staff", "Spellbook_open"),   (),                   "Spellcast_Raise",   dict(tint_rgb=(0.45, 0.68, 1.0), sat_mult=1.22), acc_rune_mage, 1.05),
    ("omnimage",         "mage",         ("2H_Staff", "Spellbook_open"),   ("Mage_Hat",),        "Spellcast_Raise",   dict(tint_rgb=(0.95, 0.48, 1.0), val_mult=1.12), acc_omnimage, 1.05),
    ("cartomante",       "mage",         (),                               (),                   "Spellcast_Long",    dict(tint_rgb=(0.68, 0.42, 1.0), sat_mult=1.22), acc_cartomante, 1.05),
    ("invocador",        "mage",         ("1H_Wand", "Spellbook_open"),    ("Mage_Hat",),        "Spellcast_Raise",   dict(tint_rgb=(0.38, 0.88, 0.68), sat_mult=1.18), acc_invocador, 1.05),
    ("alquimista",       "rogue",        ("Throwable",),                   ("Rogue_Cape",),      "Idle",              dict(tint_rgb=(1.0, 0.72, 0.38), sat_mult=1.18), acc_alquimista, 1.05),
    ("dancarina_tempo",  "rogue",        ("Knife", "Knife_Offhand"),       (),                   "Cheer",             dict(tint_rgb=(0.95, 0.35, 0.42), sat_mult=1.22), acc_dancarina_tempo, 1.05),
    ("xama",             "barbarian",    ("1H_Axe",),                      ("Barbarian_Hat",),   "Spellcast_Raise",   dict(tint_rgb=(0.38, 0.92, 0.85), sat_mult=1.18), acc_xama, 1.05),
    ("artifice",         "rogue",        ("1H_Crossbow",),                 ("Rogue_Cape",),      "Idle",              dict(tint_rgb=(0.42, 0.78, 1.0), sat_mult=1.20), acc_artifice, 1.05),
    ("canhoneiro",       "barbarian",    (),                               ("Barbarian_Cape",),  "Idle",              dict(tint_rgb=(0.95, 0.38, 0.35), sat_mult=1.18), acc_canhoneiro, 1.05),
]


def main():
    for key, base, weps, hide, pose, tint, extra_fn, th in HERO_SPECS:
        build_chibi_hero(key, base, keep_weapons=weps, hide_parts=hide, pose=pose, tint=tint, extra_fn=extra_fn, target_h=th)
    print(f"=== Upgraded all {len(HERO_SPECS)} remaining hero classes to KayKit CC0 Chibi style! ===")


if __name__ == "__main__":
    main()
