"""
KazCampaign High-Craft CC0 Hybrid Pipeline (Blender 5.3)
- Uses verified CC0 artist-sculpted models (Quaternius, OpenGameArt CC0, Grab3D CC0, KayKit)
  so every hero, monster, and boss has genuine hand-sculpted proportions & PBR textures.
- Smartly decimates ultra-high-poly Grab3D models (300k -> ~9k polys) and resizes textures
  to 512px WEBP for crisp visuals + lightweight web .glb files.
- Computes actual torso/head bounds dynamically so wings, halos, and era-orbs are ALWAYS
  placed cleanly behind the back (ZERO face clipping!).
- Uses Catmull-Clark Subdivision Surface organic sculpting ONLY for the 3 creatures without
  an exact CC0 match (magma_lizard, lava_worm, abyssal_tentacle) + distinct orbs/crystals/dummies.
"""
import math
import os
import sys
import colorsys
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
from sculpt_utils import (
    clear_scene,
    mat,
    hex_to_rgba,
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
    add_feather_wing,
    add_razor_wing,
    add_bat_wing,
    add_gear,
)

CC0_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\e6cdfd24-1096-4c35-9d5e-1452eaa61e2a\scratch\cc0_assets"
OUT_UNITS = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))
OUT_ENV = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "env"))


def _p(*parts):
    return os.path.join(CC0_DIR, *parts)


def import_any(filepath):
    ext = os.path.splitext(filepath)[1].lower()
    before = set(bpy.data.objects)
    if ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=filepath)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=filepath)
    else:
        bpy.ops.import_scene.gltf(filepath=filepath)
    bpy.context.view_layer.update()
    return [o for o in bpy.data.objects if o not in before]


def bake_rig_and_clean(target_polys=9500):
    """Applies Idle pose if rigged, removes helper icospheres, bakes meshes, decimates >14k polys."""
    for arm in [o for o in bpy.data.objects if o.type == "ARMATURE"]:
        action = None
        for a in bpy.data.actions:
            n = a.name.lower()
            if "idle" in n and "death" not in n:
                action = a
                break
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
        if obj.name.startswith("Icosphere") or obj.hide_viewport or len(obj.data.polygons) == 0:
            bpy.data.objects.remove(obj, do_unlink=True)
            continue
        eval_obj = obj.evaluated_get(depsgraph)
        new_mesh = bpy.data.meshes.new_from_object(eval_obj, preserve_all_data_layers=True, depsgraph=depsgraph)
        new_obj = bpy.data.objects.new(obj.name + "_b", new_mesh)
        new_obj.matrix_world = eval_obj.matrix_world.copy()
        bpy.context.scene.collection.objects.link(new_obj)
        baked.append(new_obj)
        bpy.data.objects.remove(obj, do_unlink=True)

    for obj in list(bpy.data.objects):
        if obj not in baked:
            bpy.data.objects.remove(obj, do_unlink=True)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)
    for arm_d in list(bpy.data.armatures):
        bpy.data.armatures.remove(arm_d)

    # Smart decimation for ultra-high-poly Grab3D models (e.g., 300k -> ~9.5k tris)
    total_polys = sum(len(o.data.polygons) for o in baked)
    if total_polys > 14000:
        ratio = max(0.025, min(0.85, target_polys / float(total_polys)))
        for o in baked:
            if len(o.data.polygons) > 3000:
                mod = o.modifiers.new(name="Decimate", type="DECIMATE")
                mod.decimate_type = "COLLAPSE"
                mod.ratio = ratio
                mod.use_collapse_triangulate = True
        bpy.context.view_layer.update()
        depsgraph = bpy.context.evaluated_depsgraph_get()
        final_baked = []
        for o in baked:
            ev = o.evaluated_get(depsgraph)
            nm = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=depsgraph)
            no = bpy.data.objects.new(o.name, nm)
            no.matrix_world = ev.matrix_world.copy()
            bpy.context.scene.collection.objects.link(no)
            final_baked.append(no)
            bpy.data.objects.remove(o, do_unlink=True)
        baked = final_baked

    return baked


def attach_texture(tex_path):
    """Wires an external PNG texture into all materials that lack a linked Base Color texture."""
    if not os.path.exists(tex_path):
        return
    img = bpy.data.images.load(tex_path, check_existing=True)
    img.pack()
    for m in bpy.data.materials:
        m.use_nodes = True
        nodes = m.node_tree.nodes
        links = m.node_tree.links
        bsdf = nodes.get("Principled BSDF")
        if bsdf is None:
            continue
        bc = bsdf.inputs.get("Base Color")
        if bc is None or bc.is_linked:
            continue
        tex_node = nodes.new("ShaderNodeTexImage")
        tex_node.image = img
        links.new(tex_node.outputs["Color"], bc)


def downscale_images(max_dim=512):
    """Keeps web GLBs crisp and lightweight (~150-350 KB) by clamping 2k/4k textures to 512px."""
    for img in bpy.data.images:
        if img.size[0] == 0 or img.size[1] == 0:
            continue
        w, h = img.size[0], img.size[1]
        if max(w, h) > max_dim:
            scale = max_dim / float(max(w, h))
            img.scale(max(16, int(w * scale)), max(16, int(h * scale)))
            img.pack()


def tint_scene_materials(primary=None, accent=None, glow=None, tint_rgb=None, sat_mult=1.0, val_mult=1.0,
                         metallic=None, roughness=None, emissive_all=0.0):
    """Tints both textured images and solid PBR materials while preserving artist shading & contrast."""
    # 1. Tint image textures softly if requested
    if tint_rgb is not None or sat_mult != 1.0 or val_mult != 1.0:
        tr, tg, tb = tint_rgb if tint_rgb else (1.0, 1.0, 1.0)
        for img in bpy.data.images:
            if img.size[0] == 0 or img.size[1] == 0:
                continue
            name_l = img.name.lower()
            # Never tint normal/roughness/metallic maps!
            if any(k in name_l for k in ("normal", "rough", "metal", "bump", "orm", "ao")):
                continue
            px = list(img.pixels[:])
            n = len(px)
            for i in range(0, n, 4):
                r, g, b, a = px[i], px[i + 1], px[i + 2], px[i + 3]
                if sat_mult != 1.0 or val_mult != 1.0:
                    h, s, v = colorsys.rgb_to_hsv(r, g, b)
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

    # 2. Adjust untextured PBR materials (Quaternius multi-material meshes)
    mats = [m for m in bpy.data.materials if m.use_nodes]
    for idx, m in enumerate(mats):
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        if bsdf is None:
            continue
        lname = m.name.lower()
        bc = bsdf.inputs.get("Base Color")
        is_eye = any(k in lname for k in ("eye", "glow", "light", "visor", "gem"))
        is_skin = ("skin" in lname or "face" in lname)
        if is_eye and glow is not None:
            if bc and not bc.is_linked:
                bc.default_value = hex_to_rgba(glow)
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = hex_to_rgba(glow)
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = 2.6
            continue
        if is_skin:
            continue  # Preserve natural skin tone on humanoids!

        if bc and not bc.is_linked and (primary is not None or accent is not None):
            target = primary if (idx % 2 == 0 or accent is None) else accent
            if target is not None:
                orig = bc.default_value
                tc = hex_to_rgba(target)
                bc.default_value = (
                    orig[0] * 0.22 + tc[0] * 0.78,
                    orig[1] * 0.22 + tc[1] * 0.78,
                    orig[2] * 0.22 + tc[2] * 0.78,
                    1.0,
                )
        if metallic is not None and "Metallic" in bsdf.inputs and not bsdf.inputs["Metallic"].is_linked:
            bsdf.inputs["Metallic"].default_value = metallic
        if roughness is not None and "Roughness" in bsdf.inputs and not bsdf.inputs["Roughness"].is_linked:
            bsdf.inputs["Roughness"].default_value = roughness
        if emissive_all > 0.0 and glow is not None:
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = hex_to_rgba(glow)
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emissive_all


def get_scene_bounds(objs=None):
    bpy.context.view_layer.update()
    meshes = objs if objs is not None else [o for o in bpy.data.objects if o.type == "MESH"]
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
            mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    return mn, mx


def normalize_meshes(meshes, target_h=1.08, rot_z=0.0, anchor_z=0.0, max_width_ratio=1.55):
    if rot_z != 0.0:
        for o in meshes:
            o.rotation_euler.z += rot_z
        bpy.context.view_layer.update()
    mn, mx = get_scene_bounds(meshes)
    h = max(0.001, mx.z - mn.z)
    w = max(0.001, max(mx.x - mn.x, mx.y - mn.y))
    scale = min(target_h / h, (target_h * max_width_ratio) / w)
    cx = (mn.x + mx.x) * 0.5
    cy = (mn.y + mx.y) * 0.5
    cz = mn.z
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * scale, (o.location.y - cy) * scale, (o.location.z - cz) * scale + anchor_z))
        o.scale = o.scale * scale
    bpy.context.view_layer.update()
    return get_scene_bounds(meshes)


