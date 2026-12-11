"""
Custom High-Craft Chibi Miniature Sculpt: Curandeiro (cleric.glb) — Built 100% from scratch in Blender 5.3.
Matches the charming chunky chibi tabletop miniature proportions of Druída & Guerreiro:
- Gentle, serene chibi healer face: warm dark eyes with bright catchlights, soft rosy cheeks,
  curved kind eyebrows, warm golden-blonde bob hair with side bangs
- Ceremonial ivory-and-gold healer veil draped softly over the back of the head & a floating golden Vital Halo
- Pure ivory ceremonial robes with gold-trimmed hem, emerald-mint liturgical front stole with golden cross,
  gold sash belt, mint shoulder capelet & cute white-and-gold shoes
- Right hand firmly gripping an ornate Golden Winged Healing Staff planted on the ground (Z=0),
  topped with sculpted golden angel-wings cradling a glowing emerald-mint Vital Crystal
- Left hand cradling a Gilded Ivory Tome of Vitality embossed with a glowing emerald cross

Orientation convention:
  -Y = FRONT (faces +Z camera in Three.js after export_yup=True)
  +Y = BACK
  +Z = UP    (grounded cleanly at Z = 0.0)
  +X = Character's LEFT  (viewer's right from front)
  -X = Character's RIGHT (viewer's left from front)
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "cleric.glb"))
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\c47fdee1-9578-461d-a4e0-50e7d15fdf4d\scratch"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.50, metallic=0.05, emission_hex=None, emission_strength=0.0):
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


def link_bm(name, bm, mat, smooth=True):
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


def add_sphere(name, r=0.1, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), segs=18, rings=12, mat=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=smooth)


def add_box(name, size, loc, rot=(0, 0, 0), bevel=0.012, segments=2, mat=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segments, affect="EDGES", clamp_overlap=True)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=smooth)


def add_loft(name, rings_pts, mat, cap_start=True, cap_end=True, smooth=True):
    bm = bmesh.new()
    rings = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings_pts]
    n_s = len(rings[0])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    if cap_start:
        c0 = sum((v.co for v in rings[0]), Vector()) / n_s
        v0 = bm.verts.new(c0)
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((rings[0][sn], rings[0][s], v0))
    if cap_end:
        c1 = sum((v.co for v in rings[-1]), Vector()) / n_s
        v1 = bm.verts.new(c1)
        for s in range(n_s):
            sn = (s + 1) % n_s
            bm.faces.new((rings[-1][s], rings[-1][sn], v1))
    return link_bm(name, bm, mat, smooth=smooth)


def ring_ellipse(center, rx, ry, n=16, rot=(0, 0, 0)):
    c = Vector(center)
    R = Euler(rot, "XYZ").to_matrix()
    return [c + R @ Vector((math.cos(2 * math.pi * k / n) * rx, math.sin(2 * math.pi * k / n) * ry, 0.0)) for k in range(n)]


def add_tube(name, pts, rads, mat, n=10, cap_start=True, cap_end=True, smooth=True):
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
        rings.append([p + side * (math.cos(2 * math.pi * k / n) * r) + fwd * (math.sin(2 * math.pi * k / n) * r) for k in range(n)])
    return add_loft(name, rings, mat, cap_start=cap_start, cap_end=cap_end, smooth=smooth)


def add_crystal(name, loc, scale=(0.05, 0.05, 0.09), rot=(0, 0, 0), mat=None):
    bm = bmesh.new()
    v_top = bm.verts.new(Vector((0, 0, scale[2])))
    v_bot = bm.verts.new(Vector((0, 0, -scale[2] * 0.8)))
    eq = [bm.verts.new(Vector((math.cos(2 * math.pi * k / 6) * scale[0], math.sin(2 * math.pi * k / 6) * scale[1], 0.0))) for k in range(6)]
    for k in range(6):
        kn = (k + 1) % 6
        bm.faces.new((v_top, eq[k], eq[kn]))
        bm.faces.new((v_bot, eq[kn], eq[k]))
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_bm(name, bm, mat, smooth=False)


def add_ring(name, center, radius, thickness, segs=20, rot=(math.pi * 0.5, 0, 0), mat=None):
    c = Vector(center)
    R = Euler(rot, "XYZ").to_matrix()
    bm = bmesh.new()
    for i in range(segs):
        a0, a1 = 2 * math.pi * i / segs, 2 * math.pi * (i + 1) / segs
        p0 = c + R @ Vector((math.cos(a0) * radius, math.sin(a0) * radius, 0))
        p1 = c + R @ Vector((math.cos(a1) * radius, math.sin(a1) * radius, 0))
        r0 = R @ Vector((math.cos(a0), math.sin(a0), 0))
        r1 = R @ Vector((math.cos(a1), math.sin(a1), 0))
        nz = R @ Vector((0, 0, 1))
        t = thickness
        v0 = [bm.verts.new(p0 + r0 * t), bm.verts.new(p0 + nz * t), bm.verts.new(p0 - r0 * t), bm.verts.new(p0 - nz * t)]
        v1 = [bm.verts.new(p1 + r1 * t), bm.verts.new(p1 + nz * t), bm.verts.new(p1 - r1 * t), bm.verts.new(p1 - nz * t)]
        for s in range(4):
            sn = (s + 1) % 4
            bm.faces.new((v0[s], v0[sn], v1[sn], v1[s]))
    return link_bm(name, bm, mat, smooth=True)


def build_cleric():
    clear_scene()

    m_skin   = make_mat("skin",       0xF6D0B4, roughness=0.58, metallic=0.0)
    m_blush  = make_mat("blush",      0xF49797, roughness=0.65, metallic=0.0)
    m_eye    = make_mat("eye_dark",   0x1C1917, roughness=0.14, metallic=0.04)
    m_catch  = make_mat("eye_catch",  0xFFFFFF, roughness=0.10, emission_hex=0xFFFFFF, emission_strength=1.4)
    m_hair   = make_mat("hair_gold",  0xD9A441, roughness=0.55, metallic=0.06)
    m_ivory  = make_mat("ivory_robe", 0xF8FAFC, roughness=0.52, metallic=0.04)
    m_mint   = make_mat("mint_stole", 0x10B981, roughness=0.48, metallic=0.08)
    m_gold   = make_mat("gold_trim",  0xF59E0B, roughness=0.25, metallic=0.88)
    m_vital  = make_mat("vital_glow", 0x6EE7B7, roughness=0.10, metallic=0.05, emission_hex=0x34D399, emission_strength=3.0)
    m_shoe   = make_mat("shoe_tan",   0xB47B48, roughness=0.62, metallic=0.04)

    # =========================================================================
    # 1. CUTE SHOES & CEREMONIAL IVORY ROBES (Z = 0.00 .. 0.52)
    # =========================================================================
    for sx in (-1, 1):
        add_sphere(f"shoe_{sx}", r=0.058, loc=(sx * 0.100, -0.055, 0.042), scale=(0.95, 1.25, 0.72), mat=m_shoe)

    # Flared Ivory Ceremonial Robe
    add_loft("robe_body", [
        ring_ellipse((0, 0.0, 0.045), 0.255, 0.230, n=18),
        ring_ellipse((0, 0.0, 0.200), 0.220, 0.198, n=18),
        ring_ellipse((0, 0.0, 0.360), 0.195, 0.178, n=18),
        ring_ellipse((0, 0.0, 0.505), 0.160, 0.148, n=18),
    ], mat=m_ivory)
    # Gold hem trim ring around bottom of robe
    add_ring("robe_hem_gold", (0, 0.0, 0.055), 0.254, 0.016, segs=18, rot=(0, 0, 0), mat=m_gold)
    # Emerald-Mint Front Liturgical Stole cleanly flaring along outer robe contour below belt
    add_box("stole_front", (0.122, 0.024, 0.230), (0, -0.218, 0.195), rot=(-0.17, 0, 0), bevel=0.007, mat=m_mint)
    add_box("stole_cross_v", (0.024, 0.014, 0.088), (0, -0.236, 0.185), rot=(-0.17, 0, 0), bevel=0.003, mat=m_gold)
    add_box("stole_cross_h", (0.064, 0.014, 0.022), (0, -0.233, 0.200), rot=(-0.17, 0, 0), bevel=0.003, mat=m_gold)
    # Golden sash belt & glowing emerald clasp (cleanly clear of robe_body)
    add_loft("sash", [
        ring_ellipse((0, 0.0, 0.295), 0.218, 0.202, n=18),
        ring_ellipse((0, 0.0, 0.342), 0.218, 0.202, n=18),
    ], mat=m_gold)
    add_crystal("sash_gem", (0, -0.214, 0.318), scale=(0.030, 0.016, 0.040), mat=m_vital)

    # Soft Emerald-Mint Shoulder Capelet with clean outer clearance above robe_body
    add_loft("capelet", [
        ring_ellipse((0, 0.0, 0.375), 0.218, 0.200, n=18),
        ring_ellipse((0, 0.0, 0.450), 0.198, 0.182, n=18),
        ring_ellipse((0, 0.0, 0.515), 0.172, 0.160, n=18),
    ], mat=m_mint)
    add_crystal("clasp_gem", (0, -0.194, 0.450), scale=(0.028, 0.016, 0.038), mat=m_gold)

    # =========================================================================
    # 2. CHIBI ARMS, GOLDEN WINGED HEALING STAFF & TOME OF VITALITY
    # =========================================================================
    # Right Arm (-X): Emerging cleanly from beneath capelet and gripping Healing Staff
    r_hand = Vector((-0.275, -0.145, 0.375))
    add_tube("arm_R", [(-0.198, 0.0, 0.425), (-0.250, -0.068, 0.400), (-0.268, -0.125, 0.380)], [0.056, 0.058, 0.064], mat=m_ivory, n=12)
    add_sphere("hand_R", r=0.052, loc=r_hand, mat=m_skin)

    # Golden Winged Healing Staff planted on the ground (Z=0) passing right through r_hand!
    add_tube("staff_shaft", [(-0.285, -0.148, 0.005), (-0.275, -0.145, 0.375), (-0.285, -0.148, 0.94)], [0.022, 0.022, 0.024], mat=m_gold, n=10)
    top = Vector((-0.285, -0.148, 0.94))
    add_ring("staff_ring", top + Vector((0, 0, 0.10)), 0.095, 0.016, segs=14, mat=m_gold)
    add_crystal("staff_gem", top + Vector((0, 0, 0.10)), scale=(0.048, 0.048, 0.082), mat=m_vital)
    # Sculpted Golden Angel Wings on the staff head!
    for sx in (-1, 1):
        add_tube(f"st_wing_{sx}", [
            top + Vector((sx * 0.05, 0, 0.04)),
            top + Vector((sx * 0.16, 0.01, 0.11)),
            top + Vector((sx * 0.22, 0.02, 0.20)),
        ], [0.032, 0.028, 0.008], mat=m_gold, n=8)
        add_tube(f"st_wing2_{sx}", [
            top + Vector((sx * 0.05, 0, 0.02)),
            top + Vector((sx * 0.14, 0.01, 0.06)),
            top + Vector((sx * 0.18, 0.02, 0.12)),
        ], [0.022, 0.018, 0.006], mat=m_ivory, n=7)

    # Left Arm (+X): Cradling Gilded Ivory Tome of Vitality!
    l_hand = Vector((0.265, -0.165, 0.395))
    add_tube("arm_L", [(0.198, 0.0, 0.425), (0.245, -0.078, 0.410), (0.258, -0.145, 0.398)], [0.056, 0.058, 0.064], mat=m_ivory, n=12)
    add_sphere("hand_L", r=0.052, loc=l_hand, mat=m_skin)
    # Gilded Book of Vitality resting securely in left hand
    book_c = l_hand + Vector((0.02, -0.04, 0.05))
    add_box("tome_cover", (0.14, 0.055, 0.18), book_c, rot=(0.25, -0.25, 0.20), bevel=0.010, mat=m_ivory)
    add_box("tome_spine", (0.148, 0.030, 0.188), book_c + Vector((0, 0.018, 0)), rot=(0.25, -0.25, 0.20), bevel=0.006, mat=m_gold)
    add_box("tome_cross_v", (0.020, 0.016, 0.085), book_c + Vector((-0.005, -0.030, 0.005)), rot=(0.25, -0.25, 0.20), bevel=0.003, mat=m_vital)
    add_box("tome_cross_h", (0.060, 0.016, 0.020), book_c + Vector((-0.005, -0.030, 0.015)), rot=(0.25, -0.25, 0.20), bevel=0.003, mat=m_vital)

    # =========================================================================
    # 3. GENTLE SERENE CHIBI HEALER HEAD, GOLDEN BOB HAIR, VEIL & VITAL HALO
    # =========================================================================
    head_c = Vector((0, 0.0, 0.695))
    add_sphere("head", r=0.220, loc=head_c, scale=(1.02, 0.98, 0.92), segs=22, rings=16, mat=m_skin)
    for sx in (-1, 1):
        add_sphere(f"ear_{sx}", r=0.045, loc=(sx * 0.218, 0.01, 0.685), scale=(0.65, 0.90, 1.0), mat=m_skin)
    add_sphere("nose", r=0.026, loc=(0, -0.215, 0.668), scale=(1.05, 0.85, 0.80), mat=m_skin)
    # Warm kind chibi eyes + rosy cheeks + gentle curved brows
    for sx in (-1, 1):
        add_sphere(f"eye_{sx}", r=0.032, loc=(sx * 0.078, -0.198, 0.702), scale=(0.90, 0.55, 1.12), mat=m_eye)
        add_sphere(f"catch_{sx}", r=0.011, loc=(sx * 0.070, -0.214, 0.714), mat=m_catch)
        add_sphere(f"blush_{sx}", r=0.030, loc=(sx * 0.115, -0.188, 0.662), scale=(1.15, 0.35, 0.65), mat=m_blush)
        add_box(f"brow_{sx}", (0.062, 0.022, 0.016), (sx * 0.078, -0.202, 0.752), rot=(0.0, sx * 0.12, 0.0), bevel=0.005, mat=m_hair)

    # Warm Golden-Blonde Bob Hair framing the face cleanly underneath the veil circlet
    add_sphere("hair_cap", r=0.224, loc=(0, 0.016, 0.728), scale=(1.03, 0.98, 0.86), segs=20, rings=14, mat=m_hair)
    for sx in (-1, 1):
        add_tube(f"bob_lock_{sx}", [(sx * 0.205, -0.040, 0.735), (sx * 0.218, -0.055, 0.630), (sx * 0.198, -0.060, 0.555)], [0.052, 0.048, 0.032], mat=m_hair, n=10)
    # Soft parted bangs nestled cleanly BELOW the golden circlet (never piercing veil_band or veil_gem)
    for bx, bz in ((-0.10, 0.768), (-0.035, 0.778), (0.045, 0.778), (0.105, 0.768)):
        add_sphere(f"bang_{bx}", r=0.042, loc=(bx, -0.184, bz), scale=(1.08, 0.68, 0.74), mat=m_hair)

    # Ceremonial Ivory-and-Gold Healer Veil wrapping cleanly OUTSIDE hair_cap & draped behind head (+Y)
    add_ring("veil_band", (0, 0.016, 0.848), 0.226, 0.017, segs=18, rot=(0.04, 0, 0), mat=m_gold)
    add_crystal("veil_gem", (0, -0.226, 0.850), scale=(0.028, 0.016, 0.042), mat=m_vital)
    add_loft("veil_drape", [
        ring_ellipse((0, 0.15, 0.85), 0.20, 0.09, n=14),
        ring_ellipse((0, 0.22, 0.64), 0.24, 0.08, n=14),
        ring_ellipse((0, 0.27, 0.42), 0.27, 0.07, n=14),
    ], mat=m_ivory)

    # Radiant Floating Golden Vital Halo cleanly behind head (+Y)
    add_ring("vital_halo", (0, 0.21, 0.86), 0.275, 0.016, segs=22, rot=(math.pi * 0.5, 0, 0), mat=m_gold)

    # =========================================================================
    # 4. NORMALIZE TO 1.05 HEIGHT, GROUND AT Z=0 & EXPORT COMPACT .GLB
    # =========================================================================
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
    sc = 1.05 / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    for o in meshes:
        o.location = Vector(((o.location.x - cx) * sc, (o.location.y - cy) * sc, (o.location.z - mn.z) * sc))
        o.scale = o.scale * sc
    bpy.context.view_layer.update()

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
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
    tri_count = sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons)
    print(f"[CLERIC CHIBI GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    if os.environ.get("SKIP_PREVIEW"):
        return

    # =========================================================================
    # 5. RENDER MULTI-ANGLE EEVEE PREVIEWS
    # =========================================================================
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 720
    scene.render.resolution_y = 640
    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.018, 0.022, 0.042, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.40, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0x1E3A8A, roughness=0.40, metallic=0.15))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.2, 2.6), 190, (1.0, 0.97, 0.92), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.2, 2.0, 2.4), 140, (0.50, 1.0, 0.78), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.0, -2.0, 1.2), 70, (0.90, 0.95, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 48
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    for fname, cam_loc in [
        ("preview_cleric_front34.png", Vector((0.65, -2.45, 0.92))),
        ("preview_cleric_left34.png",  Vector((-1.45, -2.05, 0.88))),
        ("preview_cleric_back.png",    Vector((0.65,  2.45, 0.95))),
    ]:
        cam.location = cam_loc
        cam.rotation_euler = (Vector((0, 0, 0.50)) - cam_loc).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(PREVIEW_DIR, fname)
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build_cleric()
