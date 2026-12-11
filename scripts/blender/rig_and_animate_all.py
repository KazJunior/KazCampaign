r"""
Universal Blender 5.3 Rigging & Animation Pipeline for KazCampaign:
  - Remaining 25 Hero Classes (skipping the 4 starters already hand-choreographed in rig_and_animate_starters.py)
  - All 90 Monsters & Bosses (both multi-part sculpted bosses and single-mesh creatures via smooth spatial skinning)

Usage:
  D:\RKHJ\blender\blender.exe --background --python scripts/blender/rig_and_animate_all.py -- --mode heroes
  D:\RKHJ\blender\blender.exe --background --python scripts/blender/rig_and_animate_all.py -- --mode enemies
  D:\RKHJ\blender\blender.exe --background --python scripts/blender/rig_and_animate_all.py -- --mode all
"""

import hashlib
import json
import math
import os
import sys
import bpy
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))
SKINS_DIR = os.path.join(MODELS_DIR, "skins")
MANIFEST_PATH = os.path.join(SCRIPT_DIR, "unit_skills_manifest.json")
SKINS_MANIFEST_PATH = os.path.join(SCRIPT_DIR, "skins_manifest.json")
STARTERS = {"warrior", "archer", "mage", "cleric"}
FPS = 24


def d2r(deg: float) -> float:
    return math.radians(deg)


def stable_hash(text: str) -> int:
    return int(hashlib.md5(text.encode("utf-8")).hexdigest()[:8], 16)


# ==============================================================================
# 1. ARCHETYPE DETECTION (Locomotion + Creature Body Type)
# ==============================================================================
def detect_body_archetype(avatar_key: str, entry: dict) -> str:
    k = avatar_key.lower()
    role = (entry.get("role") or "").lower()
    if any(w in k for w in ("worm", "tentacle", "serpente", "orbe", "eye", "cristal", "crystal", "dead_pixel", "reboot_terminal", "totem_", "torreta_", "bobina_", "barril_")):
        return "serpent_orb"
    if any(w in k for w in ("specter", "wraith", "siren", "seraph", "drone", "parasite", "stalker", "nightmare", "herald", "error_weaver", "aberration", "shadow", "phantom", "spirit", "espirito")):
        return "float"
    if any(w in k for w in ("hound", "lizard", "quimera", "mimic", "spider", "wolf", "lobo", "beast")):
        return "beast"
    if entry.get("isBoss") or any(w in k for w in ("golem", "colossus", "titan", "tita", "behemoth", "guardian", "guardiao", "automaton", "praetorian", "megalith", "boss")):
        return "heavy"
    if any(w in k for w in ("assassin", "shinobi", "dancarina", "bard", "archer", "sniper", "goblin", "kobold", "rabbit")):
        return "agile"
    if any(w in k for w in ("mage", "necromancer", "druid", "cleric", "invocador", "xama", "cartomante", "alquimista", "pyromancer", "cultist", "scribe", "weaver")):
        return "float"
    if "tanque" in role or "pesad" in role or any(w in k for w in ("paladin", "cavaleiro", "berserker", "lancer", "orc", "knight", "templar", "inquisitor", "executioner", "ceifador", "canhoneiro", "artifice", "blacksmith", "valkyrie", "slayer")):
        return "heavy"
    return "standard"