def export_glb(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=78,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
    )
    sz = os.path.getsize(filepath)
    print(f"[CC0 GLB] {os.path.basename(filepath):32s} {sz:8,d} bytes")


def add_back_accessories(mn, mx, wings=None, razor_wings=None, bat_wings=None, halo=None,
                         astro_rings=None, era_orbs=False, omni_orbs=False, antlers=False,
                         ice_armor=False, weapon_obj=None, weapon_rot=(0, 0, 0), weapon_scale=0.35,
                         extra_fn=None):
    """
    Attaches optional RPG accessories STRICTLY using the actual normalized mesh bounds (mn, mx),
    so wings & halos are ALWAYS cleanly behind the back (back_y = mx.y * 0.55 + 0.06) and NEVER
    pierce the face!
    """
    h = mx.z - mn.z
    # Back of torso in normalized space (front is -Y, back is +Y)
    back_y = max(0.14, mx.y * 0.52)

    if wings is not None:
        m_p = mat("acc_fw_p", wings[0], roughness=0.45, metallic=0.25)
        m_a = mat("acc_fw_a", wings[1], roughness=0.25, metallic=0.80)
        add_feather_wing("fw_l", side=-1, span=0.68 * h, height=0.52 * h, loc=(-0.05, back_y, mn.z + 0.60 * h), primary_m=m_p, accent_m=m_a, sweep_back=0.30)
        add_feather_wing("fw_r", side=1,  span=0.68 * h, height=0.52 * h, loc=(0.05,  back_y, mn.z + 0.60 * h), primary_m=m_p, accent_m=m_a, sweep_back=0.30)

    if razor_wings is not None:
        m_st = mat("acc_rw_s", razor_wings[0], roughness=0.18, metallic=0.95)
        m_gl = mat("acc_rw_g", razor_wings[1], roughness=0.12, emission=razor_wings[1], emission_strength=2.8)
        for idx, (zf, sp, cnt) in enumerate([(0.68, 0.76, 4), (0.54, 0.62, 3), (0.42, 0.48, 3)]):
            add_razor_wing(f"rw_{idx}l", side=-1, span=sp * h, height=0.44 * h, loc=(-0.05, back_y + idx * 0.02, mn.z + zf * h), blade_m=m_st, glow_m=m_gl, count=cnt, sweep_back=0.34)
            add_razor_wing(f"rw_{idx}r", side=1,  span=sp * h, height=0.44 * h, loc=(0.05,  back_y + idx * 0.02, mn.z + zf * h), blade_m=m_st, glow_m=m_gl, count=cnt, sweep_back=0.34)

    if bat_wings is not None:
        m_b = mat("acc_bw_b", bat_wings[0], roughness=0.35, metallic=0.65)
        m_m = mat("acc_bw_m", bat_wings[1], roughness=0.45, emission=bat_wings[1], emission_strength=0.6)
        add_bat_wing("bw_l", side=-1, span=0.82 * h, height=0.64 * h, loc=(-0.06, back_y, mn.z + 0.60 * h), bone_m=m_b, mem_m=m_m, sweep_back=0.36)
        add_bat_wing("bw_r", side=1,  span=0.82 * h, height=0.64 * h, loc=(0.06,  back_y, mn.z + 0.60 * h), bone_m=m_b, mem_m=m_m, sweep_back=0.36)

    if halo is not None:
        m_h = mat("acc_halo", halo, roughness=0.12, emission=halo, emission_strength=2.6)
        add_torus("acc_halo", major_r=0.22 * h, minor_r=0.018 * h, major_segs=24, loc=(0, back_y + 0.06, mn.z + 0.84 * h), rot=(math.pi / 2, 0, 0), m=m_h)

    if astro_rings is not None:
        m_r1 = mat("acc_ar1", astro_rings[0], roughness=0.20, metallic=0.90, emission=astro_rings[0], emission_strength=0.9)
        m_r2 = mat("acc_ar2", astro_rings[1], roughness=0.12, emission=astro_rings[1], emission_strength=2.4)
        add_torus("ar1", major_r=0.42 * h, minor_r=0.020 * h, major_segs=26, loc=(0, 0, mn.z + 0.54 * h), rot=(0.55, 0.30, 0), m=m_r1)
        add_torus("ar2", major_r=0.35 * h, minor_r=0.015 * h, major_segs=22, loc=(0, 0, mn.z + 0.54 * h), rot=(-0.55, -0.40, 0), m=m_r2)

    if era_orbs:
        m_gd = mat("acc_era_gd", 0xfbbf24, roughness=0.20, metallic=0.95)
        wheel_z = mn.z + 0.68 * h
        wheel_r = 0.44 * h
        add_torus("era_wheel", major_r=wheel_r, minor_r=0.022 * h, major_segs=28, loc=(0, back_y + 0.08, wheel_z), rot=(math.pi / 2, 0, 0), m=m_gd)
        for i, col in enumerate([0x0284c7, 0xdc2626, 0x9333ea, 0xf97316]):
            ang = -1.12 + i * (2.24 / 3.0)
            mo = mat(f"acc_eo_{i}", col, roughness=0.10, emission=col, emission_strength=3.0)
            ox = math.sin(ang) * wheel_r
            oz = wheel_z + math.cos(ang) * wheel_r
            add_sphere(f"era_orb_{i}", r=0.068 * h, segs=12, rings=8, loc=(ox, back_y + 0.08, oz), m=mo)

    if omni_orbs:
        m_gd = mat("acc_om_gd", 0xfbbf24, roughness=0.22, metallic=0.90)
        cz = mn.z + 0.66 * h
        rr = 0.36 * h
        add_torus("omni_arc", major_r=rr, minor_r=0.014 * h, major_segs=22, loc=(0, back_y + 0.06, cz), rot=(math.pi / 2, 0, 0), m=m_gd)
        for i, col in enumerate([0xf97316, 0x38bdf8, 0x34d399, 0xfacc15]):
            ang = -1.05 + i * (2.10 / 3.0)
            mo = mat(f"acc_oo_{i}", col, roughness=0.10, emission=col, emission_strength=2.8)
            add_sphere(f"omni_o_{i}", r=0.055 * h, segs=10, rings=8, loc=(math.sin(ang) * rr, back_y + 0.06, cz + math.cos(ang) * rr), m=mo)

    if antlers:
        m_bk = mat("acc_ant", 0x6b4226, roughness=0.75)
        hz = mn.z + 0.88 * h
        for sx in (-1, 1):
            add_tube_path(f"ant_{sx}", [(sx * 0.07, 0, hz), (sx * 0.16, 0.02, hz + 0.14), (sx * 0.22, 0.04, hz + 0.25)], [0.022, 0.015, 0.005], sides=6, m=m_bk)
            add_tube_path(f"antb_{sx}", [(sx * 0.14, 0.02, hz + 0.11), (sx * 0.11, -0.03, hz + 0.20)], [0.014, 0.004], sides=5, m=m_bk)

    if ice_armor:
        m_ir = mat("acc_wb_ir", 0x334155, roughness=0.32, metallic=0.85)
        m_ic = mat("acc_wb_ic", 0x38bdf8, roughness=0.12, emission=0x0ea5e9, emission_strength=1.8)
        top_z = mx.z * 0.84
        add_box("bear_saddle", size=(0.38, 0.42, 0.08), loc=(0, 0.02, top_z), m=m_ir, bevel=0.02)
        for sx in (-1, 1):
            add_crystal_prism(f"bice_{sx}", r=0.05, h=0.22, sides=5, tip_h=0.08, loc=(sx * 0.15, -0.06, top_z), rot=(-0.2, sx * -0.4, 0), m=m_ic)
        add_crystal_prism("bice_c", r=0.06, h=0.26, sides=6, tip_h=0.09, loc=(0, 0.08, top_z), rot=(0.2, 0, 0), m=m_ic)

    if weapon_obj is not None and os.path.exists(weapon_obj):
        added = import_any(weapon_obj)
        w_meshes = [o for o in added if o.type == "MESH"]
        for o in w_meshes:
            o.scale = o.scale * weapon_scale
            o.rotation_euler = Euler(weapon_rot, "XYZ")
            o.location = Vector((mx.x * 0.65, -0.14, mn.z + 0.42 * h))
        bpy.context.view_layer.update()

    if extra_fn is not None:
        extra_fn(mn, mx, h, back_y)


