"""
Pilot Blender 5.3 Rigging & Animation Pipeline for the 4 Starter Hero Classes:
  - warrior (Guerreiro)   : Idle, Walk, Attack, Hit, Death + 12 unique skill animations
  - archer  (Arqueiro)    : Idle, Walk, Attack, Hit, Death + 12 unique skill animations
  - mage    (Mago de Fogo): Idle, Walk, Attack, Hit, Death + 12 unique skill animations
  - cleric  (Curandeiro)  : Idle, Walk, Attack, Hit, Death + 12 unique skill animations

Total: 68 unique Blender skeletal animations exported into glTF 2.0 (.glb) NLA tracks.
Orientation in Blender: -Y = FRONT, +Y = BACK, +Z = UP, -X = RIGHT, +X = LEFT.

Usage:
  D:\RKHJ\blender\blender.exe --background --python scripts/blender/rig_and_animate_starters.py
"""

import math
import os
import sys
import bpy
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))
FPS = 24


def d2r(deg: float) -> float:
    return math.radians(deg)


# ==============================================================================
# 1. PART -> BONE CLASSIFIER (exact mapping for all 4 starter heroes)
# ==============================================================================
def classify_mesh_to_bone(obj: bpy.types.Object, hero_key: str) -> str:
    name = obj.name.lower()
    # Strip blender duplicate suffixes like ".001"
    if "." in name:
        base, tail = name.rsplit(".", 1)
        if tail.isdigit():
            name = base

    # Legs (Note: -1 is -X = Right leg, 1 is +X = Left leg)
    if any(name.startswith(p) for p in ("boot_-1", "greave_-1", "knee_-1", "thigh_-1", "cuff_-1", "leg_-1", "shoe_-1")):
        return "Leg_R"
    if any(name.startswith(p) for p in ("boot_1", "greave_1", "knee_1", "thigh_1", "cuff_1", "leg_1", "shoe_1")):
        return "Leg_L"

    # Cape / Cloak / Drape
    if name in ("cape", "cloak", "veil_drape") or name.startswith("cape_") or name.startswith("cloak_"):
        return "Cape"

    # Head & headwear
    head_prefixes = (
        "head", "nose", "eye_", "iris_", "amber_", "catch_", "blush_", "brow_",
        "ear_", "hair_", "bob_lock_", "bang_", "helm_", "vslit_", "plume",
        "ranger_hood", "wiz_hat_", "hat_", "veil_", "circlet", "halo",
    )
    if any(name.startswith(p) for p in head_prefixes):
        return "Head"

    # Right Arm (-X) & Right-hand weapons (Sword, Staff)
    right_prefixes = (
        "arm_r", "gaunt_r", "glove_r", "hand_r", "pauld_-1", "pauld_trim_-1",
        "sw_", "staff_", "st_wing",
    )
    if any(name.startswith(p) for p in right_prefixes):
        return "Arm_R"

    # Left Arm (+X) & Left-hand gear (Shield, Bow+Arrow, Fireball, Tome)
    left_prefixes = (
        "arm_l", "gaunt_l", "glove_l", "hand_l", "pauld_1", "pauld_trim_1",
        "bow_pauldron", "shield", "recurve_bow", "bowstring", "arrow_",
        "fireball_", "fb_tongue_", "tome_",
    )
    if any(name.startswith(p) for p in left_prefixes):
        return "Arm_L"

    # Torso / Spine / Quiver / Robe / Belt
    spine_prefixes = (
        "cuirass", "chest_", "belt", "buckle", "tasset_", "tunic", "robe_",
        "front_panel", "panel_ember", "mantle", "stole_", "sash", "capelet",
        "clasp_", "quiver", "q_arr_", "q_fletch_",
    )
    if any(name.startswith(p) for p in spine_prefixes):
        return "Spine"

    # Geometric fallback using bounding box center
    bbox = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    center = sum(bbox, Vector()) / 8.0
    if center.z > 0.56:
        return "Head"
    if center.z < 0.22:
        return "Leg_R" if center.x < 0 else "Leg_L"
    if center.x < -0.22:
        return "Arm_R"
    if center.x > 0.22:
        return "Arm_L"
    return "Spine"


# ==============================================================================
# 2. RIGGING & CLEANUP
# ==============================================================================
def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_and_prepare_meshes(glb_path: str):
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=glb_path)
    bpy.context.view_layer.update()

    # Remove any previous armatures / empties while preserving mesh world transforms
    meshes = [o for o in list(bpy.data.objects) if o.type == "MESH"]
    for m in meshes:
        world_mat = m.matrix_world.copy()
        m.parent = None
        m.matrix_world = world_mat
        m.modifiers.clear()
        m.vertex_groups.clear()

    for o in list(bpy.data.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o, do_unlink=True)

    # Clear imported actions
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)

    # Apply transforms on all meshes so coordinates are cleanly in world space
    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    if meshes:
        bpy.context.view_layer.objects.active = meshes[0]
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    bpy.context.view_layer.update()
    return meshes


def create_chibi_armature(meshes, hero_key: str) -> bpy.types.Object:
    # Measure overall height so bone pivots match model proportions
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
            mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)

    h = max(0.5, mx.z - mn.z)
    # Standard chibi vertical landmarks scaled by actual model height (reference h ~ 1.05)
    s = h / 1.05

    arm_data = bpy.data.armatures.new(f"{hero_key}_RigData")
    arm_obj = bpy.data.objects.new(f"{hero_key}_Rig", arm_data)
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

    add_bone("Root",  (0.0, 0.0, 0.0),         (0.0, 0.0, 0.14 * s))
    add_bone("Hips",  (0.0, 0.0, 0.24 * s),    (0.0, 0.0, 0.34 * s), "Root")
    add_bone("Spine", (0.0, 0.0, 0.34 * s),    (0.0, 0.0, 0.54 * s), "Hips")
    add_bone("Head",  (0.0, 0.0, 0.56 * s),    (0.0, 0.0, 0.86 * s), "Spine")
    add_bone("Cape",  (0.0, 0.14 * s, 0.48 * s), (0.0, 0.24 * s, 0.16 * s), "Spine")
    add_bone("Leg_R", (-0.105 * s, 0.0, 0.22 * s), (-0.105 * s, 0.0, 0.03 * s), "Hips")
    add_bone("Leg_L", ( 0.105 * s, 0.0, 0.22 * s), ( 0.105 * s, 0.0, 0.03 * s), "Hips")
    add_bone("Arm_R", (-0.195 * s, 0.0, 0.46 * s), (-0.285 * s, -0.14 * s, 0.37 * s), "Spine")
    add_bone("Arm_L", ( 0.195 * s, 0.0, 0.46 * s), ( 0.275 * s, -0.14 * s, 0.39 * s), "Spine")

    bpy.ops.object.mode_set(mode="OBJECT")

    # Set XYZ Euler rotation mode on all pose bones for intuitive animation authoring
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"

    # Bind each sculpted mesh rigidly to its assigned bone using a 100% vertex group + Armature modifier
    for m in meshes:
        bone_name = classify_mesh_to_bone(m, hero_key)
        vg = m.vertex_groups.new(name=bone_name)
        all_verts = [v.index for v in m.data.vertices]
        if all_verts:
            vg.add(all_verts, 1.0, "REPLACE")
        mod = m.modifiers.new(name="Armature", type="ARMATURE")
        mod.object = arm_obj
        m.parent = arm_obj
        m.matrix_parent_inverse = arm_obj.matrix_world.inverted()

    return arm_obj


# ==============================================================================
# 3. KEYFRAME HELPER (Pose-table -> Blender Action + NLA Track)
# ==============================================================================
def reset_pose(arm_obj: bpy.types.Object):
    for pb in arm_obj.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)


def create_action_from_poses(
    arm_obj: bpy.types.Object,
    action_name: str,
    keyframes: list,
    total_frames: int,
):
    """
    keyframes: list of tuples (frame_int, pose_dict)
      pose_dict maps bone_name -> dict with optional:
        'loc': (x, y, z)         in bone-local space (for Root: X=right/left, Y=up, Z=back/front? Wait:
                                 for vertical Root bone (0,0,0)->(0,0,0.14), local +Y is world +Z (UP),
                                 local +X is world +X (LEFT), local +Z is world -Y (FRONT)!)
        'rot': (rx, ry, rz)      in DEGREES in bone-local XYZ Euler
        'scale': (sx, sy, sz)    optional bone scale
    """
    if not arm_obj.animation_data:
        arm_obj.animation_data_create()

    action = bpy.data.actions.new(name=action_name)
    action.use_fake_user = True
    arm_obj.animation_data.action = action

    # Blender 4.4 / 5.x Action Slots compatibility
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

        # Keyframe all 9 bones so every track cleanly resets unmentioned bones
        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="location", frame=frame)
            pb.keyframe_insert(data_path="rotation_euler", frame=frame)
            if pb.scale != Vector((1.0, 1.0, 1.0)):
                pb.keyframe_insert(data_path="scale", frame=frame)

    # Push action onto its own NLA track for glTF export
    track = arm_obj.animation_data.nla_tracks.new()
    track.name = action_name
    strip = track.strips.new(action_name, 1, action)
    strip.action_frame_start = 1
    strip.action_frame_end = total_frames
    arm_obj.animation_data.action = None
    reset_pose(arm_obj)
    return action