# ==============================================================================
# 2. MULTI-MESH PART CLASSIFIER + SINGLE-MESH SMOOTH SPATIAL SKINNING
# ==============================================================================
def classify_mesh_to_bone(obj: bpy.types.Object, mn: Vector, mx: Vector, is_serpent: bool) -> str:
    name = obj.name.lower()
    if "." in name:
        base, tail = name.rsplit(".", 1)
        if tail.isdigit():
            name = base

    # 1. Pedestal / ground aura / floor swirl props stay anchored on Root
    if name.startswith(("base_", "pedestal", "ground_", "sk_ground_aura", "wind_vortex")):
        return "Root"

    if is_serpent:
        bbox = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        center = sum(bbox, Vector()) / 8.0
        nz = (center.z - mn.z) / max(0.001, mx.z - mn.z)
        if nz > 0.62:
            return "Head"
        if nz > 0.28:
            return "Spine"
        return "Hips"

    # 2. Explicit skin 3D accessories (sk_*) so they never shatter across random bones
    if name.startswith("sk_"):
        if name == "sk_cape" or name.startswith(("sk_wing_", "sk_dwing_", "sk_ribbon_")):
            return "Cape"
        if name.startswith(("sk_pauld_", "sk_cry_pauld")):
            return "Arm_R" if name.endswith("_-1") else "Arm_L"
        if name.startswith(("sk_halo", "sk_crown", "sk_ice_", "sk_crest", "sk_kabuto", "sk_horn", "sk_antler", "sk_blossom", "sk_w_ear", "sk_top_prism")):
            return "Head"
        if name.startswith("sk_sun_ray_"):
            # Sun disc rays belong with sk_sun_ring on Spine; aurora dawn rays frame the head halo
            return "Spine" if bpy.data.objects.get("sk_sun_ring") is not None else "Head"
        return "Spine"

    # 3. High-priority overrides that would otherwise collide with prefix/suffix rules
    if name in ("capelet", "cloak_brooch", "collar_r", "collar_l", "pouch_r", "herb_pouch", "pouch_sprig"):
        return "Spine"
    if name.startswith(("bow_knot", "bow_loop", "rleg_")):
        return "Spine"
    if name == "horse_tail":
        return "Cape"
    if name.startswith(("horse_", "hear_", "heye_", "saddle", "rider_cuirass")):
        return "Spine"
    if name.startswith("rbook_"):
        return "Arm_L"

    # 4. Right leg (-X / _-1 / _r) vs Left leg (+X / _1 / _l)
    if any(name.startswith(p) for p in (
        "boot_-1", "boot_r", "boot_cuff_-1", "boot_toe_-1", "greave_-1", "greave_r",
        "knee_-1", "knee_r", "thigh_-1", "thigh_r", "cuff_-1", "leg_-1", "leg_r",
        "leg_wrap_-1", "shin_-1", "shin_r", "tabi_-1", "shoe_-1", "shoe_r",
        "slipper_-1", "ribbon_wrap_-1", "foot_-1", "foot_r", "kusazuri_-1",
        "hleg_br", "hleg_fr", "hhoof_br", "hhoof_fr",
    )):
        return "Leg_R"
    if any(name.startswith(p) for p in (
        "boot_1", "boot_l", "boot_cuff_1", "boot_toe_1", "greave_1", "greave_l",
        "knee_1", "knee_l", "thigh_1", "thigh_l", "cuff_1", "leg_1", "leg_l",
        "leg_wrap_1", "shin_1", "shin_l", "tabi_1", "shoe_1", "shoe_l",
        "slipper_1", "ribbon_wrap_1", "foot_1", "foot_l", "kusazuri_1",
        "hleg_bl", "hleg_fl", "hhoof_bl", "hhoof_fl",
    )):
        return "Leg_L"

    # 5. Cape / Cloak / Wings / Tail
    if any(name.startswith(p) for p in (
        "cape", "cloak", "rcape", "half_cape", "back_cloak", "veil_drape",
        "wing", "tail", "mantle_back", "scarf_tail", "w_tail",
    )):
        return "Cape"

    # 6. Head & facial features / hats / helms / hair
    head_prefixes = (
        "head", "face", "nose", "eye", "iris", "amber", "pupil", "catch", "blush", "brow",
        "ear", "hair", "bob_lock", "lav_lock", "lock_", "bang", "wbang", "ponytail", "bun_",
        "beard", "c_beard", "druid_beard", "stache", "mustache", "menpo_mask", "spirit_mask",
        "mpaint_", "meye_", "helm", "bhelm", "dhelm", "ehelm", "rhead", "rhelm", "rvisor",
        "rplume", "reye_", "rcat_", "hwing_", "visor", "vslit", "plume", "crest", "crown",
        "horn", "bhorn", "nhorn", "hood", "ranger_hood", "assassin_hood", "wiz_hat", "hat",
        "what_", "cav_hat", "tricorne", "tri_trim", "eyepatch", "monocle", "tac_mask",
        "veil", "circlet", "halo", "vital_halo", "void_halo", "omni_halo", "omni_crest",
        "omni_crown", "mask", "goggle", "gog_", "glens_", "bandana", "espike", "hspike",
        "v_band", "vfin_", "ice_band", "icrk_", "mitre", "kabuto", "cres_", "v_iris",
        "g_iris", "neye", "soul_eye", "headband", "hb_", "ninja_cowl", "ninja_mask",
        "antler", "wood_wreath", "wreath_leaf", "feather_", "tech_lens", "tech_visor",
        "rage_", "note_",
    )
    if any(name.startswith(p) for p in head_prefixes) or "_hood" in name or "_hat" in name or "_helm" in name:
        return "Head"

    # 7. Right Arm (-X) & right weapons
    right_prefixes = (
        "arm_r", "rarm_r", "gaunt_r", "rgaunt_r", "glove_r", "hand_r", "fist_r", "cuff_r", "wrist_r",
        "pauld_-1", "pauld_r", "pauld_trim_-1", "pauld_gem_-1", "pauldron_-1", "rpauld_-1",
        "bpauld_-1", "pspk_-1", "pwing_-1", "sh_guard_-1", "sode_-1", "sode_tr_-1",
        "shoulder_r", "shoulder_-1", "sw_", "sword", "light_blade", "sun_sword", "void_katana",
        "blade_r", "dagger_r", "staff", "st_wing", "st_skull", "st_seye", "necro_staff",
        "totem_staff", "tst_", "sst_", "sum_staff", "rst_", "rune_staff", "ost_", "omni_staff",
        "ist_", "ice_staff", "wst_", "wwing_", "wind_staff", "volt_staff", "t_orb", "tcoil_",
        "spear", "lance", "joust_lance", "halberd", "axe", "hammer", "mace", "scythe", "wand",
        "gun", "rifle", "sniper", "r_stock", "r_body", "r_barrel", "r_muzzle", "r_scope", "r_slens",
        "cannon", "cband", "cmuzzle", "blaster_", "lute", "harp", "flask_r", "flask_neck",
        "katana", "kunai_", "rap_fut", "rap_cup_r",
    )
    if any(name.startswith(p) for p in right_prefixes) or name.endswith("_r"):
        return "Arm_R"

    # 8. Left Arm (+X) & left gear
    left_prefixes = (
        "arm_l", "rarm_l", "gaunt_l", "rgaunt_l", "glove_l", "hand_l", "fist_l", "cuff_l", "wrist_l",
        "pauld_1", "pauld_l", "pauld_trim_1", "pauld_gem_1", "pauldron_1", "rpauld_1",
        "bpauld_1", "pspk_1", "pwing_1", "sh_guard_1", "sode_1", "sode_tr_1",
        "shoulder_l", "shoulder_1", "bow_pauldron", "shield", "holy_shield", "cav_shield",
        "arcane_sigil", "sigil_core", "recurve_bow", "bow", "arrow", "fireball", "fb_tongue",
        "tome", "book", "s_book", "s_seal", "orb_l", "soul_orb", "soul_wisp", "prism_orb",
        "lantern", "dagger_l", "blade_l", "tanto_", "shuriken_", "saya", "wrench_",
        "keg", "kr1", "kr2", "card", "tarot", "flask_l", "vial_l", "potion", "hourglass",
        "mini_totem", "mt_eye", "rap_past", "rap_cup_l", "hand_bolt", "hand_ice", "hand_gale",
        "palm_blossom", "palm_calyx",
    )
    if any(name.startswith(p) for p in left_prefixes) or name.endswith("_l"):
        return "Arm_L"

    # 9. Torso / Spine
    spine_prefixes = (
        "cuirass", "chest", "torso", "body", "belt", "buckle", "skull_buckle", "tasset", "tunic",
        "bodice", "doublet", "robe", "coat", "vest", "shirt", "jacket", "skirt", "gown", "tutu_",
        "kilt", "tabard", "front_panel", "panel_", "mantle", "fur_mantle", "stole", "sash", "obi",
        "clasp", "quiver", "q_arr", "q_fletch", "collar", "neck", "chain_", "armor", "cross_h",
        "cross_v", "xstrap", "pack_base", "tank_", "tcap_", "mech_pack", "back_gear", "back_saya",
        "back_hilt", "back_tsuba", "puff_sleeve", "corset_", "hem_leaf", "mantle_leaf",
        "tcard_", "el_crys_", "rtab_", "sray_", "sun_halo", "mini_drone", "drone_", "wolf_",
        "w_ear_", "gpx_", "gslice_", "g_scarf", "scarf_neck", "w_scarf", "bead_",
    )
    if any(name.startswith(p) for p in spine_prefixes):
        return "Spine"

    # Geometric fallback using bounding box center relative to full model bounds
    bbox = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    center = sum(bbox, Vector()) / 8.0
    h = max(0.001, mx.z - mn.z)
    w = max(0.001, mx.x - mn.x)
    nz = (center.z - mn.z) / h
    nx = (center.x - (mn.x + mx.x) * 0.5) / (w * 0.5)

    if nz > 0.58:
        return "Head"
    if nz < 0.24:
        return "Leg_R" if nx < 0 else "Leg_L"
    if nx < -0.45:
        return "Arm_R"
    if nx > 0.45:
        return "Arm_L"
    return "Spine"


def bind_single_mesh_smoothly(mesh_obj: bpy.types.Object, arm_obj: bpy.types.Object, mn: Vector, mx: Vector, is_serpent: bool):
    """
    For single-mesh creatures (e.g., goblin, hell_hound, lava_worm, madness_eye),
    assign smooth spatial vertex weights across the armature bones so the whole creature
    bends, strides, lunges, and recoils organically instead of moving as a stiff statue.
    """
    h = max(0.001, mx.z - mn.z)
    cx = (mn.x + mx.x) * 0.5
    half_w = max(0.15, (mx.x - mn.x) * 0.5)

    bone_names = ["Hips", "Spine", "Head", "Leg_R", "Leg_L", "Arm_R", "Arm_L", "Cape"]
    vgs = {bn: mesh_obj.vertex_groups.new(name=bn) for bn in bone_names}

    for v in mesh_obj.data.vertices:
        co = mesh_obj.matrix_world @ v.co
        nz = (co.z - mn.z) / h
        nx = (co.x - cx) / half_w

        weights = {}
        if is_serpent:
            # Smooth 3-segment vertical wave (Hips -> Spine -> Head)
            if nz < 0.35:
                t = max(0.0, min(1.0, (nz - 0.15) / 0.20))
                weights["Hips"] = 1.0 - t
                weights["Spine"] = t
            elif nz < 0.68:
                t = max(0.0, min(1.0, (nz - 0.45) / 0.23))
                weights["Spine"] = 1.0 - t
                weights["Head"] = t
            else:
                weights["Head"] = 1.0
        else:
            if nz < 0.28:
                # Legs with smooth blend into Hips near waist
                leg_bone = "Leg_R" if nx < 0 else "Leg_L"
                hip_blend = max(0.0, min(1.0, (nz - 0.18) / 0.10))
                weights[leg_bone] = 1.0 - hip_blend * 0.65
                weights["Hips"] = hip_blend * 0.65
            elif nz > 0.62:
                # Head with smooth neck blend into Spine
                neck_blend = max(0.0, min(1.0, (0.70 - nz) / 0.08))
                weights["Head"] = 1.0 - neck_blend * 0.4
                weights["Spine"] = neck_blend * 0.4
            elif abs(nx) > 0.52 and 0.32 <= nz <= 0.64:
                # Left/Right arms with smooth shoulder blend
                arm_bone = "Arm_R" if nx < 0 else "Arm_L"
                arm_t = max(0.0, min(1.0, (abs(nx) - 0.52) / 0.22))
                weights[arm_bone] = 0.35 + 0.65 * arm_t
                weights["Spine"] = 1.0 - weights[arm_bone]
            else:
                # Torso / Spine
                weights["Spine"] = 1.0

        total_w = sum(weights.values()) or 1.0
        for bn, wval in weights.items():
            if wval > 0.001:
                vgs[bn].add([v.index], wval / total_w, "REPLACE")

    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    mesh_obj.parent = arm_obj
    mesh_obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()