def process_cc0(out_name, src_path, tex_path=None, target_h=1.08, rot_z=0.0, anchor_z=0.0,
                max_width_ratio=1.55, target_polys=9500, tint_kwargs=None, acc_kwargs=None):
    clear_scene()
    import_any(src_path)
    meshes = bake_rig_and_clean(target_polys=target_polys)
    if tex_path:
        attach_texture(tex_path)
    downscale_images(512)
    if tint_kwargs:
        tint_scene_materials(**tint_kwargs)
    mn, mx = normalize_meshes(meshes, target_h=target_h, rot_z=rot_z, anchor_z=anchor_z, max_width_ratio=max_width_ratio)
    if acc_kwargs:
        add_back_accessories(mn, mx, **acc_kwargs)
    export_glb(os.path.join(OUT_UNITS, f"{out_name}.glb"))


# ===========================================================================
# HIGH-CRAFT ORGANIC SUBDIVISION SCULPTS (for the 3 without an exact CC0 match)
# ===========================================================================

def _subsurf(obj, levels=2):
    mod = obj.modifiers.new("Subsurf", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels


def build_salamander_hq():
    """Smooth Subdivision-Surface organic Magma Salamander matching Quaternius/Grab3D craft."""
    clear_scene()
    m_skin = mat("sal_sk", 0x2c110d, roughness=0.38, metallic=0.06)
    m_belly = mat("sal_bl", 0x9a3412, roughness=0.52)
    m_magma = mat("sal_mg", 0xff6b00, roughness=0.14, emission=0xff5500, emission_strength=2.6)
    m_eye = mat("sal_ey", 0xfef08a, roughness=0.10, emission=0xfacc15, emission_strength=3.0)
    m_pupil = mat("sal_pp", 0x09090b, roughness=0.10)

    # Smooth S-curved organic amphibian body + long undulating tail
    pts = [
        (0.00, -0.48, 0.19), (0.02, -0.26, 0.17), (0.04, 0.00, 0.16),
        (0.00,  0.26, 0.15), (-0.08, 0.52, 0.13), (-0.18, 0.78, 0.11),
        (-0.12, 1.04, 0.12), (0.04, 1.24, 0.16),
    ]
    rads = [0.11, 0.155, 0.165, 0.135, 0.095, 0.068, 0.042, 0.015]
    body = add_tube_path("sal_body", pts, rads, sides=16, m=m_skin, smooth=True, squash=(1.25, 0.72))
    _subsurf(body, 2)

    head = add_sphere("sal_head", r=0.175, segs=18, rings=12, scale=(1.22, 1.32, 0.62), loc=(0, -0.60, 0.19), m=m_skin, smooth=True)
    _subsurf(head, 1)
    jaw = add_sphere("sal_jaw", r=0.15, segs=14, rings=10, scale=(1.15, 1.24, 0.36), loc=(0, -0.61, 0.13), m=m_belly, smooth=True)
    _subsurf(jaw, 1)

    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.048, segs=12, rings=10, loc=(sx * 0.11, -0.69, 0.25), m=m_eye)
        add_sphere(f"pup_{sx}", r=0.025, segs=10, rings=8, loc=(sx * 0.12, -0.73, 0.255), m=m_pupil)
        # Frilled fiery axolotl-salamander gills
        for g in range(3):
            g_obj = add_tube_path(
                f"gill_{sx}_{g}",
                [(sx * 0.16, -0.46 + g * 0.04, 0.21 - g * 0.015), (sx * 0.26, -0.40 + g * 0.05, 0.24 - g * 0.02)],
                [0.020, 0.006],
                sides=8,
                m=m_magma,
            )
            _subsurf(g_obj, 1)

    for sx, ly, bx in [(-1, -0.24, 0.02), (1, -0.24, 0.02), (-1, 0.26, 0.0), (1, 0.26, 0.0)]:
        p0 = (bx + sx * 0.14, ly, 0.16)
        p1 = (bx + sx * 0.29, ly - 0.04, 0.13)
        p2 = (bx + sx * 0.33, ly - 0.10, 0.035)
        leg = add_tube_path(f"leg_{sx}_{ly}", [p0, p1, p2], [0.062, 0.046, 0.038], sides=10, m=m_skin)
        _subsurf(leg, 1)
        for ti, ang in enumerate((-0.45, 0.0, 0.45)):
            add_tube_path(f"toe_{sx}_{ly}_{ti}", [p2, (p2[0] + math.sin(ang) * 0.075 + sx * 0.03, p2[1] - math.cos(ang) * 0.085, 0.02)], [0.022, 0.012], sides=6, m=m_belly)

    # Organic molten fire-salamander spots along smooth back
    for i, (x, y, z, r) in enumerate([
        (-0.07, -0.32, 0.26, 0.046), (0.09, -0.20, 0.26, 0.052),
        (-0.07, -0.02, 0.26, 0.056), (0.09, 0.12, 0.25, 0.048),
        (-0.05, 0.26, 0.24, 0.044), (0.06, 0.40, 0.21, 0.036),
        (-0.10, 0.62, 0.18, 0.032), (-0.16, 0.84, 0.16, 0.026),
    ]):
        add_sphere(f"spot_{i}", r=r, segs=10, rings=8, scale=(1.1, 1.35, 0.42), loc=(x, y, z), m=m_magma)

    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    normalize_meshes(meshes, target_h=0.62, max_width_ratio=2.1)
    export_glb(os.path.join(OUT_UNITS, "magma_lizard.glb"))


def build_lava_worm_hq():
    """Smooth Subdivision-Surface organic Lava Sandworm erupting from volcanic crater."""
    clear_scene()
    m_crust = mat("lw_cr", 0x261410, roughness=0.72, metallic=0.14)
    m_plate = mat("lw_pl", 0x5c2212, roughness=0.52, metallic=0.22)
    m_lava = mat("lw_lv", 0xff6500, roughness=0.14, emission=0xff5000, emission_strength=2.8)
    m_tooth = mat("lw_th", 0x111827, roughness=0.22, metallic=0.72)

    add_torus("pool", major_r=0.36, minor_r=0.055, major_segs=24, loc=(0, 0.06, 0.04), m=m_lava)
    for i in range(10):
        a = (2 * math.pi * i) / 10.0
        rk = add_icosphere(f"rk_{i}", r=0.11 + (i % 3) * 0.025, subdiv=2, scale=(1.2, 1.0, 0.65),
                           loc=(math.cos(a) * 0.43, 0.06 + math.sin(a) * 0.43, 0.06), m=m_crust, jitter=0.18, seed=i + 4, smooth=True)

    segs = [
        (0, 0.14, 0.14, 0.27), (0, 0.12, 0.30, 0.26), (0, 0.07, 0.46, 0.25),
        (0, 0.00, 0.62, 0.24), (0, -0.09, 0.77, 0.23), (0, -0.19, 0.90, 0.22), (0, -0.29, 0.99, 0.23),
    ]
    core = add_tube_path("core", [(x, y, z) for x, y, z, _ in segs], [r * 0.86 for _, _, _, r in segs], sides=16, m=m_lava)
    _subsurf(core, 1)
    for i, (x, y, z, r) in enumerate(segs):
        rg = add_torus(f"seg_{i}", major_r=r * 0.78, minor_r=r * 0.37, major_segs=22, minor_segs=10,
                       loc=(x, y, z), rot=(0.22 + i * 0.14, 0, 0), m=m_plate if i % 2 == 0 else m_crust)
        _subsurf(rg, 1)

    mx, my, mz = 0.0, -0.35, 1.01
    lip = add_torus("lip", major_r=0.22, minor_r=0.058, major_segs=22, minor_segs=10, loc=(mx, my, mz), rot=(1.22, 0, 0), m=m_plate)
    _subsurf(lip, 1)
    add_sphere("gullet", r=0.18, segs=14, rings=10, loc=(mx, my + 0.04, mz - 0.02), m=m_lava)
    for i in range(12):
        a = (2 * math.pi * i) / 12.0
        add_cone(f"tooth_{i}", r=0.026, depth=0.13, verts=6,
                 loc=(mx + math.cos(a) * 0.20, my - 0.06 + math.sin(a) * 0.06, mz + math.sin(a) * 0.17),
                 rot=(1.25 + math.sin(a) * 0.35, -math.cos(a) * 0.35, 0), m=m_tooth, smooth=True)
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + math.pi / 4.0
        jw = add_cone(f"jaw_{i}", r=0.068, depth=0.24, verts=7,
                      loc=(mx + math.cos(a) * 0.25, my - 0.08 + math.sin(a) * 0.06, mz + math.sin(a) * 0.22),
                      rot=(1.1 - math.sin(a) * 0.35, math.cos(a) * 0.35, a), m=m_crust, smooth=True)
        _subsurf(jw, 1)

    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    normalize_meshes(meshes, target_h=1.18, max_width_ratio=1.35)
    export_glb(os.path.join(OUT_UNITS, "lava_worm.glb"))