# Helper for Root bone local coordinates:
# Root bone goes (0,0,0) -> (0,0,+Z), so in Blender bone-local axes:
#   local X = world +X (left)
#   local Y = world +Z (UP!)
#   local Z = world -Y (FRONT!)
def root_tr(fwd=0.0, up=0.0, side=0.0, pitch=0.0, yaw=0.0, roll=0.0, scale=None):
    # pitch (+ = lean forward), yaw (+ = turn left), roll (+ = tilt right)
    d = {
        "loc": (side, up, fwd),
        "rot": (pitch, yaw, roll),
    }
    if scale is not None:
        d["scale"] = scale
    return d


# ==============================================================================
# 4. SHARED CORE MOTION TEMPLATES (customized per class)
# ==============================================================================
def build_common_walk(style="standard"):
    """24-frame (1.0s) energetic chibi walk/run loop."""
    if style == "heavy":
        stride, arm_sw, bob, lean = 26, 22, 0.035, 8
    elif style == "agile":
        stride, arm_sw, bob, lean = 34, 30, 0.055, 13
    elif style == "float":
        stride, arm_sw, bob, lean = 16, 16, 0.055, 7
    else:
        stride, arm_sw, bob, lean = 24, 20, 0.04, 8

    return 24, [
        (1, {
            "Root": root_tr(up=0.0, pitch=lean),
            "Leg_R": {"rot": ( stride, 0, 0)},
            "Leg_L": {"rot": (-stride, 0, 0)},
            "Arm_R": {"rot": (-arm_sw, 0, 0)},
            "Arm_L": {"rot": ( arm_sw, 0, 0)},
            "Spine": {"rot": (4, -6, 0)},
            "Head":  {"rot": (-4, 4, 0)},
            "Cape":  {"rot": (16, 0, 0)},
        }),
        (7, {
            "Root": root_tr(up=bob, pitch=lean + 2),
            "Leg_R": {"rot": (0, 0, 0)},
            "Leg_L": {"rot": (0, 0, 0)},
            "Arm_R": {"rot": (0, 0, 0)},
            "Arm_L": {"rot": (0, 0, 0)},
            "Spine": {"rot": (2, 0, 0)},
            "Head":  {"rot": (-2, 0, 0)},
            "Cape":  {"rot": (24, 0, 0)},
        }),
        (13, {
            "Root": root_tr(up=0.0, pitch=lean),
            "Leg_R": {"rot": (-stride, 0, 0)},
            "Leg_L": {"rot": ( stride, 0, 0)},
            "Arm_R": {"rot": ( arm_sw, 0, 0)},
            "Arm_L": {"rot": (-arm_sw, 0, 0)},
            "Spine": {"rot": (4, 6, 0)},
            "Head":  {"rot": (-4, -4, 0)},
            "Cape":  {"rot": (16, 0, 0)},
        }),
        (19, {
            "Root": root_tr(up=bob, pitch=lean + 2),
            "Leg_R": {"rot": (0, 0, 0)},
            "Leg_L": {"rot": (0, 0, 0)},
            "Arm_R": {"rot": (0, 0, 0)},
            "Arm_L": {"rot": (0, 0, 0)},
            "Spine": {"rot": (2, 0, 0)},
            "Head":  {"rot": (-2, 0, 0)},
            "Cape":  {"rot": (24, 0, 0)},
        }),
        (24, {
            "Root": root_tr(up=0.0, pitch=lean),
            "Leg_R": {"rot": ( stride, 0, 0)},
            "Leg_L": {"rot": (-stride, 0, 0)},
            "Arm_R": {"rot": (-arm_sw, 0, 0)},
            "Arm_L": {"rot": ( arm_sw, 0, 0)},
            "Spine": {"rot": (4, -6, 0)},
            "Head":  {"rot": (-4, 4, 0)},
            "Cape":  {"rot": (16, 0, 0)},
        }),
    ]


def build_common_hit():
    """12-frame (0.5s) impact stagger & recovery."""
    return 12, [
        (1, {}),
        (3, {
            "Root": root_tr(fwd=-0.10, up=0.03, pitch=-16),
            "Spine": {"rot": (-18, 12, 0)},
            "Head":  {"rot": (-22, -10, 8)},
            "Arm_R": {"rot": (-25, 0, -20)},
            "Arm_L": {"rot": (-20, 0, 20)},
            "Cape":  {"rot": (-15, 0, 0)},
        }),
        (7, {
            "Root": root_tr(fwd=-0.05, up=0.0, pitch=-6),
            "Spine": {"rot": (-6, 4, 0)},
            "Head":  {"rot": (-8, -4, 2)},
            "Arm_R": {"rot": (-8, 0, -6)},
            "Arm_L": {"rot": (-6, 0, 6)},
        }),
        (12, {}),
    ]


def build_common_death():
    """24-frame (1.0s) dramatic collapse to the ground."""
    return 24, [
        (1, {}),
        (6, {
            "Root": root_tr(fwd=-0.06, up=0.04, pitch=-18),
            "Spine": {"rot": (-22, 10, 0)},
            "Head":  {"rot": (-26, 0, 12)},
            "Arm_R": {"rot": (-35, 0, -25)},
            "Arm_L": {"rot": (-30, 0, 25)},
        }),
        (14, {
            "Root": root_tr(fwd=-0.14, up=-0.14, pitch=-55, roll=10),
            "Spine": {"rot": (-16, 0, 8)},
            "Head":  {"rot": (-15, 0, 18)},
            "Leg_R": {"rot": (25, 0, -10)},
            "Leg_L": {"rot": (18, 0, 10)},
            "Arm_R": {"rot": (-45, 0, -40)},
            "Arm_L": {"rot": (-40, 0, 40)},
            "Cape":  {"rot": (-20, 0, 0)},
        }),
        (24, {
            "Root": root_tr(fwd=-0.20, up=-0.22, pitch=-86, roll=12),
            "Spine": {"rot": (-8, 0, 6)},
            "Head":  {"rot": (-6, 0, 14)},
            "Leg_R": {"rot": (15, 0, -12)},
            "Leg_L": {"rot": (12, 0, 12)},
            "Arm_R": {"rot": (-20, 0, -55)},
            "Arm_L": {"rot": (-15, 0, 55)},
            "Cape":  {"rot": (-10, 0, 0)},
        }),
    ]