# ==============================================================================
# 3. RIGGING & ACTION BUILDER
# ==============================================================================
def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_and_prepare_meshes(glb_path: str):
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=glb_path)
    bpy.context.view_layer.update()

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
    for o in list(bpy.data.objects):
        if o not in mesh_set:
            bpy.data.objects.remove(o, do_unlink=True)

    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)

    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    if meshes:
        bpy.context.view_layer.objects.active = meshes[0]
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    bpy.context.view_layer.update()
    return meshes


def create_universal_armature(meshes, avatar_key: str, archetype: str) -> bpy.types.Object:
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
            mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)

    h = max(0.4, mx.z - mn.z)
    cx = (mn.x + mx.x) * 0.5
    cy = (mn.y + mx.y) * 0.5
    half_w = max(0.18, (mx.x - mn.x) * 0.5)
    z0 = mn.z

    arm_data = bpy.data.armatures.new(f"{avatar_key}_RigData")
    arm_obj = bpy.data.objects.new(f"{avatar_key}_Rig", arm_data)
    bpy.context.scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj

    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def add_bone(bname, head, tail, parent=None):
        b = eb.new(bname)
        b.head = Vector(head)
        b.tail = Vector(tail)
        b.use_connect = False
        if parent is not None:
            b.parent = eb[parent]
        return b

    add_bone("Root",  (cx, cy, z0),            (cx, cy, z0 + 0.14 * h))
    add_bone("Hips",  (cx, cy, z0 + 0.23 * h), (cx, cy, z0 + 0.33 * h), "Root")
    add_bone("Spine", (cx, cy, z0 + 0.33 * h), (cx, cy, z0 + 0.53 * h), "Hips")
    add_bone("Head",  (cx, cy, z0 + 0.56 * h), (cx, cy, z0 + 0.86 * h), "Spine")
    add_bone("Cape",  (cx, cy + 0.14 * h, z0 + 0.46 * h), (cx, cy + 0.24 * h, z0 + 0.16 * h), "Spine")
    add_bone("Leg_R", (cx - 0.32 * half_w, cy, z0 + 0.22 * h), (cx - 0.32 * half_w, cy, z0 + 0.03 * h), "Hips")
    add_bone("Leg_L", (cx + 0.32 * half_w, cy, z0 + 0.22 * h), (cx + 0.32 * half_w, cy, z0 + 0.03 * h), "Hips")
    add_bone("Arm_R", (cx - 0.55 * half_w, cy, z0 + 0.45 * h), (cx - 0.85 * half_w, cy - 0.12 * h, z0 + 0.36 * h), "Spine")
    add_bone("Arm_L", (cx + 0.55 * half_w, cy, z0 + 0.45 * h), (cx + 0.85 * half_w, cy - 0.12 * h, z0 + 0.36 * h), "Spine")

    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"

    is_serpent = archetype == "serpent_orb"
    if len(meshes) == 1:
        bind_single_mesh_smoothly(meshes[0], arm_obj, mn, mx, is_serpent)
    else:
        for m in meshes:
            bone_name = classify_mesh_to_bone(m, mn, mx, is_serpent)
            vg = m.vertex_groups.new(name=bone_name)
            all_verts = [v.index for v in m.data.vertices]
            if all_verts:
                vg.add(all_verts, 1.0, "REPLACE")
            mod = m.modifiers.new(name="Armature", type="ARMATURE")
            mod.object = arm_obj
            m.parent = arm_obj
            m.matrix_parent_inverse = arm_obj.matrix_world.inverted()

    return arm_obj


def reset_pose(arm_obj: bpy.types.Object):
    for pb in arm_obj.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)


def create_action_from_poses(arm_obj: bpy.types.Object, action_name: str, keyframes: list, total_frames: int):
    if not arm_obj.animation_data:
        arm_obj.animation_data_create()

    action = bpy.data.actions.new(name=action_name)
    action.use_fake_user = True
    arm_obj.animation_data.action = action

    if hasattr(action, "slots") and len(action.slots) == 0:
        try:
            slot = action.slots.new(id_type="OBJECT", name=arm_obj.name)
            arm_obj.animation_data.action_slot = slot
        except Exception:
            pass
    elif hasattr(action, "slots") and len(action.slots) > 0:
        try:
            arm_obj.animation_data.action_slot = action.slots[0]
        except Exception:
            pass

    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = total_frames

    for frame, pose_dict in keyframes:
        bpy.context.scene.frame_set(frame)
        reset_pose(arm_obj)
        for bone_name, tr in pose_dict.items():
            pb = arm_obj.pose.bones.get(bone_name)
            if not pb:
                continue
            if "loc" in tr:
                pb.location = Vector(tr["loc"])
            if "rot" in tr:
                rx, ry, rz = tr["rot"]
                pb.rotation_euler = Euler((d2r(rx), d2r(ry), d2r(rz)), "XYZ")
            if "scale" in tr:
                pb.scale = Vector(tr["scale"])

        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="location", frame=frame)
            pb.keyframe_insert(data_path="rotation_euler", frame=frame)
            if pb.scale != Vector((1.0, 1.0, 1.0)):
                pb.keyframe_insert(data_path="scale", frame=frame)

    track = arm_obj.animation_data.nla_tracks.new()
    track.name = action_name
    strip = track.strips.new(action_name, 1, action)
    strip.action_frame_start = 1
    strip.action_frame_end = total_frames
    arm_obj.animation_data.action = None
    reset_pose(arm_obj)
    return action


def root_tr(fwd=0.0, up=0.0, side=0.0, pitch=0.0, yaw=0.0, roll=0.0, scale=None):
    d = {"loc": (side, up, fwd), "rot": (pitch, yaw, roll)}
    if scale is not None:
        d["scale"] = scale
    return d