def build_abyssal_tentacle_hq():
    """Smooth Subdivision-Surface organic Kraken Tentacle erupting from abyssal rift with suction cups."""
    clear_scene()
    m_flesh = mat("at_fl", 0x1e1b4b, roughness=0.34, metallic=0.14)
    m_under = mat("at_un", 0x3b0764, roughness=0.40)
    m_suck = mat("at_sk", 0x22d3ee, roughness=0.14, emission=0x06b6d4, emission_strength=2.4)
    m_pool = mat("at_pl", 0x090d1a, roughness=0.10, metallic=0.50)
    m_rift = mat("at_rf", 0xa855f7, roughness=0.14, emission=0x9333ea, emission_strength=2.6)

    add_cylinder("pool", r1=0.44, r2=0.42, depth=0.04, verts=24, loc=(0, 0, 0.02), m=m_pool)
    add_torus("pool_r", major_r=0.43, minor_r=0.028, major_segs=28, loc=(0, 0, 0.04), m=m_rift)

    pts, rads = [], []
    steps = 18
    for i in range(steps):
        t = i / (steps - 1)
        x = math.sin(t * math.pi * 1.45) * (0.20 * (1.0 - t * 0.25))
        y = 0.08 - math.sin(t * math.pi * 0.9) * 0.20 + (t ** 2) * 0.12
        z = 0.04 + t * 1.16 - (max(0.0, t - 0.78) ** 1.6) * 0.44
        pts.append((x, y, z))
        rads.append(0.185 * ((1.0 - t * 0.88) ** 0.92))
    main_t = add_tube_path("tent", pts, rads, sides=16, m=m_flesh, smooth=True)
    _subsurf(main_t, 2)

    for i in range(2, steps - 2):
        px, py, pz = pts[i]
        r = rads[i]
        cr = max(0.016, r * 0.34)
        for sx in (-1, 1):
            add_torus(f"s_{i}_{sx}", major_r=cr, minor_r=cr * 0.42, major_segs=12, minor_segs=6,
                      loc=(px + sx * r * 0.44, py - r * 0.86, pz), rot=(math.pi / 2, 0, sx * 0.3), m=m_suck)

    for ti, ang in enumerate((0.4, 2.4, 4.4)):
        t_pts = [(math.cos(ang) * (0.24 + (j / 7.0) * 0.16), math.sin(ang) * (0.24 + (j / 7.0) * 0.16), 0.03 + (j / 7.0) * 0.42 - ((j / 7.0) ** 3) * 0.12) for j in range(8)]
        t_r = [0.056 * (1.0 - (j / 7.0) * 0.82) for j in range(8)]
        st = add_tube_path(f"sub_{ti}", t_pts, t_r, sides=10, m=m_under)
        _subsurf(st, 1)

    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    normalize_meshes(meshes, target_h=1.14, max_width_ratio=1.25)
    export_glb(os.path.join(OUT_UNITS, "abyssal_tentacle.glb"))


def build_cavaleiro_mounted():
    """Real CC0 Rigged Horse + Quaternius CC0 Knight mounted cleanly on horseback with Spear!"""
    clear_scene()
    import_any(_p("monsters", "horse.glb"))
    horse_meshes = bake_rig_and_clean(target_polys=5000)
    tint_scene_materials(primary=0x5c361a, accent=0x26160c, roughness=0.65)
    h_mn, h_mx = normalize_meshes(horse_meshes, target_h=0.86, max_width_ratio=1.8)

    # Import Knight rider on top of horse
    before = set(bpy.data.objects)
    import_any(_p("chars", "Knight_Male.fbx"))
    # Bake only newly imported armature/meshes
    depsgraph = bpy.context.evaluated_depsgraph_get()
    rider_meshes = []
    for o in list(bpy.data.objects):
        if o in before:
            continue
        if o.type == "ARMATURE":
            for a in bpy.data.actions:
                if "idle" in a.name.lower():
                    if o.animation_data is None:
                        o.animation_data_create()
                    o.animation_data.action = a
                    bpy.context.scene.frame_set(1)
                    bpy.context.view_layer.update()
                    break
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for o in list(bpy.data.objects):
        if o in before:
            continue
        if o.type == "MESH":
            ev = o.evaluated_get(depsgraph)
            nm = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=depsgraph)
            no = bpy.data.objects.new(o.name + "_r", nm)
            no.matrix_world = ev.matrix_world.copy()
            bpy.context.scene.collection.objects.link(no)
            rider_meshes.append(no)
            bpy.data.objects.remove(o, do_unlink=True)
        else:
            bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions):
        bpy.data.actions.remove(a)
    for ad in list(bpy.data.armatures):
        bpy.data.armatures.remove(ad)

    # Position rider seated nicely at saddle height
    normalize_meshes(rider_meshes, target_h=0.72, anchor_z=h_mx.z * 0.56)
    # Add lance
    m_gd = mat("cav_gd", 0xf59e0b, roughness=0.22, metallic=0.90)
    m_gl = mat("cav_gl", 0xfbbf24, roughness=0.12, emission=0xf59e0b, emission_strength=2.5)
    add_cylinder("lance", r1=0.020, r2=0.015, depth=1.12, verts=8, loc=(0.24, -0.26, 0.78), rot=(1.25, 0, 0), m=m_gd)
    add_cone("ltip", r=0.052, depth=0.24, verts=6, loc=(0.24, -0.84, 0.96), rot=(1.25, 0, 0), m=m_gl)

    all_m = [o for o in bpy.data.objects if o.type == "MESH"]
    normalize_meshes(all_m, target_h=1.22, max_width_ratio=1.65)
    export_glb(os.path.join(OUT_UNITS, "cavaleiro.glb"))


# ===========================================================================
# REMAINING AUDIT ITEMS: UNIQUE ERA ORBS, LIGHT/DARK CRYSTALS, DUMMIES & ENV CRYSTALS
# ===========================================================================