# ==============================================================================
# 5. CLASS-SPECIFIC ANIMATION LIBRARIES (4 STARTERS x 17 CLIPS = 68 CLIPS)
# ==============================================================================
def get_warrior_animations():
    anims = {
        "Idle": (40, [
            (1,  {"Spine": {"rot": (2, 0, 0)}, "Arm_R": {"rot": (4, 0, -4)}, "Arm_L": {"rot": (6, 8, 4)}, "Cape": {"rot": (4, 0, 0)}}),
            (20, {"Root": root_tr(up=0.018), "Spine": {"rot": (-2, 4, 0)}, "Head": {"rot": (2, -4, 0)}, "Arm_R": {"rot": (-4, 0, -8)}, "Arm_L": {"rot": (10, 12, 2)}, "Cape": {"rot": (10, 0, 0)}}),
            (40, {"Spine": {"rot": (2, 0, 0)}, "Arm_R": {"rot": (4, 0, -4)}, "Arm_L": {"rot": (6, 8, 4)}, "Cape": {"rot": (4, 0, 0)}}),
        ]),
        "Walk": build_common_walk("heavy"),
        "Attack": (18, [
            (1, {}),
            (6, {
                "Root": root_tr(fwd=-0.06, up=0.02, yaw=-24),
                "Spine": {"rot": (-10, -22, 0)},
                "Head": {"rot": (4, 18, 0)},
                "Arm_R": {"rot": (-88, -10, -18)},
                "Arm_L": {"rot": (12, 18, 12)},
                "Cape": {"rot": (18, 0, 0)},
            }),
            (10, {
                "Root": root_tr(fwd=0.22, up=0.0, pitch=12, yaw=28),
                "Spine": {"rot": (18, 30, 0)},
                "Head": {"rot": (-8, -24, 0)},
                "Arm_R": {"rot": (78, 15, 16)},
                "Arm_L": {"rot": (-18, -14, 22)},
                "Leg_R": {"rot": (-18, 0, 0)},
                "Leg_L": {"rot": (20, 0, 0)},
                "Cape": {"rot": (34, 0, 0)},
            }),
            (14, {
                "Root": root_tr(fwd=0.14, pitch=6, yaw=16),
                "Spine": {"rot": (10, 14, 0)},
                "Arm_R": {"rot": (55, 8, 10)},
                "Cape": {"rot": (18, 0, 0)},
            }),
            (18, {}),
        ]),
        "Hit": build_common_hit(),
        "Death": build_common_death(),

        # --- 12 UNIQUE WARRIOR SKILLS ---
        # 1. golpe_poderoso: Heavy crushing overhead cleave
        "skill_golpe_poderoso": (24, [
            (1, {}),
            (8, {
                "Root": root_tr(fwd=-0.08, up=0.06, pitch=-12),
                "Spine": {"rot": (-22, -16, 0)},
                "Head": {"rot": (-12, 10, 0)},
                "Arm_R": {"rot": (-135, 0, -12)},
                "Arm_L": {"rot": (-35, 12, 18)},
                "Cape": {"rot": (22, 0, 0)},
            }),
            (13, {
                "Root": root_tr(fwd=0.28, up=-0.04, pitch=20, yaw=18),
                "Spine": {"rot": (32, 24, 0)},
                "Head": {"rot": (-14, -18, 0)},
                "Arm_R": {"rot": (92, 12, 14)},
                "Arm_L": {"rot": (-22, -16, 28)},
                "Leg_R": {"rot": (-24, 0, 0)},
                "Leg_L": {"rot": (24, 0, 0)},
                "Cape": {"rot": (42, 0, 0)},
            }),
            (18, {
                "Root": root_tr(fwd=0.20, up=-0.02, pitch=12, yaw=10),
                "Spine": {"rot": (18, 12, 0)},
                "Arm_R": {"rot": (72, 6, 8)},
                "Cape": {"rot": (20, 0, 0)},
            }),
            (24, {}),
        ]),
        # 2. golpe_demolidor: Diagonal armor-breaker double-angle cross-slash
        "skill_golpe_demolidor": (24, [
            (1, {}),
            (6, {
                "Root": root_tr(fwd=-0.06, yaw=-35),
                "Spine": {"rot": (-8, -28, -10)},
                "Arm_R": {"rot": (-70, -25, -45)},
                "Arm_L": {"rot": (20, 20, 10)},
            }),
            (11, {
                "Root": root_tr(fwd=0.24, pitch=14, yaw=38),
                "Spine": {"rot": (22, 36, 12)},
                "Arm_R": {"rot": (85, 30, 35)},
                "Arm_L": {"rot": (-25, -20, 25)},
                "Cape": {"rot": (38, 0, 0)},
            }),
            (16, {
                "Root": root_tr(fwd=0.18, pitch=10, yaw=-24),
                "Spine": {"rot": (14, -22, -8)},
                "Arm_R": {"rot": (45, -35, -38)},
                "Cape": {"rot": (28, 0, 0)},
            }),
            (24, {}),
        ]),
        # 3. postura_defensiva: Crouch & brace shield forward in fortress wall
        "skill_postura_defensiva": (24, [
            (1, {}),
            (7, {
                "Root": root_tr(fwd=0.04, up=-0.09, pitch=8, yaw=-26),
                "Spine": {"rot": (10, -22, 0)},
                "Head": {"rot": (-8, 26, 0)},
                "Arm_L": {"rot": (42, -38, -26)},
                "Arm_R": {"rot": (-28, 0, -25)},
                "Leg_R": {"rot": (-22, 0, 0)},
                "Leg_L": {"rot": (24, 0, 0)},
                "Cape": {"rot": (14, 0, 0)},
            }),
            (17, {
                "Root": root_tr(fwd=0.04, up=-0.10, pitch=10, yaw=-28),
                "Spine": {"rot": (12, -24, 0)},
                "Head": {"rot": (-10, 28, 0)},
                "Arm_L": {"rot": (46, -42, -28)},
                "Arm_R": {"rot": (-30, 0, -26)},
                "Leg_R": {"rot": (-24, 0, 0)},
                "Leg_L": {"rot": (26, 0, 0)},
                "Cape": {"rot": (18, 0, 0)},
            }),
            (24, {}),
        ]),
        # 4. impacto_blindado: Explosive shield bash ram forward
        "skill_impacto_blindado": (22, [
            (1, {}),
            (6, {
                "Root": root_tr(fwd=-0.10, up=-0.04, yaw=22),
                "Spine": {"rot": (6, 20, 0)},
                "Arm_L": {"rot": (25, 25, 10)},
                "Arm_R": {"rot": (-20, 0, -20)},
            }),
            (11, {
                "Root": root_tr(fwd=0.34, up=0.02, pitch=18, yaw=-36),
                "Spine": {"rot": (20, -34, 0)},
                "Head": {"rot": (-12, 32, 0)},
                "Arm_L": {"rot": (68, -45, -24)},
                "Arm_R": {"rot": (-38, 0, -32)},
                "Leg_R": {"rot": (-26, 0, 0)},
                "Leg_L": {"rot": (28, 0, 0)},
                "Cape": {"rot": (45, 0, 0)},
            }),
            (16, {
                "Root": root_tr(fwd=0.20, pitch=8, yaw=-20),
                "Arm_L": {"rot": (45, -28, -14)},
            }),
            (22, {}),
        ]),
        # 5. escudo_inquebrantavel: Raise shield skyward + iron stomp
        "skill_escudo_inquebrantavel": (24, [
            (1, {}),
            (7, {
                "Root": root_tr(up=0.10, pitch=-8),
                "Spine": {"rot": (-12, -10, 0)},
                "Arm_L": {"rot": (-110, -15, -10)},
                "Arm_R": {"rot": (-45, 0, -20)},
                "Leg_L": {"rot": (35, 0, 0)},
            }),
            (13, {
                "Root": root_tr(up=-0.08, pitch=10),
                "Spine": {"rot": (12, -16, 0)},
                "Arm_L": {"rot": (35, -32, -20)},
                "Arm_R": {"rot": (25, 0, -15)},
                "Leg_L": {"rot": (8, 0, 0)},
                "Cape": {"rot": (36, 0, 0)},
            }),
            (18, {
                "Root": root_tr(up=-0.06, pitch=6),
                "Arm_L": {"rot": (32, -30, -18)},
            }),
            (24, {}),
        ]),
        # 6. corte_circular: Full 360-degree spinning whirlwind slash!
        "skill_corte_circular": (24, [
            (1, {}),
            (4, {
                "Root": root_tr(up=0.04, yaw=-40),
                "Arm_R": {"rot": (15, 0, -85)},
                "Arm_L": {"rot": (15, 0, 60)},
                "Spine": {"rot": (10, -20, 0)},
            }),
            (9, {
                "Root": root_tr(up=0.12, yaw=120),
                "Arm_R": {"rot": (10, 0, -92)},
                "Arm_L": {"rot": (10, 0, 68)},
                "Spine": {"rot": (14, 15, 0)},
                "Cape": {"rot": (48, 0, 0)},
            }),
            (14, {
                "Root": root_tr(up=0.10, yaw=260),
                "Arm_R": {"rot": (10, 0, -90)},
                "Arm_L": {"rot": (10, 0, 65)},
                "Spine": {"rot": (14, 15, 0)},
                "Cape": {"rot": (48, 0, 0)},
            }),
            (19, {
                "Root": root_tr(up=0.02, yaw=360),
                "Arm_R": {"rot": (24, 0, -30)},
                "Arm_L": {"rot": (10, 0, 20)},
                "Cape": {"rot": (22, 0, 0)},
            }),
            (24, {"Root": root_tr(yaw=360)}),
        ]),
        # 7. investida_pesada: Low charging sprint lunge + heavy impact
        "skill_investida_pesada": (22, [
            (1, {}),
            (5, {
                "Root": root_tr(fwd=-0.10, up=-0.06, pitch=24),
                "Spine": {"rot": (20, 0, 0)},
                "Head": {"rot": (-18, 0, 0)},
                "Arm_R": {"rot": (-55, 0, -18)},
                "Arm_L": {"rot": (40, -30, -15)},
                "Leg_R": {"rot": (30, 0, 0)},
                "Leg_L": {"rot": (-30, 0, 0)},
                "Cape": {"rot": (42, 0, 0)},
            }),
            (12, {
                "Root": root_tr(fwd=0.38, up=0.04, pitch=22, yaw=22),
                "Spine": {"rot": (24, 24, 0)},
                "Head": {"rot": (-16, -18, 0)},
                "Arm_R": {"rot": (84, 10, 12)},
                "Arm_L": {"rot": (35, -35, -18)},
                "Leg_R": {"rot": (-32, 0, 0)},
                "Leg_L": {"rot": (32, 0, 0)},
                "Cape": {"rot": (55, 0, 0)},
            }),
            (17, {
                "Root": root_tr(fwd=0.22, pitch=10),
                "Arm_R": {"rot": (45, 0, 6)},
            }),
            (22, {}),
        ]),
        # 8. grito_de_guerra: Heroic warcry, sword & shield raised high, head tilted back
        "skill_grito_de_guerra": (24, [
            (1, {}),
            (6, {
                "Root": root_tr(up=-0.06, pitch=12),
                "Spine": {"rot": (16, 0, 0)},
                "Arm_R": {"rot": (30, 0, 18)},
                "Arm_L": {"rot": (30, 0, -18)},
            }),
            (12, {
                "Root": root_tr(up=0.06, pitch=-14),
                "Spine": {"rot": (-20, 0, 0)},
                "Head": {"rot": (-28, 0, 0)},
                "Arm_R": {"rot": (-130, 0, -35)},
                "Arm_L": {"rot": (-115, 0, 35)},
                "Cape": {"rot": (38, 0, 0)},
            }),
            (18, {
                "Root": root_tr(up=0.04, pitch=-10),
                "Spine": {"rot": (-14, 0, 0)},
                "Head": {"rot": (-22, 0, 0)},
                "Arm_R": {"rot": (-120, 0, -30)},
                "Arm_L": {"rot": (-105, 0, 30)},
                "Cape": {"rot": (28, 0, 0)},
            }),
            (24, {}),
        ]),
        # 9. escudo_de_espinhos: Slam shield downward + defiant iron stance
        "skill_escudo_de_espinhos": (22, [
            (1, {}),
            (6, {
                "Root": root_tr(up=0.08, yaw=-15),
                "Arm_L": {"rot": (-95, -20, -15)},
                "Arm_R": {"rot": (-30, 0, -25)},
            }),
            (12, {
                "Root": root_tr(fwd=0.10, up=-0.10, pitch=16, yaw=-22),
                "Spine": {"rot": (18, -18, 0)},
                "Arm_L": {"rot": (65, -30, -18)},
                "Arm_R": {"rot": (-40, 0, -35)},
                "Cape": {"rot": (32, 0, 0)},
            }),
            (17, {
                "Root": root_tr(fwd=0.06, up=-0.06, pitch=10, yaw=-14),
                "Arm_L": {"rot": (45, -25, -14)},
            }),
            (22, {}),
        ]),
        # 10. resistencia_suprema: Kneel-charge -> towering golden surge
        "skill_resistencia_suprema": (26, [
            (1, {}),
            (8, {
                "Root": root_tr(up=-0.12, pitch=14),
                "Spine": {"rot": (22, 0, 0)},
                "Head": {"rot": (16, 0, 0)},
                "Arm_R": {"rot": (35, 0, 22)},
                "Arm_L": {"rot": (35, 0, -22)},
                "Leg_R": {"rot": (28, 0, 0)},
                "Leg_L": {"rot": (-28, 0, 0)},
            }),
            (15, {
                "Root": root_tr(up=0.08, pitch=-12),
                "Spine": {"rot": (-18, 0, 0)},
                "Head": {"rot": (-20, 0, 0)},
                "Arm_R": {"rot": (-95, 0, -52)},
                "Arm_L": {"rot": (-85, 0, 52)},
                "Cape": {"rot": (46, 0, 0)},
            }),
            (21, {
                "Root": root_tr(up=0.04, pitch=-6),
                "Arm_R": {"rot": (-70, 0, -38)},
                "Arm_L": {"rot": (-60, 0, 38)},
            }),
            (26, {}),
        ]),
        # 11. colapso_sismico: High heroic leap into devastating ground slam!
        "skill_colapso_sismico": (28, [
            (1, {}),
            (5, {
                "Root": root_tr(up=-0.10, pitch=16),
                "Spine": {"rot": (18, 0, 0)},
                "Arm_R": {"rot": (30, 0, -20)},
                "Arm_L": {"rot": (25, 0, 20)},
            }),
            (12, {
                "Root": root_tr(fwd=0.16, up=0.42, pitch=-16),
                "Spine": {"rot": (-24, -10, 0)},
                "Head": {"rot": (-16, 0, 0)},
                "Arm_R": {"rot": (-145, 0, -14)},
                "Arm_L": {"rot": (-110, 0, 18)},
                "Leg_R": {"rot": (-28, 0, 0)},
                "Leg_L": {"rot": (26, 0, 0)},
                "Cape": {"rot": (58, 0, 0)},
            }),
            (17, {
                "Root": root_tr(fwd=0.32, up=-0.10, pitch=28),
                "Spine": {"rot": (38, 12, 0)},
                "Head": {"rot": (-20, 0, 0)},
                "Arm_R": {"rot": (105, 0, 10)},
                "Arm_L": {"rot": (55, 0, 24)},
                "Leg_R": {"rot": (30, 0, 0)},
                "Leg_L": {"rot": (-26, 0, 0)},
                "Cape": {"rot": (62, 0, 0)},
            }),
            (22, {
                "Root": root_tr(fwd=0.22, up=-0.06, pitch=18),
                "Spine": {"rot": (22, 6, 0)},
                "Arm_R": {"rot": (78, 0, 6)},
            }),
            (28, {}),
        ]),
        # 12. fortaleza_inquebravel: Cross-guard iron fortress + seismic stomp
        "skill_fortaleza_inquebravel": (26, [
            (1, {}),
            (7, {
                "Root": root_tr(up=0.06, yaw=-15),
                "Arm_R": {"rot": (-65, 25, 35)},
                "Arm_L": {"rot": (-65, -25, -35)},
                "Leg_R": {"rot": (34, 0, 0)},
            }),
            (13, {
                "Root": root_tr(up=-0.12, pitch=10, yaw=-20),
                "Spine": {"rot": (14, -16, 0)},
                "Arm_R": {"rot": (25, 35, 30)},
                "Arm_L": {"rot": (50, -45, -32)},
                "Cape": {"rot": (40, 0, 0)},
            }),
            (20, {
                "Root": root_tr(up=-0.10, pitch=8, yaw=-18),
                "Arm_L": {"rot": (46, -42, -30)},
                "Arm_R": {"rot": (20, 30, 25)},
            }),
            (26, {}),
        ]),
    }
    return anims