# ==============================================================================
# 4. CORE ANIMATIONS BY ARCHETYPE
# ==============================================================================
def build_core_idle(archetype: str, seed: int, avatar_key: str = ""):
    sway = 3 + (seed % 4)
    if "sniper" in avatar_key.lower():
        # Two-handed rifle stance: keep both arms subtly synced so left hand stays locked under the foregrip
        return 40, [
            (1,  {"Spine": {"rot": (1.5, -2, 0)}, "Head": {"rot": (0, 2, 0)}, "Arm_R": {"rot": (1.5, 0, -1)}, "Arm_L": {"rot": (1.5, 0, 1)}, "Cape": {"rot": (4, 0, 0)}}),
            (20, {"Root": root_tr(up=0.018), "Spine": {"rot": (-2.0, 2, 0)}, "Head": {"rot": (1.5, -2, 0)}, "Arm_R": {"rot": (-1.5, 0, -1)}, "Arm_L": {"rot": (-1.5, 0, 1)}, "Cape": {"rot": (10, 0, 0)}}),
            (40, {"Spine": {"rot": (1.5, -2, 0)}, "Head": {"rot": (0, 2, 0)}, "Arm_R": {"rot": (1.5, 0, -1)}, "Arm_L": {"rot": (1.5, 0, 1)}, "Cape": {"rot": (4, 0, 0)}}),
        ]
    if archetype == "serpent_orb":
        return 40, [
            (1,  {"Root": root_tr(up=0.02), "Spine": {"rot": (4, -sway, 0)}, "Head": {"rot": (-4, sway, 0)}}),
            (20, {"Root": root_tr(up=0.08), "Spine": {"rot": (-4, sway, 0)}, "Head": {"rot": (6, -sway, 0)}}),
            (40, {"Root": root_tr(up=0.02), "Spine": {"rot": (4, -sway, 0)}, "Head": {"rot": (-4, sway, 0)}}),
        ]
    if archetype == "float":
        return 40, [
            (1,  {"Root": root_tr(up=0.02), "Spine": {"rot": (2, -3, 0)}, "Arm_R": {"rot": (4, 0, -4)}, "Arm_L": {"rot": (4, 0, 4)}, "Cape": {"rot": (6, 0, 0)}}),
            (20, {"Root": root_tr(up=0.075), "Spine": {"rot": (-4, 3, 0)}, "Head": {"rot": (3, -3, 0)}, "Arm_R": {"rot": (-10, 0, -10)}, "Arm_L": {"rot": (-10, 0, 10)}, "Cape": {"rot": (16, 0, 0)}}),
            (40, {"Root": root_tr(up=0.02), "Spine": {"rot": (2, -3, 0)}, "Arm_R": {"rot": (4, 0, -4)}, "Arm_L": {"rot": (4, 0, 4)}, "Cape": {"rot": (6, 0, 0)}}),
        ]
    if archetype == "beast":
        return 36, [
            (1,  {"Root": root_tr(up=0.0, pitch=4), "Spine": {"rot": (4, 0, 0)}, "Head": {"rot": (-6, -4, 0)}, "Cape": {"rot": (8, -6, 0)}}),
            (18, {"Root": root_tr(up=0.025, pitch=1), "Spine": {"rot": (-2, 0, 0)}, "Head": {"rot": (-2, 5, 0)}, "Cape": {"rot": (14, 6, 0)}}),
            (36, {"Root": root_tr(up=0.0, pitch=4), "Spine": {"rot": (4, 0, 0)}, "Head": {"rot": (-6, -4, 0)}, "Cape": {"rot": (8, -6, 0)}}),
        ]
    bob = 0.018 if archetype == "heavy" else 0.024
    return 40, [
        (1,  {"Spine": {"rot": (2, 0, 0)}, "Arm_R": {"rot": (4, 0, -4)}, "Arm_L": {"rot": (6, 4, 4)}, "Cape": {"rot": (4, 0, 0)}}),
        (20, {"Root": root_tr(up=bob), "Spine": {"rot": (-3, sway, 0)}, "Head": {"rot": (2, -sway, 0)}, "Arm_R": {"rot": (-5, 0, -8)}, "Arm_L": {"rot": (10, 6, 8)}, "Cape": {"rot": (11, 0, 0)}}),
        (40, {"Spine": {"rot": (2, 0, 0)}, "Arm_R": {"rot": (4, 0, -4)}, "Arm_L": {"rot": (6, 4, 4)}, "Cape": {"rot": (4, 0, 0)}}),
    ]


def build_core_walk(archetype: str, avatar_key: str = ""):
    if "sniper" in avatar_key.lower():
        # Tactical rifle-ready jog: legs stride while both arms stay braced together on the rifle
        return 24, [
            (1,  {"Root": root_tr(up=0.0, pitch=9), "Leg_R": {"rot": ( 28, 0, 0)}, "Leg_L": {"rot": (-28, 0, 0)}, "Arm_R": {"rot": (4, 0, 0)}, "Arm_L": {"rot": (4, 0, 0)}, "Spine": {"rot": (4, -4, 0)}, "Head": {"rot": (-4, 4, 0)}, "Cape": {"rot": (18, 0, 0)}}),
            (7,  {"Root": root_tr(up=0.042, pitch=11), "Arm_R": {"rot": (-2, 0, 0)}, "Arm_L": {"rot": (-2, 0, 0)}, "Spine": {"rot": (2, 0, 0)}, "Head": {"rot": (-2, 0, 0)}, "Cape": {"rot": (26, 0, 0)}}),
            (13, {"Root": root_tr(up=0.0, pitch=9), "Leg_R": {"rot": (-28, 0, 0)}, "Leg_L": {"rot": ( 28, 0, 0)}, "Arm_R": {"rot": (4, 0, 0)}, "Arm_L": {"rot": (4, 0, 0)}, "Spine": {"rot": (4, 4, 0)}, "Head": {"rot": (-4, -4, 0)}, "Cape": {"rot": (18, 0, 0)}}),
            (19, {"Root": root_tr(up=0.042, pitch=11), "Arm_R": {"rot": (-2, 0, 0)}, "Arm_L": {"rot": (-2, 0, 0)}, "Spine": {"rot": (2, 0, 0)}, "Head": {"rot": (-2, 0, 0)}, "Cape": {"rot": (26, 0, 0)}}),
            (24, {"Root": root_tr(up=0.0, pitch=9), "Leg_R": {"rot": ( 28, 0, 0)}, "Leg_L": {"rot": (-28, 0, 0)}, "Arm_R": {"rot": (4, 0, 0)}, "Arm_L": {"rot": (4, 0, 0)}, "Spine": {"rot": (4, -4, 0)}, "Head": {"rot": (-4, 4, 0)}, "Cape": {"rot": (18, 0, 0)}}),
        ]
    if archetype == "serpent_orb":
        return 24, [
            (1,  {"Root": root_tr(up=0.05, pitch=10, yaw=-10), "Spine": {"rot": (6, -14, 0)}, "Head": {"rot": (-6, 12, 0)}}),
            (7,  {"Root": root_tr(up=0.10, pitch=12, yaw=0),   "Spine": {"rot": (4, 0, 0)},   "Head": {"rot": (-4, 0, 0)}}),
            (13, {"Root": root_tr(up=0.05, pitch=10, yaw=10),  "Spine": {"rot": (6, 14, 0)},  "Head": {"rot": (-6, -12, 0)}}),
            (19, {"Root": root_tr(up=0.10, pitch=12, yaw=0),   "Spine": {"rot": (4, 0, 0)},   "Head": {"rot": (-4, 0, 0)}}),
            (24, {"Root": root_tr(up=0.05, pitch=10, yaw=-10), "Spine": {"rot": (6, -14, 0)}, "Head": {"rot": (-6, 12, 0)}}),
        ]
    if archetype == "beast":
        return 20, [
            (1,  {"Root": root_tr(up=0.02, pitch=14), "Leg_R": {"rot": (34, 0, 0)}, "Leg_L": {"rot": (-28, 0, 0)}, "Arm_R": {"rot": (-32, 0, 0)}, "Arm_L": {"rot": (32, 0, 0)}, "Spine": {"rot": (8, 0, 0)}, "Cape": {"rot": (22, 0, 0)}}),
            (6,  {"Root": root_tr(up=0.09, pitch=8),  "Leg_R": {"rot": (-10, 0, 0)}, "Leg_L": {"rot": (-10, 0, 0)}, "Arm_R": {"rot": (12, 0, 0)}, "Arm_L": {"rot": (12, 0, 0)}, "Spine": {"rot": (-4, 0, 0)}, "Cape": {"rot": (32, 0, 0)}}),
            (11, {"Root": root_tr(up=0.02, pitch=14), "Leg_R": {"rot": (-28, 0, 0)}, "Leg_L": {"rot": (34, 0, 0)}, "Arm_R": {"rot": (32, 0, 0)}, "Arm_L": {"rot": (-32, 0, 0)}, "Spine": {"rot": (8, 0, 0)}, "Cape": {"rot": (22, 0, 0)}}),
            (16, {"Root": root_tr(up=0.09, pitch=8),  "Leg_R": {"rot": (10, 0, 0)}, "Leg_L": {"rot": (10, 0, 0)}, "Arm_R": {"rot": (-12, 0, 0)}, "Arm_L": {"rot": (-12, 0, 0)}, "Spine": {"rot": (-4, 0, 0)}, "Cape": {"rot": (32, 0, 0)}}),
            (20, {"Root": root_tr(up=0.02, pitch=14), "Leg_R": {"rot": (34, 0, 0)}, "Leg_L": {"rot": (-28, 0, 0)}, "Arm_R": {"rot": (-32, 0, 0)}, "Arm_L": {"rot": (32, 0, 0)}, "Spine": {"rot": (8, 0, 0)}, "Cape": {"rot": (22, 0, 0)}}),
        ]

    params = {
        "heavy":    (24, 20, 0.035, 8),
        "agile":    (34, 30, 0.055, 13),
        "float":    (14, 16, 0.065, 9),
        "standard": (26, 22, 0.042, 9),
    }
    stride, arm_sw, bob, lean = params.get(archetype, params["standard"])
    return 24, [
        (1,  {"Root": root_tr(up=0.0, pitch=lean), "Leg_R": {"rot": ( stride, 0, 0)}, "Leg_L": {"rot": (-stride, 0, 0)}, "Arm_R": {"rot": (-arm_sw, 0, 0)}, "Arm_L": {"rot": ( arm_sw, 0, 0)}, "Spine": {"rot": (4, -6, 0)}, "Head": {"rot": (-4, 4, 0)}, "Cape": {"rot": (18, 0, 0)}}),
        (7,  {"Root": root_tr(up=bob, pitch=lean + 2), "Spine": {"rot": (2, 0, 0)}, "Head": {"rot": (-2, 0, 0)}, "Cape": {"rot": (26, 0, 0)}}),
        (13, {"Root": root_tr(up=0.0, pitch=lean), "Leg_R": {"rot": (-stride, 0, 0)}, "Leg_L": {"rot": ( stride, 0, 0)}, "Arm_R": {"rot": ( arm_sw, 0, 0)}, "Arm_L": {"rot": (-arm_sw, 0, 0)}, "Spine": {"rot": (4, 6, 0)}, "Head": {"rot": (-4, -4, 0)}, "Cape": {"rot": (18, 0, 0)}}),
        (19, {"Root": root_tr(up=bob, pitch=lean + 2), "Spine": {"rot": (2, 0, 0)}, "Head": {"rot": (-2, 0, 0)}, "Cape": {"rot": (26, 0, 0)}}),
        (24, {"Root": root_tr(up=0.0, pitch=lean), "Leg_R": {"rot": ( stride, 0, 0)}, "Leg_L": {"rot": (-stride, 0, 0)}, "Arm_R": {"rot": (-arm_sw, 0, 0)}, "Arm_L": {"rot": ( arm_sw, 0, 0)}, "Spine": {"rot": (4, -6, 0)}, "Head": {"rot": (-4, 4, 0)}, "Cape": {"rot": (18, 0, 0)}}),
    ]