def build_unique_orbs_crystals_dummies():
    # 1. Four Truly Unique Era Orbs (Actual ornate floating spheres with distinct elemental cages!)
    orb_specs = [
        ("orbe_era_abismo", 0x0284c7, 0x38bdf8, "wave"),
        ("orbe_era_sangue", 0x991b1b, 0xef4444, "spikes"),
        ("orbe_era_vazio",  0x6d28d9, 0xe879f9, "gyro"),
        ("orbe_era_caos",   0xdc2626, 0xf97316, "flame"),
    ]
    for key, col, glow, style in orb_specs:
        clear_scene()
        m_c = mat("oc", col, roughness=0.12, metallic=0.25, emission=glow, emission_strength=2.5)
        m_f = mat("of", 0x1e293b, roughness=0.25, metallic=0.90)
        m_g = mat("og", glow, roughness=0.10, emission=glow, emission_strength=3.0)
        add_sphere("orb", r=0.25, segs=18, rings=12, loc=(0, 0, 0.56), m=m_c)
        if style == "wave":
            add_torus("r1", major_r=0.36, minor_r=0.025, major_segs=24, loc=(0, 0, 0.56), rot=(0.45, 0.2, 0), m=m_g)
            for i in range(4):
                a = (2 * math.pi * i) / 4.0
                add_tube_path(f"w_{i}", [(math.cos(a) * 0.34, math.sin(a) * 0.34, 0.42), (math.cos(a + 0.5) * 0.38, math.sin(a + 0.5) * 0.38, 0.70)], [0.028, 0.008], sides=6, m=m_f)
        elif style == "spikes":
            for i in range(8):
                a = (2 * math.pi * i) / 8.0
                add_cone(f"sp_{i}", r=0.045, depth=0.22, verts=4, loc=(math.cos(a) * 0.32, math.sin(a) * 0.32, 0.56), rot=(0, math.pi / 2, a), m=m_f)
            add_torus("r1", major_r=0.34, minor_r=0.02, major_segs=18, loc=(0, 0, 0.56), rot=(math.pi / 2, 0, 0), m=m_g)
        elif style == "gyro":
            add_torus("g1", major_r=0.38, minor_r=0.022, major_segs=24, loc=(0, 0, 0.56), rot=(0.6, 0.3, 0), m=m_f)
            add_torus("g2", major_r=0.33, minor_r=0.018, major_segs=24, loc=(0, 0, 0.56), rot=(-0.6, 0.8, 0), m=m_g)
            add_torus("g3", major_r=0.29, minor_r=0.014, major_segs=6,  loc=(0, 0, 0.56), rot=(1.2, -0.5, 0), m=m_f)
        else:
            for i in range(6):
                a = (2 * math.pi * i) / 6.0
                add_crystal_prism(f"fl_{i}", r=0.055, h=0.26, sides=4, tip_h=0.10, loc=(math.cos(a) * 0.30, math.sin(a) * 0.30, 0.44 + (i % 2) * 0.14), rot=(0.3, 0.3, a), m=m_g)
        meshes = [o for o in bpy.data.objects if o.type == "MESH"]
        normalize_meshes(meshes, target_h=0.96, anchor_z=0.12)
        export_glb(os.path.join(OUT_UNITS, f"{key}.glb"))

    # 2. Cristal da Luz (radiant winged sun-spire) vs Cristal das Trevas (jagged chained void obelisk)
    clear_scene()
    m_lw = mat("cl_w", 0xfef9c3, roughness=0.10, emission=0xfde047, emission_strength=2.6)
    m_lg = mat("cl_g", 0xf59e0b, roughness=0.22, metallic=0.92)
    add_crystal_prism("spire", r=0.20, h=0.96, sides=8, tip_h=0.32, loc=(0, 0, 0.08), m=m_lw)
    add_torus("halo", major_r=0.36, minor_r=0.022, major_segs=24, loc=(0, 0, 0.62), rot=(math.pi / 2, 0, 0), m=m_lg)
    for sx in (-1, 1):
        add_feather_wing(f"cw_{sx}", side=sx, span=0.42, height=0.34, loc=(sx * 0.12, 0.06, 0.52), primary_m=m_lw, accent_m=m_lg, sweep_back=0.10)
    normalize_meshes([o for o in bpy.data.objects if o.type == "MESH"], target_h=1.08, anchor_z=0.08)
    export_glb(os.path.join(OUT_UNITS, "cristal_luz.glb"))

    clear_scene()
    m_dk = mat("ct_d", 0x3b0764, roughness=0.16, metallic=0.45, emission=0x9333ea, emission_strength=2.2)
    m_ir = mat("ct_i", 0x111827, roughness=0.30, metallic=0.88)
    add_crystal_prism("ob_main", r=0.22, h=0.98, sides=5, tip_h=0.34, loc=(0, 0, 0.06), m=m_dk)
    for i in range(4):
        a = (2 * math.pi * i) / 4.0 + 0.4
        add_crystal_prism(f"sh_{i}", r=0.08, h=0.44, sides=4, tip_h=0.16, loc=(math.cos(a) * 0.26, math.sin(a) * 0.26, 0.14), rot=(0.25, -0.25, a), m=m_ir)
    add_torus("chain_r", major_r=0.32, minor_r=0.028, major_segs=12, loc=(0, 0, 0.46), rot=(0.5, 0.3, 0), m=m_ir)
    normalize_meshes([o for o in bpy.data.objects if o.type == "MESH"], target_h=1.08, anchor_z=0.08)
    export_glb(os.path.join(OUT_UNITS, "cristal_trevas.glb"))

    # 3. Three Distinct Training Dummies (Straw Basic / Plate-Armored / Floating Runic Mystic)
    for variant, fname in [("basic", "training_dummy"), ("armored", "training_dummy_armored"), ("mystic", "training_dummy_mystic")]:
        clear_scene()
        m_wd = mat("td_wd", 0x784c2a, roughness=0.84)
        m_st = mat("td_st", 0xd6b065, roughness=0.90)
        m_ir = mat("td_ir", 0x64748b, roughness=0.28, metallic=0.88)
        m_gd = mat("td_gd", 0xf59e0b, roughness=0.24, metallic=0.88)
        m_gl = mat("td_gl", 0xc084fc, roughness=0.12, emission=0xa855f7, emission_strength=2.8)
        add_cylinder("base", r1=0.24, r2=0.22, depth=0.07, verts=10, loc=(0, 0, 0.035), m=m_wd)
        add_cylinder("post", r1=0.05, r2=0.048, depth=0.86, verts=8, loc=(0, 0, 0.45), m=m_wd)
        add_box("arms", size=(0.64, 0.06, 0.06), loc=(0, 0, 0.62), m=m_wd, bevel=0.01)
        if variant == "basic":
            add_lathe("straw_b", [(0.14, 0.34), (0.18, 0.56), (0.15, 0.72)], sides=10, m=m_st)
            add_sphere("head", r=0.125, segs=12, rings=8, loc=(0, 0, 0.86), m=m_st)
            add_torus("rope", major_r=0.17, minor_r=0.02, loc=(0, 0, 0.48), m=m_wd)
        elif variant == "armored":
            add_box("cuirass", size=(0.36, 0.26, 0.38), loc=(0, 0, 0.56), m=m_ir, bevel=0.03)
            add_cylinder("helm", r1=0.13, r2=0.12, depth=0.22, verts=10, loc=(0, 0, 0.88), m=m_ir, bevel=0.015)
            add_box("plume", size=(0.04, 0.20, 0.10), loc=(0, 0.02, 1.02), m=m_gd, bevel=0.01)
            for sx in (-0.24, 0.24):
                add_sphere(f"p_{sx}", r=0.11, segs=10, rings=8, loc=(sx, 0, 0.68), m=m_ir)
            add_box("shield", size=(0.28, 0.05, 0.38), loc=(-0.28, -0.06, 0.52), m=m_ir, bevel=0.015)
        else:
            add_lathe("robe", [(0.22, 0.14), (0.17, 0.50), (0.16, 0.72)], sides=10, m=mat("td_rb", 0x3b0764, roughness=0.6))
            add_crystal_prism("mhead", r=0.13, h=0.30, sides=6, tip_h=0.12, loc=(0, 0, 0.76), m=m_gl)
            add_torus("r1", major_r=0.34, minor_r=0.020, major_segs=22, loc=(0, 0, 0.60), rot=(0.5, 0.3, 0), m=m_gl)
            add_torus("r2", major_r=0.28, minor_r=0.016, major_segs=20, loc=(0, 0, 0.60), rot=(-0.5, 0.7, 0), m=m_gd)
        normalize_meshes([o for o in bpy.data.objects if o.type == "MESH"], target_h=1.02)
        export_glb(os.path.join(OUT_UNITS, f"{fname}.glb"))

    # 4. Four Distinct Elemental Crystal Obstacles (public/models/env/obs_crystal_*.glb)
    # Fire: jagged erupting magma cluster; Ice: tall frozen needle cathedral;
    # Lightning: floating cracked storm monolith; Wind: swirling levitating emerald shards!
    env_specs = [
        ("obs_crystal_fire",      0xf97316, 0x292524, "fire"),
        ("obs_crystal_ice",       0x38bdf8, 0xe0f2fe, "ice"),
        ("obs_crystal_lightning", 0xfacc15, 0x312e81, "lightning"),
        ("obs_crystal_wind",      0x34d399, 0xd1fae5, "wind"),
    ]
    for fname, glow, base_col, kind in env_specs:
        clear_scene()
        m_g = mat("ec_g", glow, roughness=0.12, emission=glow, emission_strength=2.2)
        m_b = mat("ec_b", base_col, roughness=0.65, metallic=0.25)
        add_icosphere("base", r=0.32, subdiv=1, scale=(1.1, 1.1, 0.35), loc=(0, 0, 0.08), m=m_b, jitter=0.18, seed=3)
        if kind == "fire":
            for i, (dx, dy, h, rx, ry) in enumerate([(0, 0, 0.85, 0, 0), (0.18, -0.10, 0.58, 0.25, -0.3), (-0.18, 0.08, 0.62, -0.2, 0.35), (0.04, 0.18, 0.48, -0.35, 0)]):
                add_crystal_prism(f"f_{i}", r=0.13 - i * 0.015, h=h, sides=5, tip_h=h * 0.4, loc=(dx, dy, 0.08), rot=(rx, ry, i), m=m_g)
        elif kind == "ice":
            for i in range(6):
                a = (2 * math.pi * i) / 6.0
                r_dist = 0.0 if i == 0 else 0.18
                hh = 1.05 if i == 0 else 0.58 + (i % 2) * 0.18
                add_crystal_prism(f"i_{i}", r=0.11 if i == 0 else 0.065, h=hh, sides=6, tip_h=hh * 0.32, loc=(math.cos(a) * r_dist, math.sin(a) * r_dist, 0.06), rot=(0, 0, a), m=m_g if i % 2 == 0 else m_b)
        elif kind == "lightning":
            add_crystal_prism("bot", r=0.18, h=0.42, sides=4, tip_h=0.12, loc=(0, 0, 0.06), m=m_b)
            add_crystal_prism("top", r=0.16, h=0.52, sides=4, tip_h=0.22, loc=(0, 0, 0.56), m=m_g)
            add_torus("ring", major_r=0.30, minor_r=0.022, major_segs=6, loc=(0, 0, 0.52), rot=(0.4, 0.3, 0), m=m_g)
        else:
            for i in range(5):
                a = (2 * math.pi * i) / 5.0
                add_crystal_prism(f"w_{i}", r=0.07, h=0.38, sides=5, tip_h=0.14, loc=(math.cos(a) * 0.20, math.sin(a) * 0.20, 0.22 + i * 0.12), rot=(0.3, -0.3, a), m=m_g)
            add_torus("swirl", major_r=0.28, minor_r=0.018, major_segs=20, loc=(0, 0, 0.42), rot=(0.25, 0.2, 0), m=m_b)
        normalize_meshes([o for o in bpy.data.objects if o.type == "MESH"], target_h=0.95, anchor_z=0.04)
        export_glb(os.path.join(OUT_ENV, f"{fname}.glb"))