def get_archer_animations():
    anims = {
        "Idle": (40, [
            (1,  {"Spine": {"rot": (2, 10, 0)}, "Head": {"rot": (0, -10, 0)}, "Arm_L": {"rot": (12, 0, 4)}, "Arm_R": {"rot": (8, 0, -4)}, "Cape": {"rot": (4, 0, 0)}}),
            (20, {"Root": root_tr(up=0.022), "Spine": {"rot": (-2, 14, 0)}, "Head": {"rot": (2, -14, 0)}, "Arm_L": {"rot": (16, 0, 2)}, "Arm_R": {"rot": (12, 0, -8)}, "Cape": {"rot": (12, 0, 0)}}),
            (40, {"Spine": {"rot": (2, 10, 0)}, "Head": {"rot": (0, -10, 0)}, "Arm_L": {"rot": (12, 0, 4)}, "Arm_R": {"rot": (8, 0, -4)}, "Cape": {"rot": (4, 0, 0)}}),
        ]),
        "Walk": build_common_walk("agile"),
        "Attack": (18, [
            (1, {}),
            (7, {
                "Root": root_tr(fwd=-0.05, yaw=-28),
                "Spine": {"rot": (-4, -22, 0)},
                "Head": {"rot": (0, 46, 0)},
                "Arm_L": {"rot": (52, 22, -10)},
                "Arm_R": {"rot": (-38, -25, -35)},
                "Cape": {"rot": (14, 0, 0)},
            }),
            (11, {
                "Root": root_tr(fwd=-0.10, yaw=-24),
                "Spine": {"rot": (-8, -16, 0)},
                "Head": {"rot": (-4, 38, 0)},
                "Arm_L": {"rot": (60, 18, -12)},
                "Arm_R": {"rot": (-62, -30, -48)},
                "Cape": {"rot": (22, 0, 0)},
            }),
            (18, {}),
        ]),
        "Hit": build_common_hit(),
        "Death": build_common_death(),

        # --- 12 UNIQUE ARCHER SKILLS ---
        # 1. flecha_perfurante: Deep crouched power-draw + heavy recoil
        "skill_flecha_perfurante": (24, [
            (1, {}),
            (9, {
                "Root": root_tr(fwd=-0.08, up=-0.09, pitch=8, yaw=-38),
                "Spine": {"rot": (6, -28, 0)},
                "Head": {"rot": (-4, 60, 0)},
                "Arm_L": {"rot": (64, 30, -12)},
                "Arm_R": {"rot": (-50, -30, -52)},
                "Leg_R": {"rot": (-24, 0, 0)},
                "Leg_L": {"rot": (24, 0, 0)},
            }),
            (14, {
                "Root": root_tr(fwd=-0.16, up=-0.04, pitch=-8, yaw=-32),
                "Spine": {"rot": (-12, -18, 0)},
                "Head": {"rot": (-6, 48, 0)},
                "Arm_L": {"rot": (74, 24, -14)},
                "Arm_R": {"rot": (-78, -35, -60)},
                "Cape": {"rot": (32, 0, 0)},
            }),
            (24, {}),
        ]),
        # 2. disparo_triplo: Rapid 3-shot sweep (left -> center -> right!)
        "skill_disparo_triplo": (26, [
            (1, {}),
            (6, {
                "Root": root_tr(yaw=-10),
                "Spine": {"rot": (0, -34, 0)},
                "Head": {"rot": (0, 38, 0)},
                "Arm_L": {"rot": (56, 20, -10)},
                "Arm_R": {"rot": (-45, -20, -40)},
            }),
            (12, {
                "Root": root_tr(fwd=-0.04, yaw=-26),
                "Spine": {"rot": (-4, -18, 0)},
                "Head": {"rot": (0, 42, 0)},
                "Arm_L": {"rot": (62, 22, -10)},
                "Arm_R": {"rot": (-58, -25, -48)},
                "Cape": {"rot": (20, 0, 0)},
            }),
            (18, {
                "Root": root_tr(fwd=-0.06, yaw=-44),
                "Spine": {"rot": (-6, -4, 0)},
                "Head": {"rot": (0, 46, 0)},
                "Arm_L": {"rot": (58, 25, -10)},
                "Arm_R": {"rot": (-64, -28, -50)},
                "Cape": {"rot": (26, 0, 0)},
            }),
            (26, {}),
        ]),
        # 3. tiro_de_precisao: Calm sniper kneel, steady aim, crisp shot
        "skill_tiro_de_precisao": (26, [
            (1, {}),
            (8, {
                "Root": root_tr(up=-0.14, yaw=-36),
                "Spine": {"rot": (4, -24, 0)},
                "Head": {"rot": (-2, 56, 0)},
                "Arm_L": {"rot": (60, 26, -8)},
                "Arm_R": {"rot": (-42, -24, -44)},
                "Leg_R": {"rot": (34, 0, 0)},
                "Leg_L": {"rot": (-32, 0, 0)},
            }),
            (16, {
                "Root": root_tr(up=-0.14, yaw=-38),
                "Spine": {"rot": (2, -26, 0)},
                "Head": {"rot": (-2, 58, 0)},
                "Arm_L": {"rot": (62, 28, -8)},
                "Arm_R": {"rot": (-48, -26, -48)},
            }),
            (20, {
                "Root": root_tr(fwd=-0.08, up=-0.10, pitch=-8, yaw=-30),
                "Arm_L": {"rot": (76, 22, -12)},
                "Arm_R": {"rot": (-72, -32, -56)},
                "Cape": {"rot": (24, 0, 0)},
            }),
            (26, {}),
        ]),
        # 4. recuo_tatico: Acrobatic back-hop shot!
        "skill_recuo_tatico": (24, [
            (1, {}),
            (5, {
                "Root": root_tr(up=-0.08, pitch=14),
                "Arm_L": {"rot": (40, 15, -8)},
                "Arm_R": {"rot": (-25, -15, -30)},
            }),
            (12, {
                "Root": root_tr(fwd=-0.24, up=0.34, pitch=-22, yaw=-24),
                "Spine": {"rot": (16, -20, 0)},
                "Head": {"rot": (12, 42, 0)},
                "Arm_L": {"rot": (78, 18, -10)},
                "Arm_R": {"rot": (-62, -28, -48)},
                "Leg_R": {"rot": (32, 0, 0)},
                "Leg_L": {"rot": (-24, 0, 0)},
                "Cape": {"rot": (48, 0, 0)},
            }),
            (18, {
                "Root": root_tr(fwd=-0.14, up=-0.04, pitch=8, yaw=-16),
                "Cape": {"rot": (24, 0, 0)},
            }),
            (24, {}),
        ]),
        # 5. flecha_venenosa: Low sly tilted-bow toxic shot
        "skill_flecha_venenosa": (22, [
            (1, {}),
            (8, {
                "Root": root_tr(up=-0.08, pitch=12, yaw=-32, roll=-12),
                "Spine": {"rot": (10, -24, -10)},
                "Head": {"rot": (-6, 52, 8)},
                "Arm_L": {"rot": (50, 22, -45)},
                "Arm_R": {"rot": (-44, -22, -38)},
            }),
            (14, {
                "Root": root_tr(fwd=-0.06, up=-0.04, pitch=6, yaw=-26, roll=-8),
                "Arm_L": {"rot": (62, 18, -50)},
                "Arm_R": {"rot": (-68, -28, -52)},
                "Cape": {"rot": (22, 0, 0)},
            }),
            (22, {}),
        ]),
        # 6. chuva_de_flechas: Aim high toward the sky & volley release!
        "skill_chuva_de_flechas": (26, [
            (1, {}),
            (9, {
                "Root": root_tr(up=-0.04, pitch=-18, yaw=-26),
                "Spine": {"rot": (-24, -20, 0)},
                "Head": {"rot": (-32, 42, 0)},
                "Arm_L": {"rot": (-48, 22, -10)},
                "Arm_R": {"rot": (-25, -20, -32)},
                "Cape": {"rot": (18, 0, 0)},
            }),
            (15, {
                "Root": root_tr(up=0.04, pitch=-24, yaw=-22),
                "Spine": {"rot": (-30, -16, 0)},
                "Head": {"rot": (-38, 36, 0)},
                "Arm_L": {"rot": (-64, 18, -12)},
                "Arm_R": {"rot": (-52, -26, -48)},
                "Cape": {"rot": (30, 0, 0)},
            }),
            (20, {
                "Root": root_tr(pitch=-14, yaw=-16),
                "Arm_L": {"rot": (-38, 12, -8)},
            }),
            (26, {}),
        ]),
        # 7. tiro_paralisante: Quick snap-spin precision shot
        "skill_tiro_paralisante": (20, [
            (1, {}),
            (5, {
                "Root": root_tr(up=0.06, yaw=35),
                "Spine": {"rot": (4, 24, 0)},
                "Arm_L": {"rot": (30, -15, 15)},
                "Arm_R": {"rot": (-20, 10, -20)},
            }),
            (11, {
                "Root": root_tr(fwd=0.08, up=0.0, yaw=-36),
                "Spine": {"rot": (-4, -28, 0)},
                "Head": {"rot": (0, 58, 0)},
                "Arm_L": {"rot": (66, 26, -12)},
                "Arm_R": {"rot": (-66, -30, -50)},
                "Cape": {"rot": (34, 0, 0)},
            }),
            (20, {}),
        ]),
        # 8. armadilha_de_caca: Crouch down & plant hunting trap on the ground
        "skill_armadilha_de_caca": (24, [
            (1, {}),
            (8, {
                "Root": root_tr(fwd=0.10, up=-0.16, pitch=28),
                "Spine": {"rot": (34, 0, 0)},
                "Head": {"rot": (16, 0, 0)},
                "Arm_R": {"rot": (68, 0, 18)},
                "Arm_L": {"rot": (58, 0, -18)},
                "Leg_R": {"rot": (34, 0, 0)},
                "Leg_L": {"rot": (-26, 0, 0)},
            }),
            (15, {
                "Root": root_tr(fwd=0.12, up=-0.18, pitch=34),
                "Spine": {"rot": (38, -8, 0)},
                "Arm_R": {"rot": (82, 0, 22)},
                "Arm_L": {"rot": (66, 0, -22)},
                "Cape": {"rot": (22, 0, 0)},
            }),
            (24, {}),
        ]),
        # 9. olho_de_aguia: Visor-focus stance, calm aura elevation
        "skill_olho_de_aguia": (24, [
            (1, {}),
            (8, {
                "Root": root_tr(up=0.04, pitch=-6, yaw=-18),
                "Spine": {"rot": (-8, -14, 0)},
                "Head": {"rot": (-6, 30, 0)},
                "Arm_R": {"rot": (-82, 24, 34)},
                "Arm_L": {"rot": (20, 12, 10)},
                "Cape": {"rot": (22, 0, 0)},
            }),
            (17, {
                "Root": root_tr(up=0.06, pitch=-8, yaw=-18),
                "Spine": {"rot": (-10, -14, 0)},
                "Head": {"rot": (-8, 30, 0)},
                "Arm_R": {"rot": (-86, 26, 36)},
                "Arm_L": {"rot": (24, 14, 12)},
                "Cape": {"rot": (28, 0, 0)},
            }),
            (24, {}),
        ]),
        # 10. tiro_mortal: Full-body overdrawn execution shot with massive recoil
        "skill_tiro_mortal": (26, [
            (1, {}),
            (11, {
                "Root": root_tr(fwd=-0.10, up=-0.06, yaw=-44),
                "Spine": {"rot": (-6, -32, 0)},
                "Head": {"rot": (-4, 68, 0)},
                "Arm_L": {"rot": (68, 34, -12)},
                "Arm_R": {"rot": (-64, -36, -62)},
                "Leg_R": {"rot": (-26, 0, 0)},
                "Leg_L": {"rot": (26, 0, 0)},
                "Cape": {"rot": (20, 0, 0)},
            }),
            (16, {
                "Root": root_tr(fwd=-0.22, up=0.06, pitch=-16, yaw=-30),
                "Spine": {"rot": (-20, -16, 0)},
                "Head": {"rot": (-12, 42, 0)},
                "Arm_L": {"rot": (84, 24, -16)},
                "Arm_R": {"rot": (-88, -38, -68)},
                "Cape": {"rot": (48, 0, 0)},
            }),
            (26, {}),
        ]),
        # 11. disparo_ciclone: 360-degree spinning tornado arrow release!
        "skill_disparo_ciclone": (26, [
            (1, {}),
            (6, {
                "Root": root_tr(up=0.14, yaw=120),
                "Arm_L": {"rot": (55, 18, -14)},
                "Arm_R": {"rot": (-45, -20, -40)},
                "Cape": {"rot": (45, 0, 0)},
            }),
            (12, {
                "Root": root_tr(up=0.20, yaw=250),
                "Arm_L": {"rot": (62, 22, -12)},
                "Arm_R": {"rot": (-56, -26, -48)},
                "Cape": {"rot": (54, 0, 0)},
            }),
            (17, {
                "Root": root_tr(fwd=-0.08, up=0.04, yaw=335),
                "Spine": {"rot": (-8, -18, 0)},
                "Head": {"rot": (0, 42, 0)},
                "Arm_L": {"rot": (74, 24, -14)},
                "Arm_R": {"rot": (-78, -32, -56)},
                "Cape": {"rot": (38, 0, 0)},
            }),
            (26, {"Root": root_tr(yaw=360)}),
        ]),
        # 12. chuva_estelar_flechas: Leaping aerial skyward barrage!
        "skill_chuva_estelar_flechas": (28, [
            (1, {}),
            (5, {"Root": root_tr(up=-0.10, pitch=14)}),
            (13, {
                "Root": root_tr(up=0.44, pitch=-22, yaw=-24),
                "Spine": {"rot": (-26, -22, 0)},
                "Head": {"rot": (-34, 42, 0)},
                "Arm_L": {"rot": (-58, 24, -12)},
                "Arm_R": {"rot": (-52, -28, -48)},
                "Leg_R": {"rot": (-28, 0, 0)},
                "Leg_L": {"rot": (24, 0, 0)},
                "Cape": {"rot": (60, 0, 0)},
            }),
            (18, {
                "Root": root_tr(up=0.38, pitch=-28, yaw=-20),
                "Arm_L": {"rot": (-74, 18, -14)},
                "Arm_R": {"rot": (-78, -34, -58)},
                "Cape": {"rot": (64, 0, 0)},
            }),
            (24, {"Root": root_tr(up=-0.06, pitch=10), "Cape": {"rot": (28, 0, 0)}}),
            (28, {}),
        ]),
    }
    return anims


