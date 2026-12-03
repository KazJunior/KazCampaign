"""
Shared Blender 5.3 Python utilities for generating stylized tabletop RPG
low-poly miniatures and diorama board assets (.glb) for KazCampaign.
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def get_material(name, color, metallic=0.0, roughness=0.65, emission=None, emission_strength=0.0, alpha=1.0):
    """Create or retrieve a PBR Principled BSDF material."""
    mat = bpy.data.materials.get(name)
    if mat is not None:
        return mat
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = mat.node_tree.nodes.new("ShaderNodeBsdfPrincipled")

    # Convert hex int or (r,g,b) tuple to linear RGBA
    if isinstance(color, int):
        r = ((color >> 16) & 0xFF) / 255.0
        g = ((color >> 8) & 0xFF) / 255.0
        b = (color & 0xFF) / 255.0
    else:
        r, g, b = color[:3]

    # sRGB to linear approximation for accurate Three.js colors
    def s2l(c):
        return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92

    bsdf.inputs["Base Color"].default_value = (s2l(r), s2l(g), s2l(b), 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    if emission is not None and emission_strength > 0.0:
        if isinstance(emission, int):
            er = ((emission >> 16) & 0xFF) / 255.0
            eg = ((emission >> 8) & 0xFF) / 255.0
            eb = (emission & 0xFF) / 255.0
        else:
            er, eg, eb = emission[:3]
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (s2l(er), s2l(eg), s2l(eb), 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength

    if alpha < 0.999 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = 'BLEND' if hasattr(mat, 'blend_method') else 'OPAQUE'

    return mat


def _link_obj(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _apply_shade(obj, smooth=False):
    if obj.type != 'MESH':
        return
    for poly in obj.data.polygons:
        poly.use_smooth = smooth


def add_box(name, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.02, segments=1, smooth=False):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel,
            segments=segments,
            affect='EDGES',
            clamp_overlap=True,
        )
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if mat:
        obj.data.materials.append(mat)
    _apply_shade(obj, smooth)
    return _link_obj(obj)


def add_cylinder(name, r1=0.1, r2=0.1, depth=0.4, verts=10, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.0, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=verts,
        radius1=r1,
        radius2=r2,
        depth=depth,
    )
    if bevel > 0.0:
        cap_edges = [e for e in bm.edges if len(e.link_faces) == 2 and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
        if cap_edges:
            bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel, segments=1, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if mat:
        obj.data.materials.append(mat)
    _apply_shade(obj, smooth)
    return _link_obj(obj)


def add_cone(name, r=0.15, depth=0.4, verts=8, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, smooth=False):
    return add_cylinder(name, r1=r, r2=0.002, depth=depth, verts=verts, loc=loc, rot=rot, mat=mat, smooth=smooth)


def add_sphere(name, r=0.15, segs=12, rings=8, scale=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), mat=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if mat:
        obj.data.materials.append(mat)
    _apply_shade(obj, smooth)
    return _link_obj(obj)


def add_icosphere(name, r=0.2, subdiv=1, scale=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), mat=None, jitter=0.0, seed=0, smooth=False):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    if jitter > 0.0:
        rng = random.Random(seed)
        for v in bm.verts:
            f = 1.0 + rng.uniform(-jitter, jitter)
            v.co *= f
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if mat:
        obj.data.materials.append(mat)
    _apply_shade(obj, smooth)
    return _link_obj(obj)


def add_torus(name, major_r=0.2, minor_r=0.03, major_segs=16, minor_segs=8, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for i in range(major_segs):
        theta = (2.0 * math.pi * i) / major_segs
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(minor_segs):
            phi = (2.0 * math.pi * j) / minor_segs
            cp, sp = math.cos(phi), math.sin(phi)
            x = (major_r + minor_r * cp) * ct
            y = (major_r + minor_r * cp) * st
            z = minor_r * sp
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)
    for i in range(major_segs):
        r_a = rings[i]
        r_b = rings[(i + 1) % major_segs]
        for j in range(minor_segs):
            jn = (j + 1) % minor_segs
            bm.faces.new((r_a[j], r_b[j], r_b[jn], r_a[jn]))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if mat:
        obj.data.materials.append(mat)
    _apply_shade(obj, smooth)
    return _link_obj(obj)


def add_crystal_prism(name, r=0.14, h=0.65, sides=6, tip_h=0.22, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    """Sculpted faceted crystal spire (clean low-poly RPG aesthetic)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    base_verts = []
    mid_verts = []
    body_h = max(0.05, h - tip_h)
    for i in range(sides):
        a = (2.0 * math.pi * i) / sides
        ca, sa = math.cos(a), math.sin(a)
        base_verts.append(bm.verts.new((ca * r * 0.85, sa * r * 0.85, 0.0)))
        mid_verts.append(bm.verts.new((ca * r, sa * r, body_h)))
    tip = bm.verts.new((0.0, 0.0, h))
    bottom_center = bm.verts.new((0.0, 0.0, 0.0))
    for i in range(sides):
        inext = (i + 1) % sides
        bm.faces.new((base_verts[i], base_verts[inext], mid_verts[inext], mid_verts[i]))
        bm.faces.new((mid_verts[i], mid_verts[inext], tip))
        bm.faces.new((base_verts[inext], base_verts[i], bottom_center))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if mat:
        obj.data.materials.append(mat)
    _apply_shade(obj, False)
    return _link_obj(obj)