def build_core_attack(avatar_key: str, entry: dict, archetype: str):
    k = avatar_key.lower()
    rng = entry.get("range", 1)
    if archetype == "serpent_orb":
        return 18, [
            (1,  {}),
            (6,  {"Root": root_tr(fwd=-0.10, up=0.06, pitch=-18), "Spine": {"rot": (-22, 0, 0)}, "Head": {"rot": (-18, 0, 0)}}),
            (11, {"Root": root_tr(fwd=0.28, up=0.04, pitch=26), "Spine": {"rot": (30, 0, 0)}, "Head": {"rot": (20, 0, 0)}}),
            (18, {}),
        ]
    if any(w in k for w in ("sniper", "canhoneiro", "gunner", "artifice")):
        return 18, [
            (1,  {}),
            (6,  {"Root": root_tr(fwd=-0.04, yaw=-22), "Spine": {"rot": (4, -18, 0)}, "Head": {"rot": (0, 34, 0)}, "Arm_R": {"rot": (58, 12, -8)}, "Arm_L": {"rot": (48, -14, 8)}}),
            (10, {"Root": root_tr(fwd=-0.14, up=0.04, pitch=-12, yaw=-18), "Spine": {"rot": (-14, -12, 0)}, "Arm_R": {"rot": (74, 8, -12)}, "Arm_L": {"rot": (62, -12, 10)}, "Cape": {"rot": (26, 0, 0)}}),
            (18, {}),
        ]
    if archetype == "float" or rng >= 3:
        return 20, [
            (1,  {}),
            (7,  {"Root": root_tr(fwd=-0.05, up=0.05, yaw=-18), "Spine": {"rot": (-10, -16, 0)}, "Arm_R": {"rot": (-66, 0, -16)}, "Arm_L": {"rot": (-28, 0, 20)}}),
            (12, {"Root": root_tr(fwd=0.14, up=0.06, pitch=12, yaw=18), "Spine": {"rot": (16, 20, 0)}, "Arm_R": {"rot": (72, 0, 8)}, "Arm_L": {"rot": (54, 0, -8)}, "Cape": {"rot": (28, 0, 0)}}),
            (20, {}),
        ]
    if archetype == "beast":
        return 18, [
            (1,  {}),
            (5,  {"Root": root_tr(fwd=-0.08, up=-0.06, pitch=16), "Spine": {"rot": (14, 0, 0)}, "Head": {"rot": (-18, 0, 0)}}),
            (10, {"Root": root_tr(fwd=0.30, up=0.12, pitch=20), "Spine": {"rot": (24, 12, 0)}, "Head": {"rot": (18, 0, 0)}, "Arm_R": {"rot": (78, 0, -14)}, "Arm_L": {"rot": (78, 0, 14)}, "Cape": {"rot": (38, 0, 0)}}),
            (18, {}),
        ]
    # Melee strike (heavy / agile / standard)
    return 18, [
        (1,  {}),
        (6,  {"Root": root_tr(fwd=-0.06, up=0.02, yaw=-26), "Spine": {"rot": (-12, -24, 0)}, "Head": {"rot": (4, 20, 0)}, "Arm_R": {"rot": (-92, -10, -18)}, "Arm_L": {"rot": (16, 16, 12)}, "Cape": {"rot": (18, 0, 0)}}),
        (10, {"Root": root_tr(fwd=0.24, up=0.0, pitch=14, yaw=30), "Spine": {"rot": (20, 32, 0)}, "Head": {"rot": (-8, -24, 0)}, "Arm_R": {"rot": (82, 16, 16)}, "Arm_L": {"rot": (-22, -16, 24)}, "Leg_R": {"rot": (-18, 0, 0)}, "Leg_L": {"rot": (20, 0, 0)}, "Cape": {"rot": (36, 0, 0)}}),
        (18, {}),
    ]


def build_core_hit():
    return 12, [
        (1, {}),
        (3, {"Root": root_tr(fwd=-0.10, up=0.03, pitch=-16), "Spine": {"rot": (-18, 12, 0)}, "Head": {"rot": (-22, -10, 8)}, "Arm_R": {"rot": (-26, 0, -20)}, "Arm_L": {"rot": (-20, 0, 20)}, "Cape": {"rot": (-14, 0, 0)}}),
        (7, {"Root": root_tr(fwd=-0.05, pitch=-6), "Spine": {"rot": (-6, 4, 0)}, "Head": {"rot": (-8, -4, 2)}}),
        (12, {}),
    ]