def get_mage_animations():
    anims = {
        "Idle": (40, [
            (1,  {"Root": root_tr(up=0.01), "Spine": {"rot": (0, -4, 0)}, "Arm_R": {"rot": (4, 0, -4)}, "Arm_L": {"rot": (10, 0, 6)}}),
            (20, {"Root": root_tr(up=0.045), "Spine": {"rot": (-3, 4, 0)}, "Head": {"rot": (3, -4, 0)}, "Arm_R": {"rot": (-8, 0, -8)}, "Arm_L": {"rot": (-12, 0, 12)}}),
            (40, {"Root": root_tr(up=0.01), "Spine": {"rot": (0, -4, 0)}, "Arm_R": {"rot": (4, 0, -4)}, "Arm_L": {"rot": (10, 0, 6)}}),
        ]),
        "Walk": build_common_walk("float"),
        "Attack": (20, [
            (1, {}),
            (7, {
                "Root": root_tr(fwd=-0.06, up=0.04, yaw=-18),
                "Spine": {"rot": (-10, -16, 0)},
                "Arm_R": {"rot": (-62, 0, -18)},
                "Arm_L": {"rot": (-25, 0, 22)},
            }),
            (12, {
                "Root": root_tr(fwd=0.14, up=0.06, pitch=10, yaw=18),
                "Spine": {"rot": (14, 22, 0)},
                "Head": {"rot": (-6, -16, 0)},
                "Arm_R": {"rot": (68, 0, 8)},
                "Arm_L": {"rot": (52, 0, -10)},
            }),
            (20, {}),
        ]),
        "Hit": build_common_hit(),
        "Death": build_common_death(),

        # --- 12 UNIQUE MAGE SKILLS ---
        # 1. bola_de_fogo: Gather flame overhead with both hands + hurl forward
        "skill_bola_de_fogo": (24, [
            (1, {}),
            (8, {
                "Root": root_tr(fwd=-0.06, up=0.08, pitch=-10),
                "Spine": {"rot": (-18, -10, 0)},
                "Head": {"rot": (-14, 0, 0)},
                "Arm_R": {"rot": (-118, 0, -14)},
                "Arm_L": {"rot": (-124, 0, 16)},
            }),
            (14, {
                "Root": root_tr(fwd=0.22, up=0.02, pitch=18),
                "Spine": {"rot": (26, 16, 0)},
                "Head": {"rot": (-12, -10, 0)},
                "Arm_R": {"rot": (78, 0, 12)},
                "Arm_L": {"rot": (84, 0, -12)},
            }),
            (24, {}),
        ]),
        # 2. lanca_chamas: Wide sweeping staff channel (left -> right flamethrower!)
        "skill_lanca_chamas": (26, [
            (1, {}),
            (6, {
                "Root": root_tr(fwd=0.08, pitch=10, yaw=36),
                "Spine": {"rot": (12, 28, 0)},
                "Head": {"rot": (-6, -20, 0)},
                "Arm_R": {"rot": (66, 20, -10)},
                "Arm_L": {"rot": (62, 20, 10)},
            }),
            (14, {
                "Root": root_tr(fwd=0.12, pitch=12, yaw=-36),
                "Spine": {"rot": (14, -28, 0)},
                "Head": {"rot": (-6, 20, 0)},
                "Arm_R": {"rot": (66, -20, -10)},
                "Arm_L": {"rot": (62, -20, 10)},
            }),
            (20, {
                "Root": root_tr(fwd=0.08, pitch=8, yaw=0),
                "Arm_R": {"rot": (48, 0, -6)},
                "Arm_L": {"rot": (45, 0, 6)},
            }),
            (26, {}),
        ]),
        # 3. armadura_de_magma: Cross arms & spin-erupt magma stance
        "skill_armadura_de_magma": (24, [
            (1, {}),
            (7, {
                "Root": root_tr(up=-0.06, pitch=10),
                "Spine": {"rot": (14, 0, 0)},
                "Arm_R": {"rot": (32, 30, 34)},
                "Arm_L": {"rot": (32, -30, -34)},
            }),
            (14, {
                "Root": root_tr(up=0.14, pitch=-10),
                "Spine": {"rot": (-16, 0, 0)},
                "Head": {"rot": (-18, 0, 0)},
                "Arm_R": {"rot": (-68, 0, -64)},
                "Arm_L": {"rot": (-68, 0, 64)},
            }),
            (24, {}),
        ]),
        # 4. chuva_de_meteoros: Levitate high, staff raised to heavens, pull meteors down!
        "skill_chuva_de_meteoros": (28, [
            (1, {}),
            (9, {
                "Root": root_tr(up=0.32, pitch=-14),
                "Spine": {"rot": (-22, 0, 0)},
                "Head": {"rot": (-28, 0, 0)},
                "Arm_R": {"rot": (-140, 0, -24)},
                "Arm_L": {"rot": (-135, 0, 24)},
            }),
            (16, {
                "Root": root_tr(up=0.38, pitch=-18, yaw=14),
                "Spine": {"rot": (-26, 10, 0)},
                "Head": {"rot": (-32, 0, 0)},
                "Arm_R": {"rot": (-148, 0, -32)},
                "Arm_L": {"rot": (-142, 0, 32)},
            }),
            (21, {
                "Root": root_tr(fwd=0.14, up=0.06, pitch=20),
                "Spine": {"rot": (28, 0, 0)},
                "Arm_R": {"rot": (88, 0, 14)},
                "Arm_L": {"rot": (82, 0, -14)},
            }),
            (28, {}),
        ]),
        # 5. combustao_espontanea: Sharp double-hand snap detonation
        "skill_combustao_espontanea": (20, [
            (1, {}),
            (6, {
                "Root": root_tr(fwd=-0.06, up=0.04),
                "Arm_R": {"rot": (45, 25, 24)},
                "Arm_L": {"rot": (45, -25, -24)},
                "Spine": {"rot": (8, 0, 0)},
            }),
            (10, {
                "Root": root_tr(fwd=0.12, up=0.08, pitch=-10),
                "Spine": {"rot": (-14, 0, 0)},
                "Head": {"rot": (-14, 0, 0)},
                "Arm_R": {"rot": (20, 0, -78)},
                "Arm_L": {"rot": (20, 0, 78)},
            }),
            (20, {}),
        ]),
        # 6. escudo_flamejante: Circular staff flourish creating flame barrier
        "skill_escudo_flamejante": (24, [
            (1, {}),
            (6, {
                "Root": root_tr(up=0.04, yaw=30),
                "Arm_R": {"rot": (-75, 20, -30)},
                "Arm_L": {"rot": (40, -15, 20)},
            }),
            (12, {
                "Root": root_tr(up=0.08, yaw=-30),
                "Arm_R": {"rot": (45, -20, 28)},
                "Arm_L": {"rot": (-75, 15, 30)},
            }),
            (18, {
                "Root": root_tr(up=0.04, yaw=0),
                "Arm_R": {"rot": (35, 0, -32)},
                "Arm_L": {"rot": (35, 0, 32)},
            }),
            (24, {}),
        ]),
        # 7. labareda_infernal: Slam staff tip to ground unleashing fire wave
        "skill_labareda_infernal": (24, [
            (1, {}),
            (8, {
                "Root": root_tr(up=0.18, pitch=-10),
                "Spine": {"rot": (-16, -12, 0)},
                "Arm_R": {"rot": (-128, 0, -12)},
                "Arm_L": {"rot": (-60, 0, 24)},
            }),
            (14, {
                "Root": root_tr(fwd=0.18, up=-0.08, pitch=24),
                "Spine": {"rot": (30, 14, 0)},
                "Head": {"rot": (-16, 0, 0)},
                "Arm_R": {"rot": (96, 0, 8)},
                "Arm_L": {"rot": (48, 0, 22)},
            }),
            (24, {}),
        ]),
        # 8. passo_de_cinzas: Crouching dash-spin vanish pose
        "skill_passo_de_cinzas": (22, [
            (1, {}),
            (6, {
                "Root": root_tr(up=-0.10, pitch=20, yaw=120),
                "Arm_R": {"rot": (-25, 0, -45)},
                "Arm_L": {"rot": (-25, 0, 45)},
            }),
            (12, {
                "Root": root_tr(fwd=0.22, up=0.14, pitch=14, yaw=270),
                "Arm_R": {"rot": (35, 0, -60)},
                "Arm_L": {"rot": (35, 0, 60)},
            }),
            (17, {"Root": root_tr(fwd=0.10, up=0.04, yaw=360)}),
            (22, {"Root": root_tr(yaw=360)}),
        ]),
        # 9. furia_ignea: Wild double-arm power surge, head thrown back
        "skill_furia_ignea": (24, [
            (1, {}),
            (6, {
                "Root": root_tr(up=-0.08, pitch=14),
                "Spine": {"rot": (18, 0, 0)},
                "Arm_R": {"rot": (42, 0, 18)},
                "Arm_L": {"rot": (42, 0, -18)},
            }),
            (13, {
                "Root": root_tr(up=0.18, pitch=-18),
                "Spine": {"rot": (-26, 0, 0)},
                "Head": {"rot": (-34, 0, 0)},
                "Arm_R": {"rot": (-126, 0, -52)},
                "Arm_L": {"rot": (-126, 0, 52)},
            }),
            (18, {
                "Root": root_tr(up=0.14, pitch=-14),
                "Arm_R": {"rot": (-110, 0, -44)},
                "Arm_L": {"rot": (-110, 0, 44)},
            }),
            (24, {}),
        ]),
        # 10. cataclismo_infernal: Soaring levitation + massive dual-arm cataclysm drop!
        "skill_cataclismo_infernal": (28, [
            (1, {}),
            (10, {
                "Root": root_tr(up=0.44, pitch=-16, yaw=180),
                "Spine": {"rot": (-24, 0, 0)},
                "Head": {"rot": (-30, 0, 0)},
                "Arm_R": {"rot": (-146, 0, -34)},
                "Arm_L": {"rot": (-146, 0, 34)},
            }),
            (17, {
                "Root": root_tr(fwd=0.22, up=-0.08, pitch=30, yaw=360),
                "Spine": {"rot": (38, 0, 0)},
                "Head": {"rot": (-22, 0, 0)},
                "Arm_R": {"rot": (102, 0, 12)},
                "Arm_L": {"rot": (102, 0, -12)},
            }),
            (23, {"Root": root_tr(fwd=0.12, up=-0.04, pitch=14, yaw=360)}),
            (28, {"Root": root_tr(yaw=360)}),
        ]),
        # 11. supernova_incandescente: Inward curl -> explosive star-burst pose!
        "skill_supernova_incandescente": (28, [
            (1, {}),
            (9, {
                "Root": root_tr(up=0.12, pitch=20),
                "Spine": {"rot": (26, 0, 0)},
                "Head": {"rot": (18, 0, 0)},
                "Arm_R": {"rot": (52, 34, 38)},
                "Arm_L": {"rot": (52, -34, -38)},
            }),
            (15, {
                "Root": root_tr(up=0.38, pitch=-20),
                "Spine": {"rot": (-28, 0, 0)},
                "Head": {"rot": (-34, 0, 0)},
                "Arm_R": {"rot": (-112, 0, -82)},
                "Arm_L": {"rot": (-112, 0, 82)},
            }),
            (22, {
                "Root": root_tr(up=0.24, pitch=-12),
                "Arm_R": {"rot": (-90, 0, -68)},
                "Arm_L": {"rot": (-90, 0, 68)},
            }),
            (28, {}),
        ]),
        # 12. selo_fenix_ancestral: Wide wingspan phoenix ascension!
        "skill_selo_fenix_ancestral": (28, [
            (1, {}),
            (8, {
                "Root": root_tr(up=0.26, pitch=-10),
                "Arm_R": {"rot": (-30, 0, -86)},
                "Arm_L": {"rot": (-30, 0, 86)},
                "Head": {"rot": (-22, 0, 0)},
            }),
            (16, {
                "Root": root_tr(fwd=0.12, up=0.46, pitch=-22),
                "Spine": {"rot": (-24, 0, 0)},
                "Head": {"rot": (-34, 0, 0)},
                "Arm_R": {"rot": (-65, 0, -96)},
                "Arm_L": {"rot": (-65, 0, 96)},
                "Leg_R": {"rot": (-20, 0, 0)},
                "Leg_L": {"rot": (-20, 0, 0)},
            }),
            (22, {
                "Root": root_tr(fwd=0.06, up=0.18, pitch=-8),
                "Arm_R": {"rot": (-25, 0, -50)},
                "Arm_L": {"rot": (-25, 0, 50)},
            }),
            (28, {}),
        ]),
    }
    return anims