def add_cape(name, width_top=0.28, width_bot=0.44, height=0.52, loc=(0, -0.14, 0.45), mat=None):
    """Curved flowing cape mesh using bmesh."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rows = 5
    cols = 4
    grid = []
    for r in range(rows):
        t = r / (rows - 1)
        w = width_top * (1 - t) + width_bot * t
        z = -t * height
        y = -0.02 - (t ** 1.35) * 0.16
        row_v = []
        for c in range(cols):
            u = (c / (cols - 1)) - 0.5
            x = u * w
            # slight billowing curve
            curve_y = y + abs(u) * 0.04 * (1 - t * 0.5)
            row_v.append(bm.verts.new((x, curve_y, z)))
        grid.append(row_v)
    for r in range(rows - 1):
        for c in range(cols - 1):
            bm.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
    # Solidify slightly so backfaces render cleanly in WebGL
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.022)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    if mat:
        obj.data.materials.append(mat)
    _apply_shade(obj, True)
    return _link_obj(obj)


def add_blade(name, length=0.65, width=0.075, thickness=0.025, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    """Diamond cross-section stylized RPG sword blade."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    # Base ring (z=0), mid-upper ring (z=0.78*length), tip (z=length)
    def ring(z, w, t):
        return [
            bm.verts.new((w * 0.5, 0.0, z)),
            bm.verts.new((0.0, t * 0.5, z)),
            bm.verts.new((-w * 0.5, 0.0, z)),
            bm.verts.new((0.0, -t * 0.5, z)),
        ]
    r0 = ring(0.0, width * 0.9, thickness)
    r1 = ring(length * 0.78, width, thickness * 0.95)
    tip = bm.verts.new((0.0, 0.0, length))
    base = bm.verts.new((0.0, 0.0, 0.0))
    for i in range(4):
        inext = (i + 1) % 4
        bm.faces.new((r0[i], r0[inext], r1[inext], r1[i]))
        bm.faces.new((r1[i], r1[inext], tip))
        bm.faces.new((r0[inext], r0[i], base))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if mat:
        obj.data.materials.append(mat)
    _apply_shade(obj, False)
    return _link_obj(obj)


def add_horn(name, length=0.28, r_base=0.05, curve=0.12, segs=6, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    """Curved tapered horn / fang / tentacle."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    sides = 6
    for s in range(segs + 1):
        t = s / segs
        r = max(0.003, r_base * (1.0 - t) ** 0.85)
        z = t * length
        y = (t ** 2) * curve
        ring = []
        for i in range(sides):
            a = (2.0 * math.pi * i) / sides
            ring.append(bm.verts.new((math.cos(a) * r, y + math.sin(a) * r, z)))
        rings.append(ring)
    for s in range(segs):
        for i in range(sides):
            inext = (i + 1) % sides
            bm.faces.new((rings[s][i], rings[s][inext], rings[s + 1][inext], rings[s + 1][i]))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if mat:
        obj.data.materials.append(mat)
    _apply_shade(obj, True)
    return _link_obj(obj)


def add_wing(name, side=1, span=0.65, height=0.55, loc=(0, -0.1, 0.55), mat=None, trim_mat=None):
    """Stylized feathered/demonic wing."""
    # Main wing membrane / feathers layered
    objs = []
    for i in range(4):
        frac = i / 3.0
        f_len = span * (1.0 - frac * 0.28)
        f_w = 0.08 + (1.0 - frac) * 0.05
        angle_z = side * (0.25 + frac * 0.35)
        angle_y = side * (-0.35 - frac * 0.25)
        o = add_box(
            f"{name}_f{i}",
            size=(f_len, 0.03, f_w),
            loc=(loc[0] + side * (f_len * 0.45 + 0.06), loc[1] - 0.04 - frac * 0.04, loc[2] + height * 0.25 - frac * 0.16),
            rot=(0.15, angle_y, angle_z),
            mat=mat,
            bevel=0.01,
        )
        objs.append(o)
    if trim_mat:
        arm = add_cylinder(
            f"{name}_bone",
            r1=0.032,
            r2=0.018,
            depth=span * 0.85,
            verts=6,
            loc=(loc[0] + side * span * 0.38, loc[1] - 0.02, loc[2] + height * 0.32),
            rot=(0.0, side * 1.15, 0.0),
            mat=trim_mat,
        )
        objs.append(arm)
    return objs


def export_glb(filepath):
    """Export current Blender scene to a compact .glb file (Y-up for Three.js)."""
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    # Note: Blender is Z-up; export_yup=True automatically converts Z-up -> Y-up for Three.js
    # Forward in Blender is -Y, which maps to +Z (facing camera) when rotated or built facing -Y.
    # Let's keep our models facing -Y in Blender so they face +Z in Three.js!
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_materials='EXPORT',
        export_normals=True,
        export_texcoords=False,
        export_cameras=False,
        export_lights=False,
    )
    size = os.path.getsize(filepath)
    print(f"[GLB] {os.path.basename(filepath)} ({size:,} bytes)")
    return size