def build_core_death():
    return 24, [
        (1,  {}),
        (6,  {"Root": root_tr(fwd=-0.06, up=0.04, pitch=-18), "Spine": {"rot": (-22, 10, 0)}, "Head": {"rot": (-26, 0, 12)}, "Arm_R": {"rot": (-35, 0, -25)}, "Arm_L": {"rot": (-30, 0, 25)}}),
        (14, {"Root": root_tr(fwd=-0.14, up=-0.14, pitch=-55, roll=10), "Spine": {"rot": (-16, 0, 8)}, "Head": {"rot": (-15, 0, 18)}, "Leg_R": {"rot": (25, 0, -10)}, "Leg_L": {"rot": (18, 0, 10)}, "Arm_R": {"rot": (-45, 0, -40)}, "Arm_L": {"rot": (-40, 0, 40)}, "Cape": {"rot": (-20, 0, 0)}}),
        (24, {"Root": root_tr(fwd=-0.20, up=-0.22, pitch=-86, roll=12), "Spine": {"rot": (-8, 0, 6)}, "Head": {"rot": (-6, 0, 14)}, "Leg_R": {"rot": (15, 0, -12)}, "Leg_L": {"rot": (12, 0, 12)}, "Arm_R": {"rot": (-20, 0, -55)}, "Arm_L": {"rot": (-15, 0, 55)}, "Cape": {"rot": (-10, 0, 0)}}),
    ]