def get_cleric_animations():
    anims = {
        "Idle": (40, [
            (1,  {"Root": root_tr(up=0.008), "Spine": {"rot": (0, 0, 0)}, "Arm_R": {"rot": (4, 0, -2)}, "Arm_L": {"rot": (8, 0, 4)}, "Cape": {"rot": (3, 0, 0)}}),
            (20, {"Root": root_tr(up=0.032), "Spine": {"rot": (-2, 3, 0)}, "Head": {"rot": (2, -3, 0)}, "Arm_R": {"rot": (-6, 0, -6)}, "Arm_L": {"rot": (4, 0, 8)}, "Cape": {"rot": (9, 0, 0)}}),
            (40, {"Root": root_tr(up=0.008), "Spine": {"rot": (0, 0, 0)}, "Arm_R": {"rot": (4, 0, -2)}, "Arm_L": {"rot": (8, 0, 4)}, "Cape": {"rot": (3, 0, 0)}}),
        ]),
        "Walk": build_common_walk("float"),
        "Attack": (20, [
            (1, {}),
            (7, {
                "Root": root_tr(fwd=-0.04, up=0.04, yaw=-14),
                "Spine": {"rot": (-10, -14, 0)},
                "Arm_R": {"rot": (-78, 0, -12)},
                "Arm_L": {"rot": (16, 0, 10)},
            }),
            (12, {
                "Root": root_tr(fwd=0.14, up=0.02, pitch=10, yaw=16),
                "Spine": {"rot": (14, 18, 0)},
                "Arm_R": {"rot": (62, 0, 8)},
                "Arm_L": {"rot": (-12, 0, 14)},
                "Cape": {"rot": (22, 0, 0)},
            }),
            (20, {}),
        ]),
        "Hit": build_common_hit(),
        "Death": build_common_death(),

        # --- 12 UNIQUE CLERIC SKILLS ---
        # 1. cura: Gentle staff lift + warm blessing bow
        "skill_cura": (24, [
            (1, {}),
            (8, {
                "Root": root_tr(up=0.08, pitch=-8),
                "Spine": {"rot": (-12, 0, 0)},
                "Head": {"rot": (-14, 0, 0)},
                "Arm_R": {"rot": (-110, 0, -14)},
                "Arm_L": {"rot": (35, -15, -12)},
                "Cape": {"rot": (16, 0, 0)},
            }),
            (16, {
                "Root": root_tr(up=0.04, pitch=10),
                "Spine": {"rot": (12, 0, 0)},
                "Head": {"rot": (14, 0, 0)},
                "Arm_R": {"rot": (-70, 0, -10)},
                "Arm_L": {"rot": (45, -18, -16)},
            }),
            (24, {}),
        ]),
        # 2. cura_em_area: Spinning radiant staff arc overhead
        "skill_cura_em_area": (26, [
            (1, {}),
            (7, {
                "Root": root_tr(up=0.12, yaw=120),
                "Arm_R": {"rot": (-122, 0, -28)},
                "Arm_L": {"rot": (-45, 0, 35)},
                "Cape": {"rot": (36, 0, 0)},
            }),
            (14, {
                "Root": root_tr(up=0.18, yaw=250),
                "Arm_R": {"rot": (-130, 0, -34)},
                "Arm_L": {"rot": (-55, 0, 42)},
                "Cape": {"rot": (42, 0, 0)},
            }),
            (20, {
                "Root": root_tr(up=0.06, yaw=360),
                "Arm_R": {"rot": (-90, 0, -18)},
                "Cape": {"rot": (22, 0, 0)},
            }),
            (26, {"Root": root_tr(yaw=360)}),
        ]),
        # 3. escudo_sagrado: Firm forward staff plant + protective tome raise
        "skill_escudo_sagrado": (24, [
            (1, {}),
            (7, {
                "Root": root_tr(up=0.06),
                "Arm_R": {"rot": (-72, 0, -10)},
                "Arm_L": {"rot": (30, 0, 12)},
            }),
            (13, {
                "Root": root_tr(fwd=0.10, up=-0.06, pitch=10),
                "Spine": {"rot": (12, 0, 0)},
                "Arm_R": {"rot": (42, 0, 6)},
                "Arm_L": {"rot": (56, -24, -18)},
                "Cape": {"rot": (24, 0, 0)},
            }),
            (24, {}),
        ]),
        # 4. purificacao: Brisk upward staff sweep clearing darkness
        "skill_purificacao": (22, [
            (1, {}),
            (6, {
                "Root": root_tr(up=-0.04, yaw=24),
                "Spine": {"rot": (10, 20, 0)},
                "Arm_R": {"rot": (45, 20, 24)},
                "Arm_L": {"rot": (25, 0, 12)},
            }),
            (13, {
                "Root": root_tr(up=0.14, pitch=-12, yaw=-24),
                "Spine": {"rot": (-18, -22, 0)},
                "Head": {"rot": (-18, 12, 0)},
                "Arm_R": {"rot": (-124, -18, -36)},
                "Arm_L": {"rot": (-62, 0, 38)},
                "Cape": {"rot": (34, 0, 0)},
            }),
            (22, {}),
        ]),
        # 5. luz_restauradora: Serene levitating prayer with arms open wide
        "skill_luz_restauradora": (26, [
            (1, {}),
            (9, {
                "Root": root_tr(up=0.22, pitch=-8),
                "Spine": {"rot": (-14, 0, 0)},
                "Head": {"rot": (-22, 0, 0)},
                "Arm_R": {"rot": (-58, 0, -68)},
                "Arm_L": {"rot": (-58, 0, 68)},
                "Cape": {"rot": (30, 0, 0)},
            }),
            (18, {
                "Root": root_tr(up=0.26, pitch=-10),
                "Spine": {"rot": (-16, 0, 0)},
                "Head": {"rot": (-26, 0, 0)},
                "Arm_R": {"rot": (-66, 0, -76)},
                "Arm_L": {"rot": (-66, 0, 76)},
                "Cape": {"rot": (36, 0, 0)},
            }),
            (26, {}),
        ]),
        # 6. martelo_sagrado: Overhead righteous staff/hammer smite!
        "skill_martelo_sagrado": (24, [
            (1, {}),
            (8, {
                "Root": root_tr(fwd=-0.06, up=0.18, pitch=-14),
                "Spine": {"rot": (-22, -12, 0)},
                "Arm_R": {"rot": (-142, 0, -10)},
                "Arm_L": {"rot": (-90, 0, 18)},
                "Cape": {"rot": (28, 0, 0)},
            }),
            (14, {
                "Root": root_tr(fwd=0.24, up=-0.06, pitch=24),
                "Spine": {"rot": (34, 16, 0)},
                "Head": {"rot": (-16, -12, 0)},
                "Arm_R": {"rot": (98, 0, 12)},
                "Arm_L": {"rot": (44, 0, 22)},
                "Cape": {"rot": (46, 0, 0)},
            }),
            (24, {}),
        ]),
        # 7. bencao_divina: Graceful kneeling prayer rising into radiant blessing
        "skill_bencao_divina": (26, [
            (1, {}),
            (8, {
                "Root": root_tr(up=-0.12, pitch=12),
                "Spine": {"rot": (16, 0, 0)},
                "Head": {"rot": (18, 0, 0)},
                "Arm_R": {"rot": (38, 22, 24)},
                "Arm_L": {"rot": (38, -22, -24)},
            }),
            (16, {
                "Root": root_tr(up=0.14, pitch=-12),
                "Spine": {"rot": (-16, 0, 0)},
                "Head": {"rot": (-22, 0, 0)},
                "Arm_R": {"rot": (-118, 0, -28)},
                "Arm_L": {"rot": (-88, 0, 32)},
                "Cape": {"rot": (32, 0, 0)},
            }),
            (26, {}),
        ]),
        # 8. aura_de_protecao: Wide circular sanctuary barrier sweep
        "skill_aura_de_protecao": (24, [
            (1, {}),
            (7, {
                "Root": root_tr(up=0.06, yaw=36),
                "Arm_R": {"rot": (30, 0, -72)},
                "Arm_L": {"rot": (30, 0, 72)},
                "Cape": {"rot": (26, 0, 0)},
            }),
            (15, {
                "Root": root_tr(up=0.10, yaw=-36),
                "Arm_R": {"rot": (-20, 0, -82)},
                "Arm_L": {"rot": (-20, 0, 82)},
                "Cape": {"rot": (32, 0, 0)},
            }),
            (24, {}),
        ]),
        # 9. paz_espiritual: Calm meditative float + gentle head bow
        "skill_paz_espiritual": (26, [
            (1, {}),
            (9, {
                "Root": root_tr(up=0.16),
                "Spine": {"rot": (4, 0, 0)},
                "Head": {"rot": (16, 0, 0)},
                "Arm_R": {"rot": (30, 20, 26)},
                "Arm_L": {"rot": (30, -20, -26)},
                "Cape": {"rot": (18, 0, 0)},
            }),
            (18, {
                "Root": root_tr(up=0.20),
                "Head": {"rot": (12, 0, 0)},
                "Arm_R": {"rot": (24, 18, 22)},
                "Arm_L": {"rot": (24, -18, -22)},
                "Cape": {"rot": (22, 0, 0)},
            }),
            (26, {}),
        ]),
        # 10. ressurreicao_mistica: Dramatic skyward invocation pulling soul back!
        "skill_ressurreicao_mistica": (28, [
            (1, {}),
            (8, {
                "Root": root_tr(up=-0.10, pitch=18),
                "Spine": {"rot": (22, 0, 0)},
                "Arm_R": {"rot": (60, 0, 12)},
                "Arm_L": {"rot": (60, 0, -12)},
            }),
            (17, {
                "Root": root_tr(up=0.34, pitch=-18),
                "Spine": {"rot": (-24, 0, 0)},
                "Head": {"rot": (-32, 0, 0)},
                "Arm_R": {"rot": (-144, 0, -24)},
                "Arm_L": {"rot": (-138, 0, 24)},
                "Cape": {"rot": (48, 0, 0)},
            }),
            (22, {
                "Root": root_tr(up=0.26, pitch=-12),
                "Arm_R": {"rot": (-130, 0, -20)},
                "Arm_L": {"rot": (-124, 0, 20)},
            }),
            (28, {}),
        ]),
        # 11. santuario_celestial: Levitating holy cross-arms cathedral aura!
        "skill_santuario_celestial": (28, [
            (1, {}),
            (8, {
                "Root": root_tr(up=0.20, pitch=8),
                "Arm_R": {"rot": (34, 30, 32)},
                "Arm_L": {"rot": (34, -30, -32)},
            }),
            (16, {
                "Root": root_tr(up=0.40, pitch=-14),
                "Spine": {"rot": (-18, 0, 0)},
                "Head": {"rot": (-28, 0, 0)},
                "Arm_R": {"rot": (-18, 0, -90)},
                "Arm_L": {"rot": (-18, 0, 90)},
                "Cape": {"rot": (52, 0, 0)},
            }),
            (22, {
                "Root": root_tr(up=0.32, pitch=-10),
                "Arm_R": {"rot": (-14, 0, -80)},
                "Arm_L": {"rot": (-14, 0, 80)},
            }),
            (28, {}),
        ]),
        # 12. colera_dos_arcanjos: Soaring angelic smite thrusting staff downward!
        "skill_colera_dos_arcanjos": (28, [
            (1, {}),
            (11, {
                "Root": root_tr(up=0.46, pitch=-20),
                "Spine": {"rot": (-24, -14, 0)},
                "Head": {"rot": (-30, 0, 0)},
                "Arm_R": {"rot": (-148, 0, -18)},
                "Arm_L": {"rot": (-72, 0, 72)},
                "Cape": {"rot": (60, 0, 0)},
            }),
            (17, {
                "Root": root_tr(fwd=0.26, up=-0.06, pitch=28),
                "Spine": {"rot": (36, 18, 0)},
                "Head": {"rot": (-20, -12, 0)},
                "Arm_R": {"rot": (106, 0, 10)},
                "Arm_L": {"rot": (30, 0, 52)},
                "Cape": {"rot": (56, 0, 0)},
            }),
            (23, {"Root": root_tr(fwd=0.14, up=-0.02, pitch=14)}),
            (28, {}),
        ]),
    }
    return anims


