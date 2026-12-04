"""
Custom High-Craft Faceted Low-Poly Sculpt: Golem de Basalto (basalt_golem.glb)
Crafted in the exact faceted low-poly boss aesthetic (Vulcanus, Astaroth, Arquimago, Kage):
- Hulking hexagonal volcanic basalt-column colossus with glowing tectonic magma fissures
- Broad pillar-stance columnar basalt legs with jagged knee-guards & splayed 3-toed boulder feet
- Monolithic V-tapered chest built from interlocking slate-basalt slabs with a deep recessed
  blazing Tectonic Core Cavern & magma seam veins
- Enormous stacked hexagonal basalt-pillar shoulder formations erupting behind the shoulders (+Y)
- Low-tucked angular monolithic stone head with heavy brow-ridge, blazing amber golem eyes & rune crest
- Left Arm (+X): Fused jagged hexagonal Basalt Bulwark Shield ("Armadura Pétrea / Escudo Rochoso")
- Right Arm (-X): Titanic articulated Basalt Crusher Fist ("Golpe Esmagador / Terremoto") with molten knuckle cracks
- Single joined multi-material flat-shaded GLB (~90-140 KB, ~1.8k-2.4k tris).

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
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "basalt_golem.glb"))
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\c47fdee1-9578-461d-a4e0-50e7d15fdf4d\scratch"


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.62, metallic=0.12, emission_hex=None, emission_strength=0.0):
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


def add_loft(name, rings_pts, mats, mat_per_ring=None, cap_start=True, cap_end=True):
    bm = bmesh.new()
    rings = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings_pts]
    n_s = len(rings[0])
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        mi = mat_per_ring[i] if mat_per_ring else 0
        for s in range(n_s):
            sn = (s + 1) % n_s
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


def hex_ring(center, rx, ry, n=6, rot=(0, 0, 0), front_peak=1.0, jagged=0.0):
    c = Vector(center)
    R = Euler(rot, "XYZ").to_matrix()
    pts = []
    for k in range(n):
        a = 2.0 * math.pi * k / n
        j = 1.0 + (jagged if k % 2 == 0 else -jagged * 0.6)
        x = math.cos(a) * rx * j
        y = math.sin(a) * ry * j
        if y < -ry * 0.6:
            y *= front_peak
        pts.append(c + R @ Vector((x, y, 0.0)))
    return pts


def add_hex_pillar(name, base_loc, direction, length, r_base, r_top, mats, mi_body=1, mi_cap=2, n=6, bevel_top=True):
    """Sculpts a crisp volcanic hexagonal basalt column with angled fractured top cap."""
    d = Vector(direction).normalized()
    ref = Vector((0, -1, 0)) if abs(d.y) < 0.85 else Vector((1, 0, 0))
    side = d.cross(ref).normalized()
    fwd = side.cross(d).normalized()
    b = Vector(base_loc)

    def make_r(pos, r, tilt=0.0):
        return [pos + side * (math.cos(2 * math.pi * k / n) * r) + fwd * (math.sin(2 * math.pi * k / n) * r) + d * (math.sin(2 * math.pi * k / n) * tilt) for k in range(n)]

    rings = [
        make_r(b, r_base),
        make_r(b + d * (length * 0.55), (r_base + r_top) * 0.52),
        make_r(b + d * (length * 0.90), r_top, tilt=r_top * 0.25),
    ]
    mat_list = [mi_body, mi_body]
    if bevel_top:
        rings.append(make_r(b + d * length, r_top * 0.68, tilt=r_top * 0.30))
        mat_list.append(mi_cap)
    return add_loft(name, rings, mats, mat_per_ring=mat_list)


def add_box_flat(name, size, loc, rot=(0, 0, 0), mats=None, mi=0, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    for f in bm.faces:
        f.material_index = mi
    return link_flat(name, bm, mats, mi)


def add_diamond_gem(name, center, right_v, fwd_v, up_v, w, d, h, mats, mi=3):
    c = Vector(center)
    rv = Vector(right_v).normalized()
    fv = Vector(fwd_v).normalized()
    uv = Vector(up_v).normalized()
    bm = bmesh.new()
    v_top = bm.verts.new(c + uv * h)
    v_bot = bm.verts.new(c - uv * h)
    eq = [bm.verts.new(c + rv * w), bm.verts.new(c + fv * d), bm.verts.new(c - rv * w), bm.verts.new(c - fv * d)]
    for i in range(4):
        inext = (i + 1) % 4
        bm.faces.new((v_top, eq[i], eq[inext])).material_index = mi
        bm.faces.new((v_bot, eq[inext], eq[i])).material_index = mi
    return link_flat(name, bm, mats, mi)


def build_basalt_golem():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Rich Volcanic Slate-Basalt & Tectonic Magma Multi-Material Palette
    mats = [
        make_mat("basalt_deep",  0x2B3440, roughness=0.72, metallic=0.14),  # 0 Deep carved volcanic basalt
        make_mat("basalt_slate", 0x54687A, roughness=0.62, metallic=0.18),  # 1 Iconic #78909C slate-blue basalt columns
        make_mat("stone_edge",   0x8297A8, roughness=0.52, metallic=0.22),  # 2 Crisp weathered stone highlights
        make_mat("magma_core",   0xFF7A1A, roughness=0.16, metallic=0.05, emission_hex=0xFF5500, emission_strength=3.4),  # 3 Tectonic magma seams
        make_mat("core_spark",   0xFFE066, roughness=0.10, metallic=0.05, emission_hex=0xFFAA00, emission_strength=4.2),  # 4 Incandescent eye/core heart
        make_mat("obsidian_jnt", 0x131820, roughness=0.45, metallic=0.42),  # 5 Dark obsidian joints & recesses
    ]

    # =========================================================================
    # 1. MASSIVE PILLAR-STANCE COLUMNAR BASALT LEGS & 3-TOED BOULDER FEET (Z=0..0.60)
    # =========================================================================
    for sx, ly in ((-1, -0.05), (1, 0.04)):
        fx = sx * 0.25
        # Splayed 3-toed heavy boulder foot planted firmly at Z=0
        add_loft(f"foot_{sx}", [
            hex_ring((fx, ly - 0.02, 0.00), 0.165, 0.195, n=6, front_peak=1.18),
            hex_ring((fx, ly - 0.01, 0.10), 0.145, 0.165, n=6, front_peak=1.12),
            hex_ring((fx, ly, 0.16), 0.115, 0.125, n=6),
        ], mats, mat_per_ring=[0, 1])
        # 3 carved stone toes gripping the ground
        for ti, tx_off in enumerate((-0.075, 0.0, 0.075)):
            add_box_flat(f"toe_{sx}_{ti}", (0.062, 0.11, 0.072), (fx + tx_off, ly - 0.165, 0.038), rot=(0.12, 0, tx_off * -1.4), mats=mats, mi=2 if ti == 1 else 0, bevel=0.012)
        # Glowing magma ankle fissure ring
        add_loft(f"ankle_mag_{sx}", [
            hex_ring((fx, ly, 0.155), 0.102, 0.108, n=6),
            hex_ring((fx, ly, 0.195), 0.102, 0.108, n=6),
        ], mats, mat_per_ring=[3])
        # Heavy hexagonal basalt shin & thigh
        add_loft(f"leg_{sx}", [
            hex_ring((fx, ly, 0.19), 0.125, 0.130, n=6),
            hex_ring((fx, ly - 0.02, 0.36), 0.150, 0.155, n=6, front_peak=1.15),
            hex_ring((fx * 0.88, ly * 0.4, 0.56), 0.142, 0.140, n=6),
        ], mats, mat_per_ring=[1, 0])
        # Jagged angular basalt knee-shield
        add_diamond_gem(f"knee_{sx}", (fx, ly - 0.155, 0.37), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.095, 0.055, 0.115, mats, 2)

    # =========================================================================
    # 2. HULKING MONOLITHIC TORSO & RECESSED TECTONIC MAGMA CORE (Z=0.52..1.20)
    # =========================================================================
    # Heavy stone pelvis & waist joint
    add_loft("pelvis", [
        hex_ring((0, 0.0, 0.50), 0.24, 0.18, n=6),
        hex_ring((0, 0.0, 0.62), 0.22, 0.17, n=6),
        hex_ring((0, 0.0, 0.68), 0.20, 0.16, n=6),
    ], mats, mat_per_ring=[5, 0])
    # Glowing waist tectonic fissure
    add_loft("waist_magma", [
        hex_ring((0, 0.0, 0.65), 0.205, 0.165, n=6),
        hex_ring((0, 0.0, 0.70), 0.215, 0.175, n=6),
    ], mats, mat_per_ring=[3])

    # Massive V-tapered monolithic chest
    add_loft("chest_core_body", [
        hex_ring((0, 0.0, 0.69), 0.26, 0.20, n=8),
        hex_ring((0, -0.02, 0.88), 0.40, 0.28, n=8, front_peak=1.12),
        hex_ring((0, -0.02, 1.08), 0.46, 0.30, n=8, front_peak=1.08),
        hex_ring((0, 0.02, 1.22), 0.34, 0.24, n=8),
    ], mats, mat_per_ring=[0, 1, 0])

    # Recessed Obsidian Chest Furnace & Blazing Tectonic Core Crystal!
    add_box_flat("core_recess", (0.28, 0.10, 0.26), (0, -0.255, 0.94), mats=mats, mi=5, bevel=0.02)
    add_diamond_gem("tectonic_core", (0, -0.300, 0.94), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.115, 0.065, 0.135, mats, 3)
    add_diamond_gem("tectonic_heart", (0, -0.335, 0.94), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.062, 0.036, 0.075, mats, 4)
    # Jagged framing chest stone ribs around the glowing core
    for sx in (-1, 1):
        add_box_flat(f"chest_slab_{sx}", (0.16, 0.12, 0.28), (sx * 0.22, -0.245, 0.96), rot=(0.08, sx * -0.18, sx * 0.20), mats=mats, mi=2, bevel=0.018)
        add_box_flat(f"belly_rib_{sx}", (0.12, 0.08, 0.10), (sx * 0.14, -0.225, 0.76), rot=(0.12, 0, sx * 0.18), mats=mats, mi=1, bevel=0.012)

    # =========================================================================
    # 3. COLOSSAL HEXAGONAL BASALT-COLUMN SHOULDERS & VOLCANIC BACK SPIRES
    # =========================================================================
    for sx in (-1, 1):
        # Enormous layered boulder pauldron
        add_box_flat(f"sh_boulder_{sx}", (0.30, 0.30, 0.24), (sx * 0.46, 0.0, 1.08), rot=(0.08, sx * -0.22, 0), mats=mats, mi=1, bevel=0.035)
        add_diamond_gem(f"sh_magma_{sx}", (sx * 0.46, -0.135, 1.08), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.075, 0.030, 0.042, mats, 3)
        # Giant volcanic hexagonal basalt columns erupting upward & back (+Y) from shoulders!
        add_hex_pillar(f"col_main_{sx}", (sx * 0.34, 0.10, 1.04), (sx * 0.36, 0.26, 0.90), 0.46, 0.115, 0.088, mats, mi_body=1, mi_cap=2)
        add_hex_pillar(f"col_mid_{sx}",  (sx * 0.48, 0.04, 1.02), (sx * 0.52, 0.18, 0.84), 0.34, 0.095, 0.072, mats, mi_body=0, mi_cap=2)
        add_hex_pillar(f"col_back_{sx}", (sx * 0.20, 0.20, 1.06), (sx * 0.20, 0.38, 0.90), 0.38, 0.090, 0.068, mats, mi_body=0, mi_cap=1)
        # Glowing magma crystal wedged between the back pillars
        add_diamond_gem(f"back_crys_{sx}", (sx * 0.28, 0.18, 1.24), (1, 0, 0), (0, -1, 0), (sx * 0.25, 0.25, 1), 0.045, 0.045, 0.125, mats, 3)
    # Central volcanic basalt spine pillar on upper back
    add_hex_pillar("col_center", (0, 0.22, 1.02), (0, 0.34, 0.94), 0.44, 0.115, 0.082, mats, mi_body=1, mi_cap=2)

    # =========================================================================
    # 4. LOW-TUCKED MONOLITHIC STONE GOLEM HEAD & BLAZING AMBER EYES (Z=1.06..1.38)
    # =========================================================================
    add_loft("golem_head", [
        hex_ring((0, -0.08, 1.06), 0.145, 0.155, n=6, front_peak=1.18),
        hex_ring((0, -0.09, 1.18), 0.185, 0.195, n=6, front_peak=1.22),
        hex_ring((0, -0.08, 1.30), 0.175, 0.185, n=6, front_peak=1.16),
        hex_ring((0, -0.06, 1.38), 0.110, 0.120, n=6),
    ], mats, mat_per_ring=[0, 1, 2])
    # Heavy overhanging angular stone brow-ridge + recessed obsidian eye slot
    add_box_flat("brow_ridge", (0.30, 0.12, 0.075), (0, -0.225, 1.255), rot=(0.18, 0, 0), mats=mats, mi=2, bevel=0.015)
    add_box_flat("eye_recess", (0.24, 0.06, 0.065), (0, -0.235, 1.200), mats=mats, mi=5)
    for sx in (-1, 1):
        add_diamond_gem(f"golem_eye_{sx}", (sx * 0.072, -0.282, 1.202), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.048, 0.026, 0.028, mats, 4)
    # Carved lower stone jaw & glowing forehead rune
    add_box_flat("stone_jaw", (0.22, 0.12, 0.085), (0, -0.205, 1.105), rot=(-0.10, 0, 0), mats=mats, mi=0, bevel=0.015)
    add_diamond_gem("brow_rune", (0, -0.258, 1.315), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.032, 0.018, 0.048, mats, 3)

    # =========================================================================
    # 5. TITANIC RIGHT CRUSHER ARM (-X) & FUSED LEFT BASALT SHIELD ARM (+X)
    # =========================================================================
    # RIGHT ARM (-X): Massive articulated basalt crusher arm raised slightly forward for "Golpe Esmagador"!
    add_loft("arm_R_up", [
        hex_ring((-0.44, 0.0, 1.00), 0.12, 0.12, n=6),
        hex_ring((-0.52, -0.06, 0.78), 0.135, 0.135, n=6),
    ], mats, mat_per_ring=[5])
    # Huge monolithic stone forearm & crushing boulder fist
    add_loft("arm_R_fore", [
        hex_ring((-0.52, -0.06, 0.78), 0.155, 0.155, n=6),
        hex_ring((-0.56, -0.20, 0.56), 0.195, 0.195, n=6),
        hex_ring((-0.54, -0.30, 0.44), 0.175, 0.175, n=6),
    ], mats, mat_per_ring=[1, 0])
    # Glowing molten impact fissure ring around right crusher gauntlet + 3 stone knuckle blocks!
    add_box_flat("fist_R_core", (0.24, 0.24, 0.22), (-0.54, -0.32, 0.40), rot=(0.2, 0, 0.25), mats=mats, mi=1, bevel=0.03)
    add_diamond_gem("fist_R_mag", (-0.54, -0.43, 0.40), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.085, 0.030, 0.065, mats, 3)
    for ki, kz in enumerate((0.34, 0.40, 0.46)):
        add_box_flat(f"knuck_{ki}", (0.08, 0.08, 0.055), (-0.64, -0.36, kz), mats=mats, mi=2, bevel=0.01)

    # LEFT ARM (+X): Heavy arm fused with a colossal interlocking Hexagonal Basalt Bulwark Shield!
    add_loft("arm_L_up", [
        hex_ring((0.44, 0.0, 1.00), 0.12, 0.12, n=6),
        hex_ring((0.50, -0.10, 0.76), 0.14, 0.14, n=6),
        hex_ring((0.48, -0.22, 0.58), 0.15, 0.15, n=6),
    ], mats, mat_per_ring=[5, 0])

    # Interlocking Hexagonal Basalt Tower-Shield braced forward-left ("Armadura Pétrea / Escudo Rochoso")
    sh_c = Vector((0.54, -0.32, 0.62))
    sh_rot = (0.08, -0.10, -0.45)
    add_box_flat("shield_slab", (0.36, 0.14, 0.58), sh_c, rot=sh_rot, mats=mats, mi=1, bevel=0.032)
    add_box_flat("shield_cap_top", (0.30, 0.16, 0.14), sh_c + Vector((0.0, 0.0, 0.28)), rot=sh_rot, mats=mats, mi=2, bevel=0.022)
    add_box_flat("shield_cap_bot", (0.26, 0.15, 0.14), sh_c + Vector((0.0, 0.0, -0.28)), rot=sh_rot, mats=mats, mi=0, bevel=0.022)
    # Glowing tectonic rune diamond inlaid on the front of the rock shield!
    add_diamond_gem("shield_rune", sh_c + Vector((0.035, -0.078, 0.02)), (0.90, 0.44, 0), (-0.44, 0.90, 0), (0, 0, 1), 0.095, 0.032, 0.165, mats, 3)
    add_diamond_gem("shield_spark", sh_c + Vector((0.048, -0.098, 0.02)), (0.90, 0.44, 0), (-0.44, 0.90, 0), (0, 0, 1), 0.045, 0.022, 0.082, mats, 4)

    # =========================================================================
    # 6. JOIN, NORMALIZE (1.05 HEIGHT, GROUNDED AT Z=0) & EXPORT COMPACT .GLB
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    golem = bpy.context.view_layer.objects.active
    golem.name = "basalt_golem"
    for p in golem.data.polygons:
        p.use_smooth = False

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in golem.bound_box:
        w = golem.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.05 / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    golem.location = Vector((-cx * scale, -cy * scale, -mn.z * scale))
    golem.scale = golem.scale * scale
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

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
    tri_count = sum(len(p.vertices) - 2 for p in golem.data.polygons)
    print(f"[BASALT GOLEM GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    # =========================================================================
    # 7. RENDER MULTI-ANGLE EEVEE PREVIEWS
    # =========================================================================
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 760
    scene.render.resolution_y = 640

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.018, 0.028, 1.0)
        bg.inputs["Strength"].default_value = 0.80

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.45, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0x991B1B, roughness=0.42))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.2, 2.6), 195, (1.0, 0.94, 0.88), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.2, 2.0, 2.4), 155, (1.0, 0.45, 0.15), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.0, -2.0, 1.2), 75, (0.55, 0.78, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 46
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    for fname, cam_loc in [
        ("preview_basalt_golem_front34.png", Vector((0.72, -2.35, 0.95))),
        ("preview_basalt_golem_left34.png",  Vector((-1.45, -1.95, 0.92))),
        ("preview_basalt_golem_back.png",    Vector((0.72,  2.35, 0.98))),
    ]:
        cam.location = cam_loc
        cam.rotation_euler = (Vector((0, 0, 0.52)) - cam_loc).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(PREVIEW_DIR, fname)
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW BASALT GOLEM] Rendered {fname}")


if __name__ == "__main__":
    build_basalt_golem()
