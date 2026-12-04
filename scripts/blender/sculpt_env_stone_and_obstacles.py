"""
High-Craft Faceted Low-Poly Dungeon Environment Sculptor (Blender 5.3):
- tile_stone.glb : Hand-crafted beveled dungeon cobblestone & flagstone tile (0.98 x 0.98, top Z=0.042)
- obs_wall.glb   : Imposing fortified stone bastion wall with interlocking ashlar blocks & battlements (0.96 x 0.56 x 0.98)
- obs_ruins.glb  : Broken ancient stone arch, cracked pillar & mossy rubble (0.84 x 0.84 x 0.98)
- obs_rock.glb   : Chunky 3-boulder faceted granite outcrop (0.82 x 0.78 x 0.68)
- obs_thorns.glb : Menacing tangled dark-briar thorn thicket (0.84 x 0.84 x 0.82)
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_ENV = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "env"))
PREVIEW_DIR = r"C:\Users\Aluno\.gemini\antigravity\brain\c47fdee1-9578-461d-a4e0-50e7d15fdf4d\scratch"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.72, metallic=0.08, emission_hex=None, emission_strength=0.0):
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


def link_flat(name, bm, mat):
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def add_bevel_box(name, size, loc, rot=(0, 0, 0), bevel=0.018, mat=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_flat(name, bm, mat)


def add_icosa(name, loc, radius, scale=(1, 1, 1), rot=(0, 0, 0), subdiv=1, mat=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_flat(name, bm, mat)


def add_cyl(name, r1, r2, depth, loc, rot=(0, 0, 0), segs=8, mat=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    R = Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ R, verts=bm.verts)
    return link_flat(name, bm, mat)


def add_tube(name, pts, rads, mat, n=6):
    bm = bmesh.new()
    P = [Vector(p) for p in pts]
    rings = []
    for i, p in enumerate(P):
        d = (P[1] - P[0]).normalized() if i == 0 else ((P[-1] - P[-2]).normalized() if i == len(P) - 1 else ((P[i + 1] - P[i]).normalized() + (P[i] - P[i - 1]).normalized()).normalized())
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
    return link_flat(name, bm, mat)


def export_env_glb(filename):
    out = os.path.join(OUT_ENV, filename)
    os.makedirs(OUT_ENV, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=out,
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
    print(f"[ENV GLB] {filename} ({os.path.getsize(out):,} bytes)")


def sculpt_tile_stone():
    """Redesigned Dungeon Flagstone Tile: crisp beveled ashlar stones over dark mortar bed (0.98 x 0.98, top Z=0.042)."""
    clear_scene()
    m_mortar  = make_mat("mortar",    0x232934, roughness=0.88, metallic=0.05)
    m_slate_a = make_mat("slate_a",   0x5A6675, roughness=0.72, metallic=0.08)
    m_slate_b = make_mat("slate_b",   0x6D7B8C, roughness=0.68, metallic=0.08)
    m_slate_c = make_mat("slate_c",   0x4A5564, roughness=0.76, metallic=0.08)
    m_moss    = make_mat("moss_bit",  0x3E6B48, roughness=0.85, metallic=0.02)

    # Solid dark mortar base block (named 'surface' so checkerboard isAlt tinting works!)
    add_bevel_box("surface", (0.98, 0.98, 0.16), (0, 0, -0.055), bevel=0.014, mat=m_mortar)

    # Hand-laid staggered beveled dungeon flagstones covering the 0.96x0.96 surface cleanly
    # (Top sits cleanly at Z = 0.040..0.044 with crisp mortar grooves between stones!)
    stones = [
        # Row 1 (front-ish)
        ((-0.24, -0.29, 0.020), (0.44, 0.34, 0.046), 0.015, m_slate_a),
        (( 0.24, -0.29, 0.022), (0.44, 0.34, 0.048), 0.015, m_slate_b),
        # Row 2 (middle staggered)
        ((-0.31,  0.02, 0.021), (0.30, 0.24, 0.046), 0.014, m_slate_c),
        (( 0.04,  0.02, 0.023), (0.34, 0.24, 0.048), 0.014, m_slate_b),
        (( 0.35,  0.02, 0.020), (0.22, 0.24, 0.046), 0.014, m_slate_a),
        # Row 3 (back)
        ((-0.18,  0.31, 0.022), (0.56, 0.30, 0.048), 0.015, m_slate_a),
        (( 0.29,  0.31, 0.020), (0.34, 0.30, 0.046), 0.015, m_slate_c),
    ]
    for i, (loc, sz, bev, mat) in enumerate(stones):
        add_bevel_box(f"flagstone_{i}", sz, loc, bevel=bev, mat=mat)

    # Tiny subtle moss tufts nestled in 2 mortar intersections
    add_icosa("moss_1", (-0.01, -0.11, 0.036), 0.032, scale=(1.2, 0.9, 0.45), mat=m_moss)
    add_icosa("moss_2", ( 0.19,  0.15, 0.036), 0.026, scale=(1.0, 1.3, 0.40), mat=m_moss)

    export_env_glb("tile_stone.glb")


def sculpt_obs_wall():
    """Imposing Fortified Stone Bastion Wall (0.96 wide x 0.56 deep x 0.98 tall) with ashlar blocks & battlements!"""
    clear_scene()
    m_base  = make_mat("wall_base", 0x3A4350, roughness=0.78, metallic=0.08)
    m_stone = make_mat("wall_st",   0x5C6878, roughness=0.70, metallic=0.08)
    m_light = make_mat("wall_hi",   0x768599, roughness=0.65, metallic=0.10)
    m_iron  = make_mat("wall_iron", 0x262C36, roughness=0.40, metallic=0.80)

    # Heavy stepped stone plinth base (Z = 0.00 .. 0.16)
    add_bevel_box("plinth", (0.96, 0.56, 0.16), (0, 0, 0.08), bevel=0.024, mat=m_base)

    # Course 1 (Z = 0.16 .. 0.44): 3 heavy interlocking blocks
    add_bevel_box("c1_L", (0.31, 0.48, 0.28), (-0.31, 0, 0.30), bevel=0.022, mat=m_stone)
    add_bevel_box("c1_M", (0.31, 0.50, 0.28), ( 0.00, 0, 0.30), bevel=0.022, mat=m_light)
    add_bevel_box("c1_R", (0.31, 0.48, 0.28), ( 0.31, 0, 0.30), bevel=0.022, mat=m_stone)

    # Course 2 (Z = 0.44 .. 0.72): 2 wide staggered blocks + corner quoins
    add_bevel_box("c2_L", (0.46, 0.46, 0.28), (-0.235, 0, 0.58), bevel=0.022, mat=m_light)
    add_bevel_box("c2_R", (0.46, 0.46, 0.28), ( 0.235, 0, 0.58), bevel=0.022, mat=m_stone)

    # Top cornice ledge (Z = 0.72 .. 0.80)
    add_bevel_box("cornice", (0.96, 0.52, 0.08), (0, 0, 0.76), bevel=0.016, mat=m_base)

    # Fortified Crenellations / Battlements on top (Z = 0.80 .. 0.98)
    for bx in (-0.32, 0.00, 0.32):
        add_bevel_box(f"merlon_{bx}", (0.24, 0.46, 0.18), (bx, 0, 0.89), bevel=0.018, mat=m_light if bx == 0 else m_stone)

    # Forged iron reinforcement straps on front & back
    for sx in (-0.24, 0.24):
        add_bevel_box(f"clamp_{sx}", (0.06, 0.52, 0.05), (sx, 0, 0.44), bevel=0.006, mat=m_iron)

    export_env_glb("obs_wall.glb")


def sculpt_obs_ruins():
    """Imposing Broken Ancient Stone Arch & Fallen Pillar (0.84 x 0.84 x 0.98 tall)."""
    clear_scene()
    m_dk   = make_mat("ruin_dk",   0x3B4452, roughness=0.78)
    m_st   = make_mat("ruin_st",   0x627082, roughness=0.72)
    m_hi   = make_mat("ruin_hi",   0x8291A3, roughness=0.66)
    m_moss = make_mat("ruin_moss", 0x3D6E48, roughness=0.84)

    # Cracked stone base slab
    add_bevel_box("rbase", (0.82, 0.78, 0.12), (0, 0, 0.06), bevel=0.025, mat=m_dk)
    # Tall broken fluted pillar on left (-X)
    add_cyl("pillar_tall", 0.17, 0.15, 0.84, (-0.20, 0.06, 0.50), segs=8, mat=m_st)
    add_bevel_box("pillar_cap", (0.36, 0.36, 0.10), (-0.20, 0.06, 0.92), rot=(0.12, 0.10, 0.2), bevel=0.018, mat=m_hi)
    # Shorter broken companion pillar on right (+X)
    add_cyl("pillar_short", 0.16, 0.15, 0.48, (0.22, -0.06, 0.32), segs=8, mat=m_hi)
    # Fallen angled lintel stone resting across the base
    add_bevel_box("lintel", (0.58, 0.22, 0.18), (0.06, -0.20, 0.20), rot=(0.18, 0.24, -0.35), bevel=0.022, mat=m_st)
    # Mossy rubble chunks
    add_icosa("moss_cap", (-0.18, 0.06, 0.96), 0.11, scale=(1.2, 1.0, 0.45), mat=m_moss)
    add_icosa("rubble_1", (0.24, 0.22, 0.18), 0.13, scale=(1.1, 0.9, 0.8), mat=m_dk)

    export_env_glb("obs_ruins.glb")


def sculpt_obs_rock():
    """Chunky 3-Boulder Faceted Granite Outcrop (0.82 x 0.78 x 0.68 tall)."""
    clear_scene()
    m_dk = make_mat("rock_dk", 0x3D4652, roughness=0.82)
    m_st = make_mat("rock_st", 0x5E6B7A, roughness=0.76)
    m_hi = make_mat("rock_hi", 0x7E8C9C, roughness=0.70)

    add_icosa("rock_main",  (-0.04,  0.02, 0.34), 0.36, scale=(1.05, 0.95, 1.00), rot=(0.2, 0.3, 0.5), subdiv=1, mat=m_st)
    add_icosa("rock_right", ( 0.24, -0.12, 0.22), 0.24, scale=(1.10, 0.90, 0.92), rot=(0.4, 0.1, 1.2), subdiv=1, mat=m_hi)
    add_icosa("rock_left",  (-0.24,  0.14, 0.18), 0.22, scale=(1.00, 1.15, 0.82), rot=(0.1, 0.5, 2.1), subdiv=1, mat=m_dk)

    export_env_glb("obs_rock.glb")


def sculpt_obs_thorns():
    """Menacing Tangled Dark-Briar Thorn Thicket (0.84 x 0.84 x 0.82 tall)."""
    clear_scene()
    m_briar = make_mat("briar_dk",  0x2B1D36, roughness=0.78)
    m_vine  = make_mat("briar_mid", 0x4C265E, roughness=0.68)
    m_tip   = make_mat("thorn_glw", 0xC084FC, roughness=0.20, emission_hex=0xA855F7, emission_strength=2.2)

    # Dark soil mound base
    add_icosa("mound", (0, 0, 0.06), 0.36, scale=(1.1, 1.1, 0.32), mat=m_briar)
    # 4 arching thorny bramble vines crossing over each other
    for k in range(4):
        a = k * math.pi * 0.5 + 0.35
        ca, sa = math.cos(a), math.sin(a)
        pts = [
            (ca * 0.36, sa * 0.36, 0.04),
            (ca * 0.24 - sa * 0.10, sa * 0.24 + ca * 0.10, 0.56),
            (-ca * 0.08, -sa * 0.08, 0.78),
            (-ca * 0.34, -sa * 0.34, 0.12),
        ]
        add_tube(f"vine_{k}", pts, [0.055, 0.048, 0.038, 0.024], mat=m_briar if k % 2 == 0 else m_vine, n=6)
        # Jagged glowing thorn spikes along each arch
        add_cyl(f"spk_{k}", 0.042, 0.004, 0.22, (ca * 0.16, sa * 0.16, 0.68), rot=(0.45 * sa, -0.45 * ca, 0), segs=5, mat=m_tip)

    export_env_glb("obs_thorns.glb")


def render_env_preview():
    clear_scene()
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 620
    w = bpy.data.worlds.new("W")
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.018, 0.022, 0.036, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    # Show a 5x2 stone floor strip with Wall, Ruins, Rock & Thorns placed right on top!
    for tx in range(-2, 3):
        for ty in (-1, 0):
            before = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_ENV, "tile_stone.glb"))
            for o in bpy.data.objects:
                if o not in before and o.parent is None:
                    o.location += Vector((tx * 1.0, ty * 1.0, 0.0))

    for fname, px in [("obs_wall.glb", -1.5), ("obs_ruins.glb", -0.5), ("obs_rock.glb", 0.5), ("obs_thorns.glb", 1.5)]:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_ENV, fname))
        for o in bpy.data.objects:
            if o not in before and o.parent is None:
                o.location += Vector((px, 0.0, 0.042))

    ld = bpy.data.lights.new("key", "SUN")
    ld.energy = 3.0
    lo = bpy.data.objects.new("key", ld)
    lo.rotation_euler = Euler((0.75, 0.20, -0.45), "XYZ")
    scene.collection.objects.link(lo)

    cd = bpy.data.cameras.new("Cam")
    cd.lens = 40
    cam = bpy.data.objects.new("Cam", cd)
    cam.location = Vector((0.0, -4.4, 2.35))
    cam.rotation_euler = (Vector((0.0, 0.0, 0.38)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam

    out_png = os.path.join(PREVIEW_DIR, "preview_stone_and_obstacles.png")
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"[ENV PREVIEW] Rendered {out_png}")


if __name__ == "__main__":
    sculpt_tile_stone()
    sculpt_obs_wall()
    sculpt_obs_ruins()
    sculpt_obs_rock()
    sculpt_obs_thorns()
    render_env_preview()