HERO_PIPELINE = {
    "warrior": get_warrior_animations,
    "archer":  get_archer_animations,
    "mage":    get_mage_animations,
    "cleric":  get_cleric_animations,
}


def process_hero(hero_key: str):
    glb_path = os.path.join(MODELS_DIR, f"{hero_key}.glb")
    if not os.path.exists(glb_path):
        print(f"[SKIP] Missing {glb_path}")
        return

    print(f"\n=== Rigging & Animating {hero_key}.glb ===")
    meshes = import_and_prepare_meshes(glb_path)
    arm_obj = create_chibi_armature(meshes, hero_key)

    bpy.context.scene.render.fps = FPS
    anims = HERO_PIPELINE[hero_key]()
    for act_name, (total_frames, keyframes) in anims.items():
        create_action_from_poses(arm_obj, act_name, keyframes, total_frames)

    # Select armature + all meshes for glTF export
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
    print(f"[DONE] {hero_key}.glb -> {len(anims)} animations exported ({size_kb:.1f} KB)")


def main():
    for hero_key in ("warrior", "archer", "mage", "cleric"):
        process_hero(hero_key)
    print("\n=== ALL 4 STARTER HEROES RIGGED & ANIMATED SUCCESSFULLY ===")


if __name__ == "__main__":
    main()