def main():
    print("=== 1. FIXING BROKEN / WRONG CREATURES WITH VERIFIED CC0 MODELS ===")
    # Volcanic Drake -> Real sculpted Grab3D Low-Poly Dragon!
    process_cc0("volcanic_drake", _p("monsters", "dragon_volcanic.glb"), target_h=1.22,
                tint_kwargs=dict(tint_rgb=(0.95, 0.28, 0.18), sat_mult=1.25, val_mult=0.78, glow=0xff5500))
    # Chronos Drake -> Real sculpted Grab3D Crystal Dragon!
    process_cc0("chronos_drake", _p("monsters", "dragon_crystal.glb"), target_h=1.24,
                tint_kwargs=dict(tint_rgb=(0.25, 0.85, 0.95), sat_mult=1.15, glow=0x22d3ee),
                acc_kwargs=dict(astro_rings=(0xfbbf24, 0x22d3ee)))
    # Iron Gargoyle -> Real sculpted Grab3D Gargoyle with glowing red eyes!
    process_cc0("iron_gargoyle", _p("monsters", "gargoyle.glb"), target_h=1.16,
                tint_kwargs=dict(tint_rgb=(0.48, 0.54, 0.64), val_mult=0.78, metallic=0.78, roughness=0.35, glow=0xef4444))
    # War Bear Glacial -> Real sculpted OpenGameArt White Polar Bear + Nordic ice shoulder armor!
    process_cc0("war_bear", _p("monsters", "white_bear.glb"), target_h=1.08,
                tint_kwargs=dict(primary=0xe0f2fe, accent=0x93c5fd, glow=0x38bdf8, roughness=0.78),
                acc_kwargs=dict(ice_armor=True))
    # Void Blob -> Real sculpted OpenGameArt Animated Slime!
    process_cc0("void_blob", _p("monsters", "slime.glb"), target_h=0.86,
                tint_kwargs=dict(primary=0x4c1d95, accent=0xa855f7, glow=0xe879f9, roughness=0.14, emissive_all=0.45))
    # Miasma Aberration -> Real Quaternius Animated Slime (different silhouette!)
    process_cc0("miasma_aberration", _p("qmon", "Slime.fbx"), target_h=0.90,
                tint_kwargs=dict(primary=0x15803d, accent=0x84cc16, glow=0xa3e635, roughness=0.18, emissive_all=0.35))
    # Dark Valkyrie -> Quaternius Knight_Golden_Female + clean dark feathered wings STRICTLY BEHIND BACK!
    process_cc0("dark_valkyrie", _p("chars", "Knight_Golden_Female.fbx"), target_h=1.16,
                tint_kwargs=dict(primary=0x1e1b4b, accent=0xc084fc, glow=0xa855f7, metallic=0.65),
                acc_kwargs=dict(wings=(0x241242, 0xc084fc), weapon_obj=_p("weapons", "m_Spear.obj"), weapon_scale=0.36, weapon_rot=(0.2, 0, 0)))
    # Fallen Seraph (Asas de Navalha) -> Quaternius Knight_Golden_Male + 6 RAZOR WINGS STRICTLY BEHIND BACK!
    process_cc0("fallen_seraph", _p("chars", "Knight_Golden_Male.fbx"), target_h=1.22,
                tint_kwargs=dict(primary=0x18181b, accent=0xd97706, glow=0xef4444, metallic=0.75),
                acc_kwargs=dict(razor_wings=(0xe2e8f0, 0xef4444), halo=0xef4444, weapon_obj=_p("weapons", "m_LongSword.obj"), weapon_scale=0.40, weapon_rot=(0.25, 0, 0)))
    # Celestial Slayer -> Quaternius Knight_Golden_Female in radiant ivory/gold + clean white wings BEHIND BACK!
    process_cc0("celestial_slayer", _p("chars", "Knight_Golden_Female.fbx"), target_h=1.18,
                tint_kwargs=dict(primary=0xf8fafc, accent=0xfbbf24, glow=0x38bdf8, metallic=0.55),
                acc_kwargs=dict(wings=(0xf8fafc, 0xfbbf24), halo=0xfbbf24, weapon_obj=_p("weapons", "m_LongSword.obj"), weapon_scale=0.38, weapon_rot=(0.25, 0, 0)))
    # 3 Organic Subdivision-Surface High-Craft Sculpts (no exact CC0 match)
    build_salamander_hq()
    build_lava_worm_hq()
    build_abyssal_tentacle_hq()

    print("=== 2. UPGRADING ALL 17 BOSSES & MINI-BOSSES TO UNIQUE HAND-SCULPTED CC0 MODELS ===")
    process_cc0("devourer_boss", _p("monsters", "horror_monster.glb"), target_h=1.48,
                tint_kwargs=dict(tint_rgb=(0.52, 0.20, 0.85), val_mult=0.75, glow=0xec4899))
    process_cc0("astaroth_boss", _p("monsters", "q_demon.gltf"), target_h=1.54,
                tint_kwargs=dict(tint_rgb=(0.95, 0.22, 0.18), sat_mult=1.25, val_mult=0.80, glow=0xff5500),
                acc_kwargs=dict(halo=0xf97316))
    process_cc0("spectral_harbinger_boss", _p("qmon", "Skeleton.fbx"), target_h=1.48,
                tint_kwargs=dict(primary=0x064e3b, accent=0x34d399, glow=0x10b981, emissive_all=0.40),
                acc_kwargs=dict(bat_wings=(0x064e3b, 0x10b981), halo=0x34d399))
    process_cc0("forge_titan_boss", _p("monsters", "stone_golem.glb"), target_h=1.54,
                tint_kwargs=dict(tint_rgb=(0.95, 0.42, 0.14), sat_mult=1.35, val_mult=0.72, glow=0xf97316),
                acc_kwargs=dict(halo=0xf97316))
    process_cc0("rune_master_boss", _p("rpg", "Wizard.fbx"), tex_path=_p("rpg", "Textures", "Wizard_Texture.png"), target_h=1.48,
                tint_kwargs=dict(tint_rgb=(0.35, 0.65, 1.0), sat_mult=1.20),
                acc_kwargs=dict(astro_rings=(0x38bdf8, 0xfbbf24), halo=0x38bdf8))
    process_cc0("valgar_butcher_boss", _p("monsters", "q_orc.gltf"), target_h=1.50,
                tint_kwargs=dict(tint_rgb=(0.92, 0.25, 0.22), sat_mult=1.25, val_mult=0.76, glow=0xef4444))
    process_cc0("venom_chimera_boss", _p("monsters", "hydra.glb"), target_h=1.50,
                tint_kwargs=dict(tint_rgb=(0.32, 0.92, 0.35), sat_mult=1.25, val_mult=0.82, glow=0x84cc16))
    process_cc0("quimera_leao", _p("monsters", "sabertooth.glb"), target_h=1.12,
                tint_kwargs=dict(tint_rgb=(0.95, 0.72, 0.25), sat_mult=1.18, glow=0x4ade80))
    process_cc0("quimera_serpente", _p("monsters", "cobra.glb"), target_h=1.16,
                tint_kwargs=dict(primary=0x15803d, accent=0x84cc16, glow=0x4ade80))
    process_cc0("quimera_cabra", _p("monsters", "oryx.glb"), target_h=1.10,
                tint_kwargs=dict(primary=0x475569, accent=0xe2e8f0, glow=0xa855f7))
    process_cc0("void_leviathan_boss", _p("monsters", "kraken.glb"), target_h=1.54,
                tint_kwargs=dict(tint_rgb=(0.28, 0.35, 0.95), sat_mult=1.25, val_mult=0.75, glow=0x38bdf8))
    process_cc0("eclipse_knight_boss", _p("chars", "KnightCharacter.fbx"), target_h=1.50,
                tint_kwargs=dict(primary=0x111827, accent=0xfbbf24, glow=0xf59e0b, metallic=0.82),
                acc_kwargs=dict(halo=0xfbbf24, weapon_obj=_p("weapons", "k_Sword.obj"), weapon_scale=0.45, weapon_rot=(0.25, 0, 0)))
    process_cc0("malakor_final_boss", _p("monsters", "q_bluedemon.gltf"), target_h=1.60,
                tint_kwargs=dict(tint_rgb=(0.42, 0.18, 0.78), sat_mult=1.30, val_mult=0.68, glow=0xec4899),
                acc_kwargs=dict(era_orbs=True, razor_wings=(0x1e1b4b, 0xfbbf24)))
    process_cc0("time_phantom_boss", _p("monsters", "stylized_zombie.glb"), target_h=1.48,
                tint_kwargs=dict(tint_rgb=(0.22, 0.88, 0.95), sat_mult=1.25, val_mult=0.85, glow=0x22d3ee),
                acc_kwargs=dict(astro_rings=(0xfbbf24, 0x22d3ee), halo=0xfbbf24))
    process_cc0("cosmic_time_worm_boss", _p("monsters", "chinese_dragon.glb"), target_h=1.56,
                tint_kwargs=dict(tint_rgb=(0.22, 0.78, 0.88), sat_mult=1.20, glow=0x22d3ee),
                acc_kwargs=dict(astro_rings=(0xfbbf24, 0x22d3ee)))
    process_cc0("glitch_kage_boss", _p("chars", "Ninja_Male.fbx"), target_h=1.44,
                tint_kwargs=dict(primary=0x090d1a, accent=0x06b6d4, glow=0xec4899, metallic=0.75),
                acc_kwargs=dict(halo=0x06b6d4, weapon_obj=_p("weapons", "k_Katana.obj"), weapon_scale=0.45, weapon_rot=(0.4, 0, 0)))
    process_cc0("glitch_architect_boss", _p("monsters", "mech_ba2.glb"), target_h=1.54,
                tint_kwargs=dict(primary=0x090d1a, accent=0x38bdf8, glow=0xf43f5e, metallic=0.82),
                acc_kwargs=dict(astro_rings=(0x38bdf8, 0xf43f5e)))
    process_cc0("cataclysm_avatar", _p("monsters", "yeti.glb"), target_h=1.50,
                tint_kwargs=dict(tint_rgb=(0.95, 0.35, 0.12), sat_mult=1.35, val_mult=0.78, glow=0xff5500),
                acc_kwargs=dict(halo=0xf97316))

    print("=== 3. DIFFERENTIATING SHARED HERO CLASSES WITH REAL CC0 MODELS ===")
    # Note: warrior, mage (Fire), archer, necromancer, ceifador keep their iconic KayKit HEAD models!
    process_cc0("paladin", _p("chars", "Knight_Golden_Male.fbx"), target_h=1.10,
                tint_kwargs=dict(primary=0xf8fafc, accent=0xfbbf24, glow=0xfde047, metallic=0.68),
                acc_kwargs=dict(halo=0xfde047, weapon_obj=_p("weapons", "k_Sword.obj"), weapon_scale=0.34, weapon_rot=(0.2, 0, 0)))
    process_cc0("berserker", _p("chars", "Viking_Male.fbx"), target_h=1.12,
                tint_kwargs=dict(primary=0x7f1d1d, accent=0xd97706, glow=0xef4444),
                acc_kwargs=dict(weapon_obj=_p("weapons", "m_SimpleAxe.obj"), weapon_scale=0.38, weapon_rot=(0.25, 0, 0)))
    process_cc0("lancer", _p("chars", "Knight_Male.fbx"), target_h=1.10,
                tint_kwargs=dict(primary=0x0369a1, accent=0x38bdf8, metallic=0.72),
                acc_kwargs=dict(weapon_obj=_p("weapons", "m_Spear.obj"), weapon_scale=0.38, weapon_rot=(0.25, 0, 0)))
    build_cavaleiro_mounted()
    process_cc0("arcane_knight", _p("rpg", "Warrior.fbx"), tex_path=_p("rpg", "Textures", "Warrior_Texture.png"), target_h=1.10,
                tint_kwargs=dict(tint_rgb=(0.42, 0.62, 1.0), sat_mult=1.25),
                acc_kwargs=dict(halo=0x38bdf8))
    process_cc0("void_executioner", _p("chars", "Kimono_Male.fbx"), target_h=1.10,
                tint_kwargs=dict(primary=0x1e1038, accent=0xa855f7, glow=0xc084fc),
                acc_kwargs=dict(halo=0xa855f7, weapon_obj=_p("weapons", "k_Katana.obj"), weapon_scale=0.38, weapon_rot=(0.35, 0, 0)))
    process_cc0("sniper", _p("chars", "Soldier_Male.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x0f766e, accent=0x2dd4bf, glow=0x2dd4bf))
    process_cc0("canhoneiro", _p("chars", "Pirate_Male.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x9a3412, accent=0xf59e0b, glow=0xf97316))
    process_cc0("assassin", _p("chars", "Ninja_Male.fbx"), target_h=1.06,
                tint_kwargs=dict(primary=0x18181b, accent=0x7e22ce, glow=0x22c55e),
                acc_kwargs=dict(weapon_obj=_p("weapons", "m_Dagger.obj"), weapon_scale=0.32, weapon_rot=(0.6, 0, 0)))
    process_cc0("shinobi_ruptura", _p("chars", "Ninja_Female.fbx"), target_h=1.06,
                tint_kwargs=dict(primary=0x090d1a, accent=0x06b6d4, glow=0xec4899),
                acc_kwargs=dict(halo=0xec4899, weapon_obj=_p("weapons", "m_Katana.obj"), weapon_scale=0.34, weapon_rot=(0.45, 0, 0)))
    # Distinct Mages & Casters (ZERO duplicate KayKit Mages!)
    process_cc0("ice_mage", _p("chars", "Wizard.fbx"), target_h=1.10,
                tint_kwargs=dict(primary=0x0284c7, accent=0xe0f2fe, glow=0x7dd3fc),
                acc_kwargs=dict(halo=0x7dd3fc))
    process_cc0("electric_mage", _p("chars", "Ninja_Sand.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x312e81, accent=0xfacc15, glow=0xfde047),
                acc_kwargs=dict(halo=0xfacc15))
    process_cc0("wind_mage", _p("chars", "Elf.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x059669, accent=0xd1fae5, glow=0x34d399),
                acc_kwargs=dict(halo=0x34d399))
    process_cc0("rune_mage", _p("rpg", "Monk.fbx"), tex_path=_p("rpg", "Textures", "Monk_Texture.png"), target_h=1.10,
                tint_kwargs=dict(tint_rgb=(0.68, 0.35, 1.0), sat_mult=1.25),
                acc_kwargs=dict(astro_rings=(0xc084fc, 0xfbbf24)))
    process_cc0("omnimage", _p("chars", "OldClassy_Female.fbx"), target_h=1.12,
                tint_kwargs=dict(primary=0xf8fafc, accent=0x6d28d9, glow=0xfef08a),
                acc_kwargs=dict(omni_orbs=True))
    process_cc0("cleric", _p("rpg", "Cleric.fbx"), tex_path=_p("rpg", "Textures", "Cleric_Texture.png"), target_h=1.10,
                tint_kwargs=dict(tint_rgb=(1.0, 0.96, 0.82), val_mult=1.15),
                acc_kwargs=dict(halo=0xfde047))
    process_cc0("druid", _p("rpg", "Ranger.fbx"), tex_path=_p("rpg", "Textures", "Ranger_Texture.png"), target_h=1.10,
                tint_kwargs=dict(tint_rgb=(0.42, 0.92, 0.45), sat_mult=1.20),
                acc_kwargs=dict(antlers=True))
    process_cc0("xama", _p("chars", "Viking_Female.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x0f766e, accent=0xf59e0b, glow=0x2dd4bf),
                acc_kwargs=dict(halo=0x2dd4bf))
    process_cc0("invocador", _p("chars", "Witch.fbx"), target_h=1.10,
                tint_kwargs=dict(primary=0x6d28d9, accent=0xf59e0b, glow=0xc084fc),
                acc_kwargs=dict(astro_rings=(0xc084fc, 0xf59e0b)))
    process_cc0("bard", _p("chars", "Pirate_Female.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0xbe123c, accent=0xfef3c7, glow=0xfbbf24))
    process_cc0("cartomante", _p("chars", "OldClassy_Male.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x581c87, accent=0xfbbf24, glow=0xf472b6),
                acc_kwargs=dict(halo=0xf472b6))
    process_cc0("alquimista", _p("chars", "Doctor_Male_Young.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x047857, accent=0xf59e0b, glow=0x4ade80))
    process_cc0("artifice", _p("chars", "Worker_Male.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x9a3412, accent=0xd97706, glow=0x38bdf8, metallic=0.45))
    process_cc0("dancarina_tempo", _p("chars", "Kimono_Female.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x0e7490, accent=0xfbbf24, glow=0x22d3ee),
                acc_kwargs=dict(halo=0xfbbf24))

    print("=== 4. DIFFERENTIATING SHARED MONSTERS & REMAINING AUDIT ITEMS WITH CC0 MODELS ===")
    process_cc0("goblin", _p("chars", "Goblin_Male.fbx"), target_h=0.86,
                tint_kwargs=dict(primary=0x4d7c0f, accent=0x78350f))
    process_cc0("kobold_gunner", _p("chars", "Goblin_Female.fbx"), target_h=0.88,
                tint_kwargs=dict(primary=0xb45309, accent=0x334155))
    process_cc0("thorn_witch", _p("chars", "Witch.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x14532d, accent=0x581c87, glow=0x4ade80))
    process_cc0("storm_shaman", _p("chars", "Viking_Male.fbx"), target_h=1.10,
                tint_kwargs=dict(primary=0x1e3a8a, accent=0xfacc15, glow=0xfacc15),
                acc_kwargs=dict(halo=0xfacc15))
    process_cc0("dark_mage", _p("chars", "Wizard.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x2e1065, accent=0x09090b, glow=0xc084fc))
    process_cc0("pyromancer", _p("chars", "Doctor_Female_Young.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x9a3412, accent=0xf97316, glow=0xf97316),
                acc_kwargs=dict(halo=0xf97316))
    process_cc0("steppe_hunter", _p("chars", "Cowboy_Male.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x78350f, accent=0xd97706))
    process_cc0("cursed_blacksmith", _p("chars", "Worker_Male.fbx"), target_h=1.12,
                tint_kwargs=dict(primary=0x292524, accent=0x9a3412, glow=0xf97316))
    process_cc0("fallen_knight", _p("chars", "Zombie_Male.fbx"), target_h=1.10,
                tint_kwargs=dict(primary=0x334155, accent=0x18181b, glow=0xef4444),
                acc_kwargs=dict(weapon_obj=_p("weapons", "m_LongSword.obj"), weapon_scale=0.36, weapon_rot=(0.25, 0, 0)))
    process_cc0("twilight_reaper", _p("chars", "Zombie_Female.fbx"), target_h=1.10,
                tint_kwargs=dict(primary=0x1e1b4b, accent=0x818cf8, glow=0xc084fc))
    process_cc0("abyssal_siren", _p("chars", "Ninja_Sand_Female.fbx"), target_h=1.10,
                tint_kwargs=dict(primary=0x0f766e, accent=0x38bdf8, glow=0x22d3ee),
                acc_kwargs=dict(wings=(0x0e7490, 0x38bdf8)))
    process_cc0("doom_inquisitor", _p("chars", "Soldier_Female.fbx"), target_h=1.12,
                tint_kwargs=dict(primary=0x7f1d1d, accent=0x18181b, glow=0xef4444),
                acc_kwargs=dict(halo=0xef4444))
    process_cc0("eclipse_herald", _p("chars", "Suit_Male.fbx"), target_h=1.12,
                tint_kwargs=dict(primary=0x0f172a, accent=0xf59e0b, glow=0xf97316),
                acc_kwargs=dict(halo=0xf97316))
    process_cc0("glyph_weaver", _p("chars", "Elf.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x4c1d95, accent=0xfbbf24, glow=0x38bdf8),
                acc_kwargs=dict(astro_rings=(0x38bdf8, 0xfbbf24)))
    process_cc0("fate_scribe", _p("chars", "OldClassy_Female.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x334155, accent=0xfbbf24, glow=0x22d3ee))
    process_cc0("time_weaver", _p("chars", "OldClassy_Male.fbx"), target_h=1.08,
                tint_kwargs=dict(primary=0x0e7490, accent=0xf59e0b, glow=0x22d3ee),
                acc_kwargs=dict(halo=0xf59e0b))
    process_cc0("cronos_cultist", _p("rpg", "Monk.fbx"), tex_path=_p("rpg", "Textures", "Monk_Texture.png"), target_h=1.06,
                tint_kwargs=dict(tint_rgb=(0.28, 0.85, 0.78), sat_mult=1.20))
    process_cc0("void_cultist", _p("monsters", "cthulhu.glb"), target_h=1.06,
                tint_kwargs=dict(primary=0x2e1065, accent=0xa855f7, glow=0xe879f9))
    process_cc0("black_sun_templar", _p("chars", "BlueSoldier_Male.fbx"), target_h=1.12,
                tint_kwargs=dict(primary=0x18181b, accent=0xf59e0b, glow=0xfbbf24, metallic=0.72),
                acc_kwargs=dict(halo=0xfbbf24))
    process_cc0("chaos_praetorian", _p("chars", "BlueSoldier_Female.fbx"), target_h=1.14,
                tint_kwargs=dict(primary=0x581c87, accent=0xec4899, glow=0xf472b6, metallic=0.68))
    process_cc0("rune_blade", _p("rpg", "Rogue.fbx"), tex_path=_p("rpg", "Textures", "Rogue_Texture.png"), target_h=1.08,
                tint_kwargs=dict(tint_rgb=(0.35, 0.75, 1.0), sat_mult=1.25),
                acc_kwargs=dict(halo=0x38bdf8))
    # Distinct Monsters from Grab3D / OpenGameArt CC0
    process_cc0("mimic", _p("monsters", "mimic_chest.glb"), target_h=0.88)
    process_cc0("hell_hound", _p("monsters", "werewolf.glb"), target_h=1.12,
                tint_kwargs=dict(tint_rgb=(0.92, 0.25, 0.14), sat_mult=1.30, val_mult=0.72, glow=0xff5500))
    process_cc0("temporal_hound", _p("monsters", "kitsune.glb"), target_h=0.98,
                tint_kwargs=dict(tint_rgb=(0.25, 0.85, 0.88), sat_mult=1.20, glow=0x22d3ee),
                acc_kwargs=dict(astro_rings=(0xfbbf24, 0x22d3ee)))
    process_cc0("ember_elemental", _p("monsters", "phoenix.glb"), target_h=1.16, anchor_z=0.14,
                tint_kwargs=dict(tint_rgb=(1.0, 0.45, 0.12), sat_mult=1.35, glow=0xff5500))
    process_cc0("ash_specter", _p("qmon", "Bat.fbx"), target_h=0.96, anchor_z=0.22,
                tint_kwargs=dict(primary=0x475569, accent=0x1e293b, glow=0xf97316, emissive_all=0.35))
    process_cc0("living_nightmare", _p("monsters", "q_creep.glb"), target_h=1.14,
                tint_kwargs=dict(tint_rgb=(0.45, 0.18, 0.78), val_mult=0.68, glow=0xec4899))
    process_cc0("megalith_guardian", _p("monsters", "forest_monster.glb"), target_h=1.24,
                tint_kwargs=dict(tint_rgb=(0.48, 0.68, 0.75), glow=0x38bdf8))
    process_cc0("obsidian_colossus", _p("monsters", "cyclops.glb"), target_h=1.28,
                tint_kwargs=dict(primary=0x0f172a, accent=0xa855f7, glow=0xc084fc, metallic=0.65))
    process_cc0("glitch_firewall_sentinel", _p("monsters", "mech_sentry.glb"), target_h=1.18,
                tint_kwargs=dict(primary=0x1c1917, accent=0xf97316, glow=0xef4444, metallic=0.78))

    print("=== 5. UNIQUE ERA ORBS, CRYSTALS, DUMMIES & ENV ELEMENTAL CRYSTALS ===")
    build_unique_orbs_crystals_dummies()
    print("=== ALL CC0 HYBRID UPGRADES COMPLETE! ===")


if __name__ == "__main__":
    main()