# ==============================================================================
# 5. CHOREOGRAPHED PER-SKILL ANIMATION GENERATOR (24 DISTINCT PATTERNS + VARIATION)
# ==============================================================================
def build_skill_animation(skill: dict, avatar_key: str, archetype: str, skill_idx: int):
    sid = (skill.get("id") or "").lower()
    sname = (skill.get("name") or "").lower()
    desc = (skill.get("desc") or "").lower()
    cat = (skill.get("category") or "attack").lower()
    dmg = (skill.get("damageType") or "physical").lower()
    aoe = skill.get("aoeRadius") or 0
    rng = skill.get("rangeMax") or 1
    target_type = (skill.get("targetType") or "enemy").lower()
    text = f"{sid} {sname} {desc}"

    h = stable_hash(f"{avatar_key}:{sid}")
    # Deterministic per-skill variation so no two skills ever look identical
    sign = 1 if (h % 2 == 0) else -1
    var_yaw = ((h >> 3) % 15) - 7
    var_up = (((h >> 7) % 7) - 3) * 0.012
    var_arm = ((h >> 11) % 17) - 8

    # 1. Spinning / Whirlwind / Vortex / Dance / Cyclone
    if any(w in text for w in ("circular", "ciclone", "vortice", "redemoinho", "danca", "vendaval", "giro", "furacao", "tornado", "laminas", "lotus")):
        return 24, [
            (1,  {}),
            (4,  {"Root": root_tr(up=0.05 + var_up, yaw=-45 * sign), "Arm_R": {"rot": (15, 0, -86)}, "Arm_L": {"rot": (15, 0, 86)}, "Spine": {"rot": (10, -18 * sign, 0)}}),
            (10, {"Root": root_tr(up=0.14 + var_up, yaw=135 * sign), "Arm_R": {"rot": (10, 0, -94)}, "Arm_L": {"rot": (10, 0, 94)}, "Cape": {"rot": (50, 0, 0)}}),
            (16, {"Root": root_tr(up=0.10 + var_up, yaw=270 * sign), "Arm_R": {"rot": (10, 0, -90)}, "Arm_L": {"rot": (10, 0, 90)}, "Cape": {"rot": (46, 0, 0)}}),
            (20, {"Root": root_tr(up=0.02, yaw=360 * sign), "Arm_R": {"rot": (20, 0, -25)}, "Arm_L": {"rot": (20, 0, 25)}}),
            (24, {"Root": root_tr(yaw=360 * sign)}),
        ]

    # 2. Leap / Meteor / Cataclysm / Slam / Seismic / Drop / Ultimate Impact
    if any(w in text for w in ("salto", "sismic", "colapso", "cataclismo", "apocalipse", "meteoro", "cometa", "impacto", "esmag", "martelo", "terremoto", "juizo", "julgamento", "suprem")):
        return 28, [
            (1,  {}),
            (5,  {"Root": root_tr(up=-0.10, pitch=16), "Spine": {"rot": (18, 0, 0)}, "Arm_R": {"rot": (28, 0, -16)}, "Arm_L": {"rot": (28, 0, 16)}}),
            (12, {"Root": root_tr(fwd=0.14, up=0.42 + var_up, pitch=-18, yaw=var_yaw), "Spine": {"rot": (-24, -10 * sign, 0)}, "Head": {"rot": (-22, 0, 0)}, "Arm_R": {"rot": (-142 + var_arm, 0, -16)}, "Arm_L": {"rot": (-124 - var_arm, 0, 18)}, "Leg_R": {"rot": (-26, 0, 0)}, "Leg_L": {"rot": (24, 0, 0)}, "Cape": {"rot": (60, 0, 0)}}),
            (17, {"Root": root_tr(fwd=0.30, up=-0.10, pitch=28, yaw=-var_yaw), "Spine": {"rot": (36, 12 * sign, 0)}, "Head": {"rot": (-18, 0, 0)}, "Arm_R": {"rot": (102, 0, 12)}, "Arm_L": {"rot": (84, 0, -12)}, "Cape": {"rot": (62, 0, 0)}}),
            (23, {"Root": root_tr(fwd=0.18, up=-0.05, pitch=14), "Arm_R": {"rot": (72, 0, 6)}}),
            (28, {}),
        ]

    # 3. Dash / Blink / Teleport / Shadow Step / Charge / Lunge / Thrust / Pierce
    if any(w in text for w in ("passo", "teleporte", "investida", "estocada", "perfur", "avanco", "sombra", "ruptura", "glitch", "execucao", "assassinato", "corte_traicoeiro", "fenda")):
        return 22, [
            (1,  {}),
            (5,  {"Root": root_tr(fwd=-0.10, up=-0.06, pitch=22, yaw=-20 * sign), "Spine": {"rot": (18, -18 * sign, 0)}, "Arm_R": {"rot": (-58, 0, -24)}, "Arm_L": {"rot": (36, 0, 16)}, "Cape": {"rot": (42, 0, 0)}}),
            (11, {"Root": root_tr(fwd=0.38, up=0.04 + var_up, pitch=24, yaw=28 * sign), "Spine": {"rot": (26, 30 * sign, 0)}, "Head": {"rot": (-16, -24 * sign, 0)}, "Arm_R": {"rot": (88 + var_arm, 12, 10)}, "Arm_L": {"rot": (-34, 0, 26)}, "Leg_R": {"rot": (-32, 0, 0)}, "Leg_L": {"rot": (32, 0, 0)}, "Cape": {"rot": (56, 0, 0)}}),
            (16, {"Root": root_tr(fwd=0.22, pitch=10, yaw=12 * sign), "Arm_R": {"rot": (54, 0, 6)}}),
            (22, {}),
        ]

    # 4. Skyward Volley / Rain / Orbital / Starfall / Tempest
    if any(w in text for w in ("chuva", "tempestade", "orbital", "estelar", "ceus", "raio", "relampago", "trovao", "nevasca", "blizzard")):
        return 26, [
            (1,  {}),
            (8,  {"Root": root_tr(up=0.14 + var_up, pitch=-18, yaw=-18 * sign), "Spine": {"rot": (-24, -14 * sign, 0)}, "Head": {"rot": (-32, 20 * sign, 0)}, "Arm_R": {"rot": (-132 + var_arm, 0, -24)}, "Arm_L": {"rot": (-124, 0, 24)}, "Cape": {"rot": (36, 0, 0)}}),
            (15, {"Root": root_tr(up=0.28 + var_up, pitch=-24, yaw=10 * sign), "Spine": {"rot": (-28, 10 * sign, 0)}, "Head": {"rot": (-36, 0, 0)}, "Arm_R": {"rot": (-146, 0, -34)}, "Arm_L": {"rot": (-140, 0, 34)}, "Cape": {"rot": (48, 0, 0)}}),
            (20, {"Root": root_tr(fwd=0.12, up=0.04, pitch=16), "Arm_R": {"rot": (74, 0, 10)}, "Arm_L": {"rot": (66, 0, -10)}}),
            (26, {}),
        ]

    # 5. Beam / Breath / Cone / Sweeping Wave / Flamethrower / Song
    if any(w in text for w in ("sopro", "lanca_chamas", "onda", "feixe", "laser", "cone", "crescendo", "requiem", "sinfonia", "melodia", "canhao", "rajada", "varredura")):
        return 26, [
            (1,  {}),
            (6,  {"Root": root_tr(fwd=0.08, pitch=10, yaw=36 * sign), "Spine": {"rot": (12, 28 * sign, 0)}, "Head": {"rot": (-6, -20 * sign, 0)}, "Arm_R": {"rot": (66 + var_arm, 20 * sign, -10)}, "Arm_L": {"rot": (60, 20 * sign, 10)}}),
            (14, {"Root": root_tr(fwd=0.12, pitch=12, yaw=-36 * sign), "Spine": {"rot": (14, -28 * sign, 0)}, "Head": {"rot": (-6, 20 * sign, 0)}, "Arm_R": {"rot": (66 - var_arm, -20 * sign, -10)}, "Arm_L": {"rot": (60, -20 * sign, 10)}, "Cape": {"rot": (34, 0, 0)}}),
            (20, {"Root": root_tr(fwd=0.06, pitch=6), "Arm_R": {"rot": (44, 0, -6)}, "Arm_L": {"rot": (40, 0, 6)}}),
            (26, {}),
        ]

    # 6. Shield / Barrier / Fortress / Defense / Armor / Guard
    if cat == "defense" or any(w in text for w in ("escudo", "armadura", "barreira", "fortaleza", "muralha", "postura", "casca", "protecao", "defens", "egide")):
        return 24, [
            (1,  {}),
            (7,  {"Root": root_tr(up=-0.08 + var_up, pitch=10, yaw=-24 * sign), "Spine": {"rot": (12, -20 * sign, 0)}, "Head": {"rot": (-8, 22 * sign, 0)}, "Arm_L": {"rot": (48, -36, -24)}, "Arm_R": {"rot": (34 + var_arm, 24, 20)}, "Leg_R": {"rot": (-20, 0, 0)}, "Leg_L": {"rot": (22, 0, 0)}}),
            (16, {"Root": root_tr(up=-0.06, pitch=8, yaw=-22 * sign), "Spine": {"rot": (10, -18 * sign, 0)}, "Arm_L": {"rot": (52, -40, -28)}, "Arm_R": {"rot": (-42, 0, -24)}, "Cape": {"rot": (22, 0, 0)}}),
            (24, {}),
        ]

    # 7. Heal / Blessing / Resurrection / Sanctuary / Buff / Aura / Prayer
    if dmg == "healing" or target_type in ("self", "ally", "all_allies") or cat in ("heal", "buff", "support"):
        if aoe > 0 or any(w in text for w in ("santuario", "ressurrei", "aura", "area", "celestial", "fenix", "alcateia", "florescimento")):
            return 26, [
                (1,  {}),
                (9,  {"Root": root_tr(up=0.24 + var_up, pitch=-12), "Spine": {"rot": (-18, 0, 0)}, "Head": {"rot": (-24, 0, 0)}, "Arm_R": {"rot": (-72 + var_arm, 0, -76)}, "Arm_L": {"rot": (-72 - var_arm, 0, 76)}, "Cape": {"rot": (42, 0, 0)}}),
                (17, {"Root": root_tr(up=0.28 + var_up, pitch=-14, yaw=var_yaw), "Spine": {"rot": (-20, 0, 0)}, "Head": {"rot": (-28, 0, 0)}, "Arm_R": {"rot": (-86, 0, -84)}, "Arm_L": {"rot": (-86, 0, 84)}, "Cape": {"rot": (46, 0, 0)}}),
                (26, {}),
            ]
        return 24, [
            (1,  {}),
            (8,  {"Root": root_tr(up=0.08 + var_up, pitch=-10, yaw=var_yaw), "Spine": {"rot": (-14, 0, 0)}, "Head": {"rot": (-18, 0, 0)}, "Arm_R": {"rot": (-114 + var_arm, 0, -20)}, "Arm_L": {"rot": (-82, 0, 22)}, "Cape": {"rot": (24, 0, 0)}}),
            (16, {"Root": root_tr(up=0.04, pitch=8), "Spine": {"rot": (10, 0, 0)}, "Head": {"rot": (10, 0, 0)}, "Arm_R": {"rot": (-70, 0, -14)}, "Arm_L": {"rot": (42, -16, -14)}}),
            (24, {}),
        ]

    # 8. Roar / Warcry / Curse / Debuff / Summon / Trap / Plant
    if cat in ("debuff", "utility") or any(w in text for w in ("grito", "rugido", "maldicao", "invoc", "conjura", "armadilha", "bomba", "furia", "frenesi", "olho", "marca")):
        if any(w in text for w in ("armadilha", "bomba", "mina", "torreta", "totem", "barril")):
            return 22, [
                (1,  {}),
                (8,  {"Root": root_tr(fwd=0.12, up=-0.16, pitch=28), "Spine": {"rot": (34, 0, 0)}, "Arm_R": {"rot": (76, 0, 18)}, "Arm_L": {"rot": (62, 0, -18)}, "Leg_R": {"rot": (28, 0, 0)}, "Leg_L": {"rot": (-24, 0, 0)}}),
                (15, {"Root": root_tr(fwd=0.14, up=-0.12, pitch=22, yaw=var_yaw), "Arm_R": {"rot": (54, 0, 10)}}),
                (22, {}),
            ]
        return 24, [
            (1,  {}),
            (6,  {"Root": root_tr(up=-0.08, pitch=14), "Spine": {"rot": (18, 0, 0)}, "Arm_R": {"rot": (36, 0, 20)}, "Arm_L": {"rot": (36, 0, -20)}}),
            (13, {"Root": root_tr(up=0.12 + var_up, pitch=-18, yaw=var_yaw), "Spine": {"rot": (-24, 0, 0)}, "Head": {"rot": (-32, 0, 0)}, "Arm_R": {"rot": (-124 + var_arm, 0, -48)}, "Arm_L": {"rot": (-120 - var_arm, 0, 48)}, "Cape": {"rot": (44, 0, 0)}}),
            (24, {}),
        ]

    # 9. Ranged / Projectile / Magical Burst
    if rng >= 2 or dmg == "magical":
        if aoe > 0:
            # Inward gather -> explosive AoE release
            return 26, [
                (1,  {}),
                (8,  {"Root": root_tr(up=0.10 + var_up, pitch=16), "Spine": {"rot": (20, 0, 0)}, "Arm_R": {"rot": (46, 30, 32)}, "Arm_L": {"rot": (46, -30, -32)}}),
                (14, {"Root": root_tr(fwd=0.16, up=0.22 + var_up, pitch=-16, yaw=var_yaw), "Spine": {"rot": (-22, 0, 0)}, "Head": {"rot": (-22, 0, 0)}, "Arm_R": {"rot": (-92 + var_arm, 0, -76)}, "Arm_L": {"rot": (-92 - var_arm, 0, 76)}, "Cape": {"rot": (48, 0, 0)}}),
                (26, {}),
            ]
        # Crisp aimed cast / shot
        return 22, [
            (1,  {}),
            (7,  {"Root": root_tr(fwd=-0.06, up=0.04 + var_up, yaw=-26 * sign), "Spine": {"rot": (-8, -22 * sign, 0)}, "Head": {"rot": (0, 38 * sign, 0)}, "Arm_R": {"rot": (-72 + var_arm, 0, -20)}, "Arm_L": {"rot": (52, 18 * sign, -8)}}),
            (13, {"Root": root_tr(fwd=0.14, up=0.02, pitch=12, yaw=22 * sign), "Spine": {"rot": (16, 22 * sign, 0)}, "Head": {"rot": (-6, -16 * sign, 0)}, "Arm_R": {"rot": (76, 0, 10)}, "Arm_L": {"rot": (66, -14 * sign, 10)}, "Cape": {"rot": (32, 0, 0)}}),
            (22, {}),
        ]

    # 10. Distinct Melee Combos (alternating 3 melee styles based on hash/index)
    melee_variant = (h + skill_idx) % 3
    if melee_variant == 0:
        # Heavy overhead cleave
        return 24, [
            (1,  {}),
            (8,  {"Root": root_tr(fwd=-0.08, up=0.08 + var_up, pitch=-14), "Spine": {"rot": (-22, -16 * sign, 0)}, "Arm_R": {"rot": (-134 + var_arm, 0, -12)}, "Arm_L": {"rot": (-42, 0, 18)}, "Cape": {"rot": (24, 0, 0)}}),
            (13, {"Root": root_tr(fwd=0.28, up=-0.04, pitch=22, yaw=20 * sign), "Spine": {"rot": (32, 24 * sign, 0)}, "Arm_R": {"rot": (96, 12, 14)}, "Arm_L": {"rot": (-26, 0, 26)}, "Leg_R": {"rot": (-22, 0, 0)}, "Leg_L": {"rot": (22, 0, 0)}, "Cape": {"rot": (44, 0, 0)}}),
            (24, {}),
        ]
    elif melee_variant == 1:
        # Double cross-slash combo
        return 24, [
            (1,  {}),
            (6,  {"Root": root_tr(fwd=-0.04, yaw=-36 * sign), "Spine": {"rot": (-8, -28 * sign, -8 * sign)}, "Arm_R": {"rot": (-68, -24, -44)}, "Arm_L": {"rot": (24, 20, 12)}}),
            (11, {"Root": root_tr(fwd=0.24, pitch=14, yaw=38 * sign), "Spine": {"rot": (22, 34 * sign, 10 * sign)}, "Arm_R": {"rot": (84, 28, 34)}, "Arm_L": {"rot": (-30, -20, 24)}, "Cape": {"rot": (40, 0, 0)}}),
            (16, {"Root": root_tr(fwd=0.18, pitch=10, yaw=-26 * sign), "Spine": {"rot": (14, -22 * sign, -8 * sign)}, "Arm_R": {"rot": (46, -34, -38)}, "Arm_L": {"rot": (74, 24, -20)}, "Cape": {"rot": (32, 0, 0)}}),
            (24, {}),
        ]
    else:
        # Rising uppercut slash + follow-through
        return 22, [
            (1,  {}),
            (6,  {"Root": root_tr(fwd=-0.06, up=-0.10, pitch=18, yaw=24 * sign), "Spine": {"rot": (24, 20 * sign, 0)}, "Arm_R": {"rot": (66, 18, 22)}, "Arm_L": {"rot": (38, -14, -14)}}),
            (12, {"Root": root_tr(fwd=0.22, up=0.18 + var_up, pitch=-16, yaw=-28 * sign), "Spine": {"rot": (-24, -26 * sign, 0)}, "Head": {"rot": (-18, 18 * sign, 0)}, "Arm_R": {"rot": (-124 + var_arm, -16, -24)}, "Arm_L": {"rot": (-56, 14, 28)}, "Cape": {"rot": (46, 0, 0)}}),
            (22, {}),
        ]


