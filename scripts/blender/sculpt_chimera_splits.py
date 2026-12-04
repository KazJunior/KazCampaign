"""
Custom High-Craft Faceted Low-Poly Sculpts: Fase 2 da Quimera Ancestral
  1. Leão Quimérico     (quimera_leao.glb)     — Fiery Golden-Amber Apex Lion (#F59E0B)
  2. Serpente Quimérica (quimera_serpente.glb) — Coiled Hooded Toxic Emerald Cobra (#10B981)
  3. Cabra Quimérica    (quimera_cabra.glb)    — Arcane Violet Thorn-Bastion Mountain Ram (#8B5CF6)

Crafted in the exact faceted low-poly boss style of Leviatã, Astaroth, Devorador & A Quimera Ancestral.
Each model is joined into a single clean flat-shaded multi-material GLB grounded at Z=0, facing -Y (+Z in Three.js).
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models"))
PREVIEW_DIR = os.environ.get(
    "BOSS_PREVIEW_DIR",
    r"C:\Users\RKHJ\.gemini\antigravity\brain\806c3324-4111-4a4d-adf2-0f93bc09c8dd\scratch",
)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.52, metallic=0.14, emission_hex=None, emission_strength=0.0):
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


def catmull_rom(pts, samples_per_seg=2):
    P = [Vector(p) for p in pts]
    P = [P[0]] + P + [P[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for s in range(samples_per_seg):
            t = s / float(samples_per_seg)
            t2, t3 = t * t, t * t * t
            pt = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            out.append(pt)
    out.append(P[-2])
    return out


def link_flat(name, bm, mats, mat_idx_default=0):
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for mm in mats:
        obj.data.materials.append(mm)
    for p in obj.data.polygons:
        p.use_smooth = False
        if p.material_index >= len(mats):
            p.material_index = mat_idx_default
    return obj


def add_loft(name, rings_pts, mats, mat_per_ring=None, cap_start=True, cap_end=True, face_mat_fn=None):
    bm = bmesh.new()
    rings = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings_pts]
    n_s = len(rings[0])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(n_s):
            sn = (s + 1) % n_s
            if face_mat_fn is not None:
                mi = face_mat_fn(i, s)
            elif mat_per_ring is not None:
                mi = mat_per_ring[i]
            else:
                mi = 0
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s])).material_index = mi
    if cap_start:
        c0 = sum((v.co for v in rings[0]), Vector()) / n_s
        v0 = bm.verts.new(c0)
        mi0 = mat_per_ring[0] if mat_per_ring else 0
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((rings[0][sn], rings[0][s], v0)).material_index = mi0
    if cap_end:
        c1 = sum((v.co for v in rings[-1]), Vector()) / n_s
        v1 = bm.verts.new(c1)
        mi1 = mat_per_ring[-1] if mat_per_ring else 0
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((rings[-1][s], rings[-1][sn], v1)).material_index = mi1
    return link_flat(name, bm, mats)


def add_smooth_tube_pt(name, joints, radii_xy, mats, n=8, mat_per_seg=None, init_up=(0, 0, 1)):
    P = [Vector(j) for j in joints]
    rings = []
    frames = []
    prev_up = Vector(init_up).normalized()
    for i, p in enumerate(P):
        if i == 0:
            tang = (P[1] - P[0]).normalized()
        elif i == len(P) - 1:
            tang = (P[-1] - P[-2]).normalized()
        else:
            tang = (P[i + 1] - P[i - 1]).normalized()
        up = prev_up - tang * prev_up.dot(tang)
        if up.length < 1e-4:
            up = Vector((0, -1, 0)) if abs(tang.y) < 0.9 else Vector((1, 0, 0))
            up = up - tang * up.dot(tang)
        up.normalize()
        prev_up = up
        side = tang.cross(up).normalized()
        rx, ry = radii_xy[i]
        frames.append((p, tang, side, up, rx, ry))
        ring = []
        for k in range(n):
            a = 2.0 * math.pi * k / n
            ring.append(p + side * (math.cos(a) * rx) + up * (math.sin(a) * ry))
        rings.append(ring)
    add_loft(name, rings, mats, mat_per_ring=mat_per_seg)
    return frames


def add_curved_horn(name, pts, widths, thicknesses, up_hint, mats, base_mi=0, tip_mi=1):
    bm = bmesh.new()
    P = [Vector(p) for p in pts]
    u_ref = Vector(up_hint).normalized()
    rings = []
    for i in range(len(P) - 1):
        d = (P[i + 1] - P[i]).normalized()
        side = d.cross(u_ref)
        if side.length < 1e-4:
            side = d.cross(Vector((0, 1, 0)))
        side.normalize()
        up = side.cross(d).normalized()
        w, th = widths[i], thicknesses[i]
        rings.append([
            bm.verts.new(P[i] + up * w),
            bm.verts.new(P[i] + side * th),
            bm.verts.new(P[i] - up * (w * 0.78)),
            bm.verts.new(P[i] - side * th),
        ])
    tip = bm.verts.new(P[-1])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(4):
            sn = (s + 1) % 4
            f = bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
            f.material_index = tip_mi if (i >= len(rings) - 2 or s == 0) else base_mi
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((rings[-1][s], rings[-1][sn], tip)).material_index = tip_mi
    return link_flat(name, bm, mats)


def add_plate_shard(name, base_l, base_r, tip, thickness_dir, thick=0.03, mats=None, mi=0, mid_bulge=0.018):
    bl, br, tp = Vector(base_l), Vector(base_r), Vector(tip)
    td = Vector(thickness_dir).normalized()
    mid_b = (bl + br) * 0.5
    mid_c = mid_b.lerp(tp, 0.48) + td * mid_bulge
    bm = bmesh.new()
    f_l = bm.verts.new(bl + td * (thick * 0.5))
    f_r = bm.verts.new(br + td * (thick * 0.5))
    f_m = bm.verts.new(mid_c + td * (thick * 0.72))
    b_l = bm.verts.new(bl - td * (thick * 0.5))
    b_r = bm.verts.new(br - td * (thick * 0.5))
    b_m = bm.verts.new(mid_c - td * (thick * 0.45))
    v_t = bm.verts.new(tp)
    for fc in [
        (f_l, f_r, f_m), (f_l, f_m, v_t), (f_m, f_r, v_t),
        (b_r, b_l, b_m), (b_m, b_l, v_t), (b_r, b_m, v_t),
        (b_l, f_l, v_t), (f_r, b_r, v_t), (f_l, b_l, b_r, f_r),
    ]:
        bm.faces.new(fc).material_index = mi
    return link_flat(name, bm, mats)


def add_fin_blade(name, base_pos, out_dir, sweep_dir, length=0.22, base_w=0.18, thickness=0.05,
                  sweep_amt=0.12, mats=None, base_mi=0, tip_mi=1):
    o = Vector(out_dir).normalized()
    sw = Vector(sweep_dir).normalized()
    side = o.cross(sw)
    if side.length < 1e-4:
        side = o.cross(Vector((1, 0, 0)))
    side.normalize()
    sw = side.cross(o).normalized()
    bp = Vector(base_pos)
    bm = bmesh.new()
    b0 = bm.verts.new(bp - sw * (base_w * 0.55) - o * 0.03)
    b1 = bm.verts.new(bp + side * (thickness * 0.65) + o * 0.01)
    b2 = bm.verts.new(bp + sw * (base_w * 0.55) - o * 0.03)
    b3 = bm.verts.new(bp - side * (thickness * 0.65) + o * 0.01)
    mc = bp + o * (length * 0.48) + sw * (sweep_amt * 0.40)
    m0 = bm.verts.new(mc - sw * (base_w * 0.24))
    m1 = bm.verts.new(mc + side * (thickness * 0.36))
    m2 = bm.verts.new(mc + sw * (base_w * 0.28))
    m3 = bm.verts.new(mc - side * (thickness * 0.36))
    tip = bm.verts.new(bp + o * length + sw * sweep_amt)
    br, mr = [b0, b1, b2, b3], [m0, m1, m2, m3]
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((br[s], br[sn], mr[sn], mr[s])).material_index = base_mi
        bm.faces.new((mr[s], mr[sn], tip)).material_index = tip_mi
    return link_flat(name, bm, mats)


def add_diamond_gem(name, center, right_v, fwd_v, up_v, w, d, h, mats, mi=0):
    c = Vector(center)
    rv = Vector(right_v).normalized()
    fv = Vector(fwd_v).normalized()
    uv = Vector(up_v).normalized()
    bm = bmesh.new()
    v_top = bm.verts.new(c + uv * h)
    v_bot = bm.verts.new(c - uv * h)
    v_r = bm.verts.new(c + rv * w)
    v_l = bm.verts.new(c - rv * w)
    v_f = bm.verts.new(c + fv * d)
    v_b = bm.verts.new(c - fv * (d * 0.70))
    for tri in [
        (v_top, v_f, v_r), (v_top, v_l, v_f), (v_top, v_r, v_b), (v_top, v_b, v_l),
        (v_bot, v_r, v_f), (v_bot, v_f, v_l), (v_bot, v_b, v_r), (v_bot, v_l, v_b),
    ]:
        bm.faces.new(tri).material_index = mi
    return link_flat(name, bm, mats)


def add_local_hull(name, origin, right_v, fwd_v, up_v, v_local, f_idx, mats, mi=0):
    bm = bmesh.new()
    bv = [bm.verts.new(origin + right_v * vx + fwd_v * vy + up_v * vz) for (vx, vy, vz) in v_local]
    for f in f_idx:
        bm.faces.new([bv[k] for k in f]).material_index = mi
    return link_flat(name, bm, mats)


def finalize_export_and_render(model_name, target_h, bg_col, rim_col, cam_views, ped_r=0.56):
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    hero.name = model_name

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in hero.bound_box:
        w = hero.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = target_h / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    hero.location = Vector((-cx * scale, -cy * scale, -mn.z * scale))
    hero.scale = hero.scale * scale
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    out_glb = os.path.join(MODELS_DIR, f"{model_name}.glb")
    os.makedirs(MODELS_DIR, exist_ok=True)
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
    tri_count = sum(len(p.vertices) - 2 for p in hero.data.polygons)
    print(f"[GLB] {model_name}.glb ({os.path.getsize(out_glb):,} bytes, {tri_count:,} tris)")

    # Multi-angle EEVEE preview renders
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 760
    scene.render.resolution_y = 560

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = bg_col
        bg.inputs["Strength"].default_value = 0.80

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=ped_r, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.4, 2.8), 190, (1.0, 0.96, 0.92), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.5, 1.8, 2.5), 155, rim_col, (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 80, (0.90, 0.90, 0.95))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    for fname, cam_loc, target in cam_views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW] Rendered {out_png}")


# =============================================================================
# 1. LEÃO QUIMÉRICO (quimera_leao.glb) — Fiery Amber-Gold Apex Lion (#F59E0B)
# =============================================================================
def build_quimera_leao():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    m_coat   = make_mat("ql_coat",   0xb86214, roughness=0.54, metallic=0.10)   # 0: rich golden-amber lion coat
    m_coat_d = make_mat("ql_coat_d", 0x7a3808, roughness=0.62, metallic=0.10)   # 1: deep bronze muscle shadows
    m_mane   = make_mat("ql_mane",   0x401806, roughness=0.68, metallic=0.08)   # 2: dark mahogany lion mane base
    m_mane_h = make_mat("ql_mane_h", 0x9c3d0c, roughness=0.56, metallic=0.10)   # 3: fiery auburn mane tips
    m_claw   = make_mat("ql_claw",   0xf0e6d2, roughness=0.36, metallic=0.06)   # 4: ivory saber fangs & claws
    m_amber  = make_mat("ql_amber",  0xe67e00, roughness=0.20, metallic=0.10,
                        emission_hex=0xf59e0b, emission_strength=0.78)          # 5: blazing solar-amber rage glow (#F59E0B)
    m_gold   = make_mat("ql_gold",   0xffc830, roughness=0.14, metallic=0.08,
                        emission_hex=0xffcc22, emission_strength=1.22)          # 6: fierce roaring eyes & core fangs!
    mats = [m_coat, m_coat_d, m_mane, m_mane_h, m_claw, m_amber, m_gold]

    # Powerful Prowling Feline Body (muscular chest, narrow waist, coiled hindquarters)
    body_pts = [
        (0.0, -0.38, 0.56),
        (0.0, -0.14, 0.54),
        (0.0,  0.12, 0.48),
        (0.0,  0.36, 0.50),
        (0.0,  0.50, 0.46),
    ]
    add_smooth_tube_pt("lion_body", body_pts, [(0.26, 0.24), (0.27, 0.25), (0.19, 0.19), (0.22, 0.21), (0.14, 0.14)], mats, n=8, mat_per_seg=[0, 1, 0, 1])

    # Dynamic S-Curved Lion Tail sweeping up-right with Fiery Spiked Tuft!
    tail_pts = [(0.0, 0.48, 0.46), (0.08, 0.72, 0.44), (0.20, 0.88, 0.58), (0.16, 0.84, 0.82), (0.08, 0.72, 0.92)]
    add_smooth_tube_pt("lion_tail", tail_pts, [(0.065, 0.065), (0.048, 0.048), (0.040, 0.040), (0.036, 0.036), (0.028, 0.028)], mats, n=6, mat_per_seg=[1, 0, 0, 1])
    t_tip = Vector(tail_pts[-1])
    for tk in range(5):
        a = tk * (2.0 * math.pi / 5.0)
        off = Vector((math.cos(a) * 0.06, math.sin(a) * 0.06, 0.02))
        add_plate_shard(f"tuft_{tk}", t_tip, t_tip + off, t_tip + Vector((-0.08, -0.10, 0.14)) + off * 1.4, (0, 0, 1), 0.030, mats, 5 if tk % 2 == 0 else 2, 0.012)

    # 4 Muscular Clawed Lion Legs (front legs wide & aggressive with gleaming slash claws!)
    leg_defs = [
        ("fl_R", -1, [(-0.22, -0.32, 0.52), (-0.28, -0.38, 0.34), (-0.26, -0.36, 0.18), (-0.28, -0.44, 0.05)], [(0.115, 0.125), (0.090, 0.098), (0.078, 0.084), (0.102, 0.125)], 0),
        ("fl_L",  1, [( 0.22, -0.32, 0.52), ( 0.28, -0.38, 0.34), ( 0.26, -0.36, 0.18), ( 0.28, -0.44, 0.05)], [(0.115, 0.125), (0.090, 0.098), (0.078, 0.084), (0.102, 0.125)], 0),
        ("bl_R", -1, [(-0.20,  0.34, 0.48), (-0.25,  0.46, 0.31), (-0.23,  0.48, 0.16), (-0.24,  0.40, 0.05)], [(0.120, 0.130), (0.088, 0.095), (0.072, 0.078), (0.092, 0.112)], 1),
        ("bl_L",  1, [( 0.20,  0.34, 0.48), ( 0.25,  0.46, 0.31), ( 0.23,  0.48, 0.16), ( 0.24,  0.40, 0.05)], [(0.120, 0.130), (0.088, 0.095), (0.072, 0.078), (0.092, 0.112)], 1),
    ]
    for lname, sx, lpts, lrads, lmi in leg_defs:
        add_smooth_tube_pt(lname, lpts, lrads, mats, n=6, mat_per_seg=[lmi, 0, lmi], init_up=(0, -1, 0))
        paw = Vector(lpts[-1])
        add_diamond_gem(f"{lname}_paw", paw + Vector((0, -0.02, -0.01)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.112, 0.135, 0.044, mats, lmi)
        # Razor claws (front claws longer & blazing amber-tipped for "Garras do Leão"!)
        is_front = lname.startswith("fl")
        for ci, coff in enumerate((-0.062, 0.0, 0.062)):
            add_plate_shard(
                f"{lname}_claw_{ci}",
                paw + Vector((coff - 0.020, -0.10, -0.01)), paw + Vector((coff + 0.020, -0.10, -0.01)),
                paw + Vector((coff * 1.15, -0.23 if is_front else -0.18, -0.045)), (0, 0, 1), 0.024, mats, 5 if (is_front and ci == 1) else 4, 0.012,
            )

    # Majestic Roaring Lion Head + Huge Double-Layered Fiery Spiked Mane!
    h_pos = Vector((0.0, -0.62, 0.78))
    add_smooth_tube_pt("lion_neck", [(0.0, -0.34, 0.58), (0.0, -0.48, 0.68), h_pos + Vector((0.0, 0.08, -0.02))], [(0.21, 0.20), (0.19, 0.18), (0.16, 0.16)], mats, n=8, mat_per_seg=[2, 2])
    fwd = Vector((0.0, -0.98, -0.18)).normalized()
    up  = Vector((0.0, -0.18, 0.98)).normalized()
    rgt = fwd.cross(up).normalized()
    up  = rgt.cross(fwd).normalized()

    # 26-Shard Double-Layered Apex Mane (dark mahogany inner + fiery amber-tipped crown!)
    mane_c = h_pos - fwd * 0.02
    for layer, (count, r_in, r_out, back_off, ang_off, th) in enumerate([
        (14, 0.12, 0.36, 0.08, 0.00, 0.065),
        (12, 0.13, 0.44, 0.20, 0.26, 0.070),
    ]):
        for mk in range(count):
            ang = (2.0 * math.pi * mk) / count + ang_off
            rad_dir = (rgt * math.cos(ang) + up * math.sin(ang)).normalized()
            tan_dir = (-rgt * math.sin(ang) + up * math.cos(ang)).normalized()
            bl = mane_c - fwd * (back_off * 0.4) + rad_dir * r_in - tan_dir * 0.095
            br = mane_c - fwd * (back_off * 0.4) + rad_dir * r_in + tan_dir * 0.095
            mlen = r_out * (1.08 if mk % 2 == 0 else 0.90)
            tip = mane_c + rad_dir * mlen - fwd * back_off
            mi = 5 if (layer == 1 and mk % 3 == 0 and math.sin(ang) > -0.1) else (3 if mk % 2 == 0 else 2)
            add_plate_shard(f"mane_{layer}_{mk}", bl, br, tip, fwd, thick=th, mats=mats, mi=mi, mid_bulge=0.034)

    # Broad Sculpted Roaring Lion Skull
    u_v = [
        ( 0.00, -0.08,  0.16), ( 0.17, -0.04,  0.08), ( 0.17, -0.02, -0.04), (-0.17, -0.02, -0.04), (-0.17, -0.04,  0.08),
        ( 0.00,  0.12,  0.17), ( 0.15,  0.12,  0.07), ( 0.13,  0.16, -0.04), (-0.13,  0.16, -0.04), (-0.15,  0.12,  0.07),
        ( 0.00,  0.30,  0.05), ( 0.10,  0.28, -0.06), (-0.10,  0.28, -0.06), ( 0.00,  0.31, -0.08), ( 0.00,  0.09, -0.05),
    ]
    u_f = [
        (0, 1, 6, 5), (1, 2, 7, 6), (0, 5, 9, 4), (4, 9, 8, 3),
        (5, 6, 10), (5, 10, 9), (6, 7, 11, 10), (9, 10, 12, 8),
        (10, 11, 13), (10, 13, 12), (11, 12, 13),
        (2, 14, 7), (7, 14, 11), (3, 8, 14), (8, 12, 14), (11, 14, 12), (0, 4, 3, 2, 1),
    ]
    add_local_hull("lion_upper", h_pos, rgt, fwd, up, u_v, u_f, mats, 0)
    add_diamond_gem("lion_nose", h_pos + fwd * 0.305 + up * 0.015, rgt, fwd, up, 0.042, 0.028, 0.030, mats, 2)
    j_v = [(0.11, 0.00, -0.05), (-0.11, 0.00, -0.05), (0.00, 0.02, -0.15), (0.09, 0.17, -0.18), (-0.09, 0.17, -0.18), (0.00, 0.19, -0.25), (0.00, 0.28, -0.20)]
    j_f = [(0, 3, 5, 2), (1, 2, 5, 4), (3, 6, 5), (4, 5, 6), (0, 1, 4, 3), (3, 4, 6), (0, 2, 1)]
    add_local_hull("lion_jaw", h_pos, rgt, fwd, up, j_v, j_f, mats, 1)
    add_diamond_gem("lion_maw", h_pos + fwd * 0.13 - up * 0.11, rgt, fwd, up, 0.076, 0.085, 0.048, mats, 5)
    for sx in (-1, 1):
        add_diamond_gem(f"lion_eye_{sx}", h_pos + rgt * (sx * 0.128) + fwd * 0.14 + up * 0.056, rgt, fwd, up, 0.034, 0.042, 0.026, mats, 6)
        add_plate_shard(f"lion_fang_{sx}", h_pos + rgt * (sx * 0.068) + fwd * 0.25 - up * 0.04, h_pos + rgt * (sx * 0.092) + fwd * 0.20 - up * 0.04, h_pos + rgt * (sx * 0.074) + fwd * 0.25 - up * 0.18, fwd, 0.026, mats, 4, 0.010)
        add_plate_shard(f"lion_ear_{sx}", h_pos + rgt * (sx * 0.09) + up * 0.13, h_pos + rgt * (sx * 0.16) + up * 0.09, h_pos + rgt * (sx * 0.18) - fwd * 0.05 + up * 0.25, fwd, 0.036, mats, 1, 0.014)

    finalize_export_and_render(
        "quimera_leao", 1.24,
        bg_col=(0.022, 0.015, 0.010, 1.0), rim_col=(1.0, 0.65, 0.15),
        cam_views=[
            ("preview_qleao_front34.png", Vector((1.10, -2.55, 1.15)), Vector((0.0, 0.0, 0.52))),
            ("preview_qleao_left34.png",  Vector((-1.95, -2.00, 1.10)), Vector((0.0, 0.0, 0.52))),
        ],
        ped_r=0.58,
    )


# =============================================================================
# 2. SERPENTE QUIMÉRICA (quimera_serpente.glb) — Coiled Hooded Cobra (#10B981)
# =============================================================================
def build_quimera_serpente():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Leviathan-style high-craft coiled viper/cobra with emerald scales & glowing venom!
    m_dorsal   = make_mat("qs_dorsal",   0x0e5e38, roughness=0.44, metallic=0.18)   # 0: emerald-jade dorsal scales
    m_dorsal_d = make_mat("qs_dorsal_d", 0x083620, roughness=0.52, metallic=0.16)   # 1: dark forest shadow scales
    m_belly    = make_mat("qs_belly",    0x5ca672, roughness=0.50, metallic=0.06)   # 2: chartreuse-sage segmented belly
    m_venom_d  = make_mat("qs_venom_d",  0x008c3a, roughness=0.26, metallic=0.14,
                          emission_hex=0x00b048, emission_strength=0.38)            # 3: glowing emerald hood/fins base
    m_venom    = make_mat("qs_venom",    0x00c853, roughness=0.18, metallic=0.10,
                          emission_hex=0x00e676, emission_strength=0.78)            # 4: toxic neon emerald venom (#10B981)
    m_venom_hi = make_mat("qs_venom_hi", 0x4cff80, roughness=0.12, metallic=0.06,
                          emission_hex=0x38ff70, emission_strength=1.18)            # 5: blazing acid-green eyes/fangs/maw
    mats = [m_dorsal, m_dorsal_d, m_belly, m_venom_d, m_venom, m_venom_hi]

    # Coiled Viper Base + Upturned Tail + S-Rearing Cobra Neck (same mastery as Leviathan!)
    ctrl_pts = [
        ( 0.58,  0.04, 0.56),  # upturned sharp curling tail tip on right (+X)
        ( 0.78,  0.10, 0.34),
        ( 0.72,  0.16, 0.15),
        ( 0.44,  0.34, 0.14),  # heavy coiled base loop on pedestal
        (-0.04,  0.36, 0.15),
        (-0.42,  0.20, 0.16),
        (-0.46, -0.14, 0.16),
        (-0.16, -0.38, 0.17),
        ( 0.26, -0.32, 0.17),
        ( 0.38, -0.04, 0.22),
        # Rearing S-curved hooded cobra neck arching high and striking forward (-Y)!
        ( 0.16,  0.12, 0.40),
        ( 0.05,  0.20, 0.66),
        ( 0.02,  0.12, 0.92),
        ( 0.00, -0.08, 1.06),
        ( 0.00, -0.28, 0.96),
        ( 0.00, -0.38, 0.86),
    ]
    ctrl_r = [
        0.022, 0.068, 0.108,
        0.148, 0.176, 0.186, 0.192, 0.196, 0.188, 0.175,
        0.155, 0.148, 0.142, 0.135, 0.122, 0.108,
    ]
    raw_pts = catmull_rom(ctrl_pts, samples_per_seg=2)
    raw_r = []
    for i in range(len(ctrl_r) - 1):
        for s in range(2):
            t = s / 2.0
            raw_r.append(ctrl_r[i] * (1.0 - t) + ctrl_r[i + 1] * t)
    raw_r.append(ctrl_r[-1])
    n_rings = len(raw_pts)

    bm = bmesh.new()
    rng = random.Random(30)
    profile = [(0.00, 1.12), (0.72, 0.74), (1.06, 0.06), (0.74, -0.64), (0.00, -0.82), (-0.74, -0.64), (-1.06, 0.06), (-0.72, 0.74)]
    rings = []
    ring_frames = []
    for i in range(n_rings):
        p, r = raw_pts[i], raw_r[i]
        tang = (raw_pts[min(n_rings - 1, i + 1)] - raw_pts[max(0, i - 1)]).normalized()
        if i < 18:
            out_xy = Vector((p.x, p.y, 0.0))
            if out_xy.length > 0.05:
                out_xy.normalize()
            up_hint = (Vector((0, 0, 1.0)) + out_xy * 0.25).normalized()
        else:
            t_n = min(1.0, (i - 18) / float(max(1, n_rings - 19)))
            up_hint = Vector((0.0, (1.0 - t_n) * 0.96 + 0.14, 0.30 + t_n * 0.88)).normalized()
        side = tang.cross(up_hint)
        side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
        up = side.cross(tang).normalized()
        ring_frames.append((p, tang, side, up, r))
        rv = []
        for s_idx, (su, sv) in enumerate(profile):
            jit = 1.0 + (rng.uniform(-0.035, 0.035) if s_idx not in (0, 4) else 0.0)
            vp = p + side * (su * r * jit) + up * (sv * r * jit)
            if 3 <= i <= 18 and vp.z < 0.01:
                vp.z = 0.01
            rv.append(bm.verts.new(vp))
        rings.append(rv)

    for i in range(n_rings - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(8):
            sn = (s + 1) % 8
            mi = 2 if s in (3, 4, 5) else (1 if (i + s) % 3 == 0 else 0)
            if (i + s) % 2 == 0:
                bm.faces.new((ra[s], ra[sn], rb[sn])).material_index = mi
                bm.faces.new((ra[s], rb[sn], rb[s])).material_index = mi
            else:
                bm.faces.new((ra[s], ra[sn], rb[s])).material_index = mi
                bm.faces.new((ra[sn], rb[sn], rb[s])).material_index = mi
    ct0 = bm.verts.new(raw_pts[0] + Vector((-0.08, -0.02, 0.08)))
    ct1 = bm.verts.new(raw_pts[-1])
    for s in range(8):
        sn = (s + 1) % 8
        bm.faces.new((rings[0][sn], rings[0][s], ct0)).material_index = 4
        bm.faces.new((rings[-1][s], rings[-1][sn], ct1)).material_index = 0
    link_flat("serpent_body", bm, mats)

    # ICONIC BROAD FLARED VENOMOUS COBRA HOOD framing directly behind the striking head!
    hood_p = ring_frames[26][0] + Vector((0.0, 0.04, -0.06))
    for sx in (-1, 1):
        add_plate_shard(
            f"cobra_hood_u_{sx}",
            hood_p + Vector((sx * 0.06, 0.04, -0.22)),
            hood_p + Vector((sx * 0.06, -0.04, 0.22)),
            hood_p + Vector((sx * 0.42, 0.02, 0.10)),
            (0, -1, 0.18), thick=0.046, mats=mats, mi=0, mid_bulge=0.026,
        )
        add_plate_shard(
            f"cobra_hood_l_{sx}",
            hood_p + Vector((sx * 0.06, 0.04, -0.28)),
            hood_p + Vector((sx * 0.36, 0.02, 0.06)),
            hood_p + Vector((sx * 0.28, 0.08, -0.22)),
            (0, -1, 0.18), thick=0.040, mats=mats, mi=1, mid_bulge=0.020,
        )
        add_plate_shard(
            f"cobra_mark_{sx}",
            hood_p + Vector((sx * 0.10, -0.03, -0.14)),
            hood_p + Vector((sx * 0.12, -0.06, 0.14)),
            hood_p + Vector((sx * 0.32, -0.02, 0.04)),
            (0, -1, 0.18), thick=0.020, mats=mats, mi=4, mid_bulge=0.012,
        )

    # Dorsal Toxic Crystal Fin-Blades along spine & tail!
    for idx in range(18, n_rings - 2, 2):
        p, tang, side, up, r = ring_frames[idx]
        add_fin_blade(f"dfin_{idx}", p + up * (r * 0.84), up, -tang, length=0.18, base_w=0.18, thickness=0.045, sweep_amt=0.16, mats=mats, base_mi=3, tip_mi=4)
    for idx in range(1, 6):
        p, tang, side, up, r = ring_frames[idx]
        out_dir = (Vector((p.x, p.y, 0.10)).normalized() * 0.85 + up * 0.42).normalized()
        add_fin_blade(f"tfin_{idx}", p + out_dir * (r * 0.55), out_dir, -tang, length=0.15, base_w=0.12, thickness=0.040, sweep_amt=0.09, mats=mats, base_mi=3, tip_mi=4)

    # Sleek Striking Hooded Viper Head with Open Glowing Venom Jaws & Long Curved Fangs!
    hp = ring_frames[-1][0]
    fwd = Vector((0.0, -0.88, -0.47)).normalized()
    up_h = Vector((0.0, -0.47, 0.88)).normalized()
    rgt_h = fwd.cross(up_h).normalized()

    u_v = [
        ( 0.00, -0.08,  0.15), ( 0.16, -0.04,  0.07), ( 0.16, -0.02, -0.04), (-0.16, -0.02, -0.04), (-0.16, -0.04,  0.07),
        ( 0.00,  0.15,  0.16), ( 0.14,  0.14,  0.07), ( 0.12,  0.18, -0.03), (-0.12,  0.18, -0.03), (-0.14,  0.14,  0.07),
        ( 0.00,  0.38,  0.03), ( 0.07,  0.35, -0.06), (-0.07,  0.35, -0.06), ( 0.00,  0.41, -0.10), ( 0.00,  0.10, -0.05),
    ]
    u_f = [
        (0, 1, 6, 5), (1, 2, 7, 6), (0, 5, 9, 4), (4, 9, 8, 3),
        (5, 6, 10), (5, 10, 9), (6, 7, 11, 10), (9, 10, 12, 8),
        (10, 11, 13), (10, 13, 12), (11, 12, 13),
        (2, 14, 7), (7, 14, 11), (3, 8, 14), (8, 12, 14), (11, 14, 12), (0, 4, 3, 2, 1),
    ]
    add_local_hull("viper_upper", hp, rgt_h, fwd, up_h, u_v, u_f, mats, 0)
    lj_v = [(0.11, 0.00, -0.05), (-0.11, 0.00, -0.05), (0.00, 0.02, -0.15), (0.09, 0.16, -0.18), (-0.09, 0.16, -0.18), (0.00, 0.19, -0.25), (0.00, 0.32, -0.21)]
    lj_f = [(0, 3, 5, 2), (1, 2, 5, 4), (3, 6, 5), (4, 5, 6), (0, 1, 4, 3), (3, 4, 6), (0, 2, 1)]
    add_local_hull("viper_jaw", hp, rgt_h, fwd, up_h, lj_v, lj_f, mats, 1)
    add_diamond_gem("viper_maw", hp + fwd * 0.14 - up_h * 0.11, rgt_h, fwd, up_h, 0.068, 0.095, 0.045, mats, 5)
    add_diamond_gem("viper_brow_gem", hp + fwd * 0.21 + up_h * 0.14, rgt_h, fwd, up_h, 0.036, 0.052, 0.032, mats, 5)
    for sx in (-1, 1):
        add_diamond_gem(f"viper_eye_{sx}", hp + rgt_h * (sx * 0.125) + fwd * 0.17 + up_h * 0.05, rgt_h, fwd, up_h, 0.032, 0.045, 0.026, mats, 5)
        add_fin_blade(f"viper_ufang_{sx}", hp + rgt_h * (sx * 0.066) + fwd * 0.25 - up_h * 0.065, -up_h * 0.94 + fwd * 0.22, -fwd, length=0.14, base_w=0.048, thickness=0.026, sweep_amt=0.02, mats=mats, base_mi=4, tip_mi=5)
        add_curved_horn(
            f"viper_crest_{sx}",
            [hp + rgt_h * (sx * 0.10) + fwd * 0.02 + up_h * 0.12, hp + rgt_h * (sx * 0.16) - fwd * 0.14 + up_h * 0.22, hp + rgt_h * (sx * 0.19) - fwd * 0.30 + up_h * 0.28],
            [0.044, 0.028], [0.024, 0.014], up_h, mats, 0, 4,
        )

    finalize_export_and_render(
        "quimera_serpente", 1.32,
        bg_col=(0.010, 0.022, 0.016, 1.0), rim_col=(0.25, 1.0, 0.45),
        cam_views=[
            ("preview_qserp_v2_front34.png", Vector((1.55, -2.35, 1.25)), Vector((0.0, 0.0, 0.58))),
            ("preview_qserp_v2_left34.png",  Vector((-1.75, -2.25, 1.20)), Vector((0.0, 0.0, 0.58))),
        ],
        ped_r=0.58,
    )


# =============================================================================
# 3. CABRA QUIMÉRICA (quimera_cabra.glb) — Arcane Thorn-Bastion Ram (#8B5CF6)
# =============================================================================
def build_quimera_cabra():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    m_hide   = make_mat("qc_hide",   0x3e3b5c, roughness=0.58, metallic=0.18)   # 0: arcane slate-violet ram hide
    m_dark   = make_mat("qc_dark",   0x1f1c33, roughness=0.62, metallic=0.26)   # 1: obsidian bastion armor plates & hooves
    m_wool   = make_mat("qc_wool",   0x625d82, roughness=0.66, metallic=0.10)   # 2: shaggy lavender-slate shoulder ruff
    m_horn   = make_mat("qc_horn",   0xe8e0d0, roughness=0.38, metallic=0.06)   # 3: sculpted ivory spiral ram horns & goatee
    m_vio_d  = make_mat("qc_vio_d",  0x4c14c8, roughness=0.26, metallic=0.16,
                        emission_hex=0x5b1ee0, emission_strength=0.40)          # 4: deep glowing arcane violet thorns
    m_vio    = make_mat("qc_vio",    0x7228f2, roughness=0.18, metallic=0.12,
                        emission_hex=0x8230ff, emission_strength=0.72)          # 5: rich saturated arcane violet (#8B5CF6)
    m_vio_hi = make_mat("qc_vio_hi", 0xa855ff, roughness=0.12, metallic=0.08,
                        emission_hex=0xb464ff, emission_strength=1.10)          # 6: blazing violet eyes, runes & crystal tips!
    mats = [m_hide, m_dark, m_wool, m_horn, m_vio_d, m_vio, m_vio_hi]

    # Heavy Armored Bastion Ram Body ("O bastião caprino erguendo escudos de espinhos!")
    body_pts = [
        (0.0, -0.36, 0.54),
        (0.0, -0.10, 0.56),
        (0.0,  0.14, 0.53),
        (0.0,  0.38, 0.50),
        (0.0,  0.50, 0.46),
    ]
    add_smooth_tube_pt("ram_body", body_pts, [(0.25, 0.25), (0.28, 0.27), (0.25, 0.24), (0.23, 0.22), (0.14, 0.14)], mats, n=8, mat_per_seg=[2, 0, 1, 0])

    # Stubby upturned goat tail
    add_curved_horn("ram_tail", [(0, 0.46, 0.48), (0, 0.60, 0.56), (0, 0.66, 0.68)], [0.055, 0.036], [0.042, 0.024], (1, 0, 0), mats, 2, 1)

    # Heavy Faceted Obsidian Bastion Armor Plates & Glowing Violet Thorn-Shield Spines along Back & Flanks!
    for sx in (-1, 1):
        # Armored flank bastion shield plates
        add_plate_shard(
            f"flank_shield_{sx}",
            (sx * 0.20, -0.26, 0.66), (sx * 0.20, 0.24, 0.62),
            (sx * 0.39, -0.02, 0.42), (sx * 0.90, 0.0, 0.42), thick=0.056, mats=mats, mi=1, mid_bulge=0.036,
        )
        # Glowing violet thorn-shield spikes erupting from the flank shields!
        for ti, ty in enumerate((-0.14, 0.04, 0.20)):
            add_fin_blade(
                f"flank_thorn_{sx}_{ti}",
                (sx * 0.26, ty, 0.58), (sx * 0.72, 0.15, 0.68), (0, 1, 0),
                length=0.22 - ti * 0.02, base_w=0.12, thickness=0.055, sweep_amt=0.08, mats=mats, base_mi=4, tip_mi=6,
            )
    # Central Dorsal Arcane Crystal Spine Ridge!
    for di, (dy, dz, dl) in enumerate([(-0.20, 0.76, 0.26), (0.02, 0.78, 0.30), (0.22, 0.73, 0.24)]):
        add_fin_blade(f"back_thorn_{di}", (0, dy, dz), (0, 0.25, 0.97), (0, 1, 0), length=dl, base_w=0.16, thickness=0.068, sweep_amt=0.10, mats=mats, base_mi=4, tip_mi=6)

    # 4 Sturdy Armored Hoofed Stomping Legs planted firmly at Z = 0.0!
    leg_defs = [
        ("fl_R", -1, [(-0.20, -0.28, 0.50), (-0.24, -0.30, 0.30), (-0.23, -0.28, 0.14), (-0.24, -0.32, 0.04)]),
        ("fl_L",  1, [( 0.20, -0.28, 0.50), ( 0.24, -0.30, 0.30), ( 0.23, -0.28, 0.14), ( 0.24, -0.32, 0.04)]),
        ("bl_R", -1, [(-0.19,  0.32, 0.48), (-0.23,  0.42, 0.29), (-0.21,  0.44, 0.14), (-0.22,  0.38, 0.04)]),
        ("bl_L",  1, [( 0.19,  0.32, 0.48), ( 0.23,  0.42, 0.29), ( 0.21,  0.44, 0.14), ( 0.22,  0.38, 0.04)]),
    ]
    for lname, sx, lpts in leg_defs:
        add_smooth_tube_pt(lname, lpts, [(0.105, 0.115), (0.082, 0.088), (0.072, 0.076), (0.080, 0.088)], mats, n=6, mat_per_seg=[0, 1, 1], init_up=(0, -1, 0))
        hf = Vector(lpts[-1])
        # Flat-Bottomed Solid Armored Cloven Bastion Hoof planted squarely at Z = 0.0 + Glowing Fetlock Band!
        hoof_rings = [
            [hf + Vector((-0.075, -0.095, -0.04)), hf + Vector(( 0.075, -0.095, -0.04)),
             hf + Vector(( 0.072,  0.070, -0.04)), hf + Vector((-0.072,  0.070, -0.04))],
            [hf + Vector((-0.068, -0.078,  0.04)), hf + Vector(( 0.068, -0.078,  0.04)),
             hf + Vector(( 0.065,  0.065,  0.04)), hf + Vector((-0.065,  0.065,  0.04))],
            [hf + Vector((-0.074, -0.082,  0.075)), hf + Vector(( 0.074, -0.082,  0.075)),
             hf + Vector(( 0.070,  0.068,  0.075)), hf + Vector((-0.070,  0.068,  0.075))],
            [hf + Vector((-0.065, -0.072,  0.105)), hf + Vector(( 0.065, -0.072,  0.105)),
             hf + Vector(( 0.062,  0.062,  0.105)), hf + Vector((-0.062,  0.062,  0.105))],
        ]
        add_loft(f"{lname}_hoof", hoof_rings, mats, mat_per_ring=[1, 5, 1])

    # Thick Armored Ram Neck & Shaggy Collar Ruff
    g_pos = Vector((0.0, -0.60, 0.86))
    g_fwd = Vector((0.0, -0.92, -0.39)).normalized()
    g_up  = Vector((0.0, -0.39, 0.92)).normalized()
    g_rgt = g_fwd.cross(g_up).normalized()
    g_up  = g_rgt.cross(g_fwd).normalized()

    add_smooth_tube_pt("ram_neck", [(0.0, -0.32, 0.56), (0.0, -0.46, 0.72), g_pos + g_fwd * 0.04 - g_up * 0.02], [(0.19, 0.18), (0.16, 0.15), (0.12, 0.12)], mats, n=8, mat_per_seg=[2, 0])

    # Fierce Angular Arcane Ram Skull + Ivory Goatee + Glowing Violet Brow Rune!
    g_v = [
        ( 0.00, -0.07,  0.15), ( 0.14, -0.03,  0.07), ( 0.13,  0.00, -0.06), (-0.13,  0.00, -0.06), (-0.14, -0.03,  0.07),
        ( 0.00,  0.15,  0.14), ( 0.12,  0.14,  0.04), ( 0.10,  0.18, -0.07), (-0.10,  0.18, -0.07), (-0.12,  0.14,  0.04),
        ( 0.00,  0.37, -0.02), ( 0.075, 0.35, -0.10), (-0.075, 0.35, -0.10), ( 0.00,  0.39, -0.12), ( 0.00,  0.12, -0.11),
    ]
    g_f = [
        (0, 1, 6, 5), (1, 2, 7, 6), (0, 5, 9, 4), (4, 9, 8, 3),
        (5, 6, 10), (5, 10, 9), (6, 7, 11, 10), (9, 10, 12, 8),
        (10, 11, 13), (10, 13, 12), (11, 12, 13),
        (2, 14, 7), (7, 14, 11), (3, 8, 14), (8, 12, 14), (11, 14, 12), (0, 4, 3, 2, 1),
    ]
    add_local_hull("ram_skull", g_pos, g_rgt, g_fwd, g_up, g_v, g_f, mats, 1)
    add_plate_shard("ram_beard", g_pos + g_rgt * (-0.065) + g_fwd * 0.28 - g_up * 0.08, g_pos + g_rgt * 0.065 + g_fwd * 0.28 - g_up * 0.08, g_pos + g_fwd * 0.31 - g_up * 0.30, g_fwd, 0.044, mats, 3, 0.018)
    add_diamond_gem("ram_brow_gem", g_pos + g_fwd * 0.18 + g_up * 0.125, g_rgt, g_fwd, g_up, 0.038, 0.032, 0.062, mats, 6)

    for sx in (-1, 1):
        add_diamond_gem(f"ram_eye_{sx}", g_pos + g_rgt * (sx * 0.112) + g_fwd * 0.13 + g_up * 0.032, g_rgt, g_fwd, g_up, 0.030, 0.040, 0.026, mats, 6)
        # COLOSSAL SOLID 3D TWIST-FREE SPIRAL MOUNTAIN RAM HORNS (parallel-transport hexagonal spiral!)
        h_ctrl = [
            g_pos + g_rgt * (sx * 0.085) + g_fwd * 0.02 + g_up * 0.11,
            g_pos + g_rgt * (sx * 0.195) - g_fwd * 0.04 + g_up * 0.25,
            g_pos + g_rgt * (sx * 0.315) - g_fwd * 0.16 + g_up * 0.26,
            g_pos + g_rgt * (sx * 0.385) - g_fwd * 0.24 + g_up * 0.12,
            g_pos + g_rgt * (sx * 0.370) - g_fwd * 0.16 - g_up * 0.05,
            g_pos + g_rgt * (sx * 0.345) + g_fwd * 0.04 - g_up * 0.09,
            g_pos + g_rgt * (sx * 0.415) + g_fwd * 0.22 - g_up * 0.02,
        ]
        h_pts = catmull_rom(h_ctrl, samples_per_seg=2)
        h_rads = []
        for hi in range(len(h_pts)):
            t = hi / float(max(1, len(h_pts) - 1))
            r_h = 0.070 * (1.0 - 0.84 * (t ** 1.15)) + 0.008
            h_rads.append((r_h, r_h * 0.88))
        h_mats = [3 if hi < len(h_pts) - 5 else (5 if hi < len(h_pts) - 2 else 6) for hi in range(len(h_pts) - 1)]
        add_smooth_tube_pt(f"ram_horn_{sx}", h_pts, h_rads, mats, n=6, mat_per_seg=h_mats, init_up=g_fwd)

    finalize_export_and_render(
        "quimera_cabra", 1.24,
        bg_col=(0.016, 0.012, 0.026, 1.0), rim_col=(0.68, 0.38, 1.0),
        cam_views=[
            ("preview_qcabra_v2_front34.png", Vector((1.20, -2.55, 1.18)), Vector((0.0, 0.0, 0.54))),
            ("preview_qcabra_v2_left34.png",  Vector((-2.00, -2.05, 1.12)), Vector((0.0, 0.0, 0.54))),
        ],
        ped_r=0.58,
    )


if __name__ == "__main__":
    build_quimera_leao()
    build_quimera_serpente()
    build_quimera_cabra()