# ==============================================================================
# 6. MAIN BATCH PROCESSOR
# ==============================================================================
def process_unit(avatar_key: str, entry: dict, glb_path_override: str = None, custom_anims: dict = None):
    glb_path = glb_path_override or os.path.join(MODELS_DIR, f"{avatar_key}.glb")
    if not os.path.exists(glb_path):
        print(f"[SKIP] Missing {glb_path}")
        return False

    archetype = detect_body_archetype(avatar_key, entry)
    meshes = import_and_prepare_meshes(glb_path)
    if not meshes:
        print(f"[SKIP] No meshes in {glb_path}")
        return False

    arm_obj = create_universal_armature(meshes, avatar_key, archetype)
    bpy.context.scene.render.fps = FPS

    if custom_anims is not None:
        anims = custom_anims
    else:
        seed = stable_hash(avatar_key)
        anims = {
            "Idle":   build_core_idle(archetype, seed, avatar_key),
            "Walk":   build_core_walk(archetype, avatar_key),
            "Attack": build_core_attack(avatar_key, entry, archetype),
            "Hit":    build_core_hit(),
            "Death":  build_core_death(),
        }

        for idx, skill in enumerate(entry.get("skills") or []):
            sid = skill.get("id")
            if not sid:
                continue
            clip_name = f"skill_{sid}"
            anims[clip_name] = build_skill_animation(skill, avatar_key, archetype, idx)

    for act_name, (total_frames, keyframes) in anims.items():
        create_action_from_poses(arm_obj, act_name, keyframes, total_frames)

    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj

    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=False,
        export_skins=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_cameras=False,
        export_lights=False,
    )

    size_kb = os.path.getsize(glb_path) / 1024.0
    label = os.path.basename(glb_path)
    print(f"[OK] {label} ({archetype}, {len(meshes)}m) -> {len(anims)} anims ({size_kb:.1f} KB)")
    return True


def main():
    mode = "all"
    if "--" in sys.argv:
        args = sys.argv[sys.argv.index("--") + 1:]
        if "--mode" in args:
            mode = args[args.index("--mode") + 1]

    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    if mode == "skins":
        sys.path.insert(0, SCRIPT_DIR)
        import rig_and_animate_starters as starter_lib

        with open(SKINS_MANIFEST_PATH, "r", encoding="utf-8") as f:
            skins_map = json.load(f)

        items = sorted(skins_map.items())
        print(f"=== Batch Mode: skins | Targets: {len(items)} ===")
        ok_count = 0
        for idx, (skin_id, hero_ak) in enumerate(items, 1):
            entry = manifest.get(hero_ak)
            if not entry:
                print(f"[SKIP] Unknown hero {hero_ak} for skin {skin_id}")
                continue
            custom_anims = starter_lib.HERO_PIPELINE[hero_ak]() if hero_ak in starter_lib.HERO_PIPELINE else None
            glb_path = os.path.join(SKINS_DIR, f"{skin_id}.glb")
            try:
                if process_unit(hero_ak, entry, glb_path_override=glb_path, custom_anims=custom_anims):
                    ok_count += 1
            except Exception as exc:
                print(f"[ERR] skin {skin_id}: {exc}")
            if idx % 10 == 0:
                print(f"--- Progress: {idx}/{len(items)} ---")
        print(f"\n=== BATCH COMPLETE (skins): {ok_count}/{len(items)} skins animated ===")
        return

    targets = []
    for ak, entry in sorted(manifest.items()):
        if ak in STARTERS and mode != "starters_force":
            continue
        if mode == "heroes" and entry.get("kind") != "hero":
            continue
        if mode == "enemies" and entry.get("kind") != "monster":
            continue
        if mode == "summons" and entry.get("kind") != "summon":
            continue
        targets.append((ak, entry))

    print(f"=== Batch Mode: {mode} | Targets: {len(targets)} ===")
    ok_count = 0
    for idx, (ak, entry) in enumerate(targets, 1):
        try:
            if process_unit(ak, entry):
                ok_count += 1
        except Exception as exc:
            print(f"[ERR] {ak}: {exc}")
        if idx % 10 == 0:
            print(f"--- Progress: {idx}/{len(targets)} ---")

    print(f"\n=== BATCH COMPLETE ({mode}): {ok_count}/{len(targets)} models animated ===")


if __name__ == "__main__":
    main()

