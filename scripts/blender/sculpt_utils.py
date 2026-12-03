"""
High-craft Blender 5.3 procedural sculpting utilities for KazCampaign 3D RPG miniatures.
Universal orientation convention:
  -Y = FRONT (faces +Z camera in Three.js after export_yup=True)
  +Y = BACK  (wings, capes, tails, backpacks always go +Y!)
  +Z = UP    (feet/base grounded at Z = 0.0)
  +X = Character's LEFT (viewer's right when viewed from front)
  -X = Character's RIGHT (viewer's left when viewed from front)
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb_to_linear(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def hex_to_rgba(color):
    if isinstance(color, int):
        r = ((color >> 16) & 0xFF) / 255.0
        g = ((color >> 8) & 0xFF) / 255.0
        b = (color & 0xFF) / 255.0
    else:
        r, g, b = color[:3]
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)


def mat(name, color, metallic=0.0, roughness=0.62, emission=None, emission_strength=0.0, alpha=1.0):
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = m.node_tree.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(color)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emission)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 0.999 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(m, "blend_method"):
            m.blend_method = "BLEND"
    return m


def _link(obj, material=None, smooth=False):
    bpy.context.scene.collection.objects.link(obj)
    if material is not None:
        obj.data.materials.append(material)
    if obj.type == "MESH":
        for p in obj.data.polygons:
            p.use_smooth = smooth
    return obj


def add_box(name, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), m=None, bevel=0.015, segments=1, smooth=False):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segments, affect="EDGES", clamp_overlap=True)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    return _link(obj, m, smooth)


def add_cylinder(name, r1=0.1, r2=0.1, depth=0.4, verts=10, loc=(0, 0, 0), rot=(0, 0, 0), m=None, bevel=0.0, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=r1, radius2=r2, depth=depth)
    if bevel > 0.0:
        cap_edges = [e for e in bm.edges if len(e.link_faces) == 2 and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
        if cap_edges:
            bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    return _link(obj, m, smooth)


def add_cone(name, r=0.12, depth=0.35, verts=8, loc=(0, 0, 0), rot=(0, 0, 0), m=None, smooth=False):
    return add_cylinder(name, r1=r, r2=0.002, depth=depth, verts=verts, loc=loc, rot=rot, m=m, smooth=smooth)


def add_sphere(name, r=0.15, segs=12, rings=8, scale=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), m=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    return _link(obj, m, smooth)


def add_icosphere(name, r=0.2, subdiv=2, scale=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), m=None, jitter=0.0, seed=0, smooth=False):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    if jitter > 0.0:
        rng = random.Random(seed)
        for v in bm.verts:
            v.co *= 1.0 + rng.uniform(-jitter, jitter)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    return _link(obj, m, smooth)


def add_torus(name, major_r=0.2, minor_r=0.025, major_segs=18, minor_segs=8, loc=(0, 0, 0), rot=(0, 0, 0), m=None, smooth=True):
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
            ring.append(bm.verts.new(((major_r + minor_r * cp) * ct, (major_r + minor_r * cp) * st, minor_r * sp)))
        rings.append(ring)
    for i in range(major_segs):
        ra, rb = rings[i], rings[(i + 1) % major_segs]
        for j in range(minor_segs):
            jn = (j + 1) % minor_segs
            bm.faces.new((ra[j], rb[j], rb[jn], ra[jn]))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    return _link(obj, m, smooth)


def add_crystal_prism(name, r=0.14, h=0.65, sides=6, tip_h=0.22, loc=(0, 0, 0), rot=(0, 0, 0), m=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    base_v, mid_v = [], []
    body_h = max(0.04, h - tip_h)
    for i in range(sides):
        a = (2.0 * math.pi * i) / sides
        ca, sa = math.cos(a), math.sin(a)
        base_v.append(bm.verts.new((ca * r * 0.82, sa * r * 0.82, 0.0)))
        mid_v.append(bm.verts.new((ca * r, sa * r, body_h)))
    tip = bm.verts.new((0.0, 0.0, h))
    bot = bm.verts.new((0.0, 0.0, 0.0))
    for i in range(sides):
        inext = (i + 1) % sides
        bm.faces.new((base_v[i], base_v[inext], mid_v[inext], mid_v[i]))
        bm.faces.new((mid_v[i], mid_v[inext], tip))
        bm.faces.new((base_v[inext], base_v[i], bot))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    return _link(obj, m, False)


def add_blade(name, length=0.65, width=0.075, thickness=0.025, loc=(0, 0, 0), rot=(0, 0, 0), m=None, curve_y=0.0):
    """Sculpted diamond-section blade (optionally curved for katanas/scimitars/scythes)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    segs = 6
    rings = []
    for s in range(segs):
        t = s / segs
        w = width * (0.9 + 0.15 * math.sin(t * math.pi)) * (1.0 - 0.15 * t)
        th = thickness * (1.0 - 0.25 * t)
        z = t * length * 0.84
        cy = (t ** 2) * curve_y
        rings.append([
            bm.verts.new((w * 0.5, cy, z)),
            bm.verts.new((0.0, cy + th * 0.5, z)),
            bm.verts.new((-w * 0.5, cy, z)),
            bm.verts.new((0.0, cy - th * 0.5, z)),
        ])
    tip = bm.verts.new((0.0, curve_y, length))
    base = bm.verts.new((0.0, 0.0, 0.0))
    for s in range(segs - 1):
        for i in range(4):
            inext = (i + 1) % 4
            bm.faces.new((rings[s][i], rings[s][inext], rings[s + 1][inext], rings[s + 1][i]))
    for i in range(4):
        inext = (i + 1) % 4
        bm.faces.new((rings[-1][i], rings[-1][inext], tip))
        bm.faces.new((rings[0][inext], rings[0][i], base))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    return _link(obj, m, False)


def add_tube_path(name, points, radii, sides=10, cap_start=True, cap_end=True, m=None, smooth=True, squash=(1.0, 1.0)):
    """
    Sweeps a smooth circular/elliptical cross-section along an arbitrary 3D polyline
    using parallel transport frames (zero twist!). Ideal for tails, necks, tentacles,
    salamander bodies, worms, curved horns, limbs, and arched weapons.
    """
    pts = [Vector(p) for p in points]
    n = len(pts)
    if n < 2:
        return None
    if isinstance(radii, (int, float)):
        rads = [float(radii)] * n
    else:
        rads = [float(r) for r in radii]

    # Compute tangents
    tangents = []
    for i in range(n):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == n - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[i + 1] - pts[i - 1]
        if t.length < 1e-6:
            t = Vector((0, 0, 1))
        else:
            t.normalize()
        tangents.append(t)

    # Initial normal perpendicular to tangent[0]
    ref = Vector((0, 0, 1)) if abs(tangents[0].z) < 0.9 else Vector((1, 0, 0))
    normal = tangents[0].cross(ref).normalized()
    binormal = tangents[0].cross(normal).normalized()

    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []

    for i in range(n):
        if i > 0:
            axis = tangents[i - 1].cross(tangents[i])
            if axis.length > 1e-6:
                angle = tangents[i - 1].angle(tangents[i])
                rot_m = Matrix.Rotation(angle, 3, axis.normalized())
                normal = (rot_m @ normal).normalized()
                binormal = tangents[i].cross(normal).normalized()

        r = max(0.002, rads[i])
        ring = []
        for s in range(sides):
            a = (2.0 * math.pi * s) / sides
            offset = normal * (math.cos(a) * r * squash[0]) + binormal * (math.sin(a) * r * squash[1])
            ring.append(bm.verts.new(pts[i] + offset))
        rings.append(ring)

    for i in range(n - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(sides):
            sn = (s + 1) % sides
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))

    if cap_start:
        c0 = bm.verts.new(pts[0])
        for s in range(sides):
            sn = (s + 1) % sides
            bm.faces.new((rings[0][sn], rings[0][s], c0))
    if cap_end:
        c1 = bm.verts.new(pts[-1])
        for s in range(sides):
            sn = (s + 1) % sides
            bm.faces.new((rings[-1][s], rings[-1][sn], c1))

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    return _link(obj, m, smooth)


def add_lathe(name, profile_rz, sides=12, loc=(0, 0, 0), rot=(0, 0, 0), m=None, smooth=True, cap_bot=True, cap_top=True):
    """Revolves a list of (radius, z) tuples around Z axis."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        rr = max(0.001, r)
        ring = []
        for s in range(sides):
            a = (2.0 * math.pi * s) / sides
            ring.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, z)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        for s in range(sides):
            sn = (s + 1) % sides
            bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
    if cap_bot:
        cb = bm.verts.new((0, 0, profile_rz[0][1]))
        for s in range(sides):
            sn = (s + 1) % sides
            bm.faces.new((rings[0][sn], rings[0][s], cb))
    if cap_top:
        ct = bm.verts.new((0, 0, profile_rz[-1][1]))
        for s in range(sides):
            sn = (s + 1) % sides
            bm.faces.new((rings[-1][s], rings[-1][sn], ct))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    return _link(obj, m, smooth)


def add_cape(name, width_top=0.28, width_bot=0.46, height=0.54, loc=(0, 0.13, 0.62), m=None):
    """Flowing cape hanging cleanly on BACK (+Y) side of character."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rows, cols = 6, 5
    grid = []
    for r in range(rows):
        t = r / (rows - 1)
        w = width_top * (1 - t) + width_bot * t
        z = -t * height
        y = 0.02 + (t ** 1.35) * 0.18
        row_v = []
        for c in range(cols):
            u = (c / (cols - 1)) - 0.5
            x = u * w
            curve_y = y - abs(u) * 0.045 * (1 - t * 0.4)
            row_v.append(bm.verts.new((x, curve_y, z)))
        grid.append(row_v)
    for r in range(rows - 1):
        for c in range(cols - 1):
            bm.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.02)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    return _link(obj, m, True)


def add_bat_wing(name, side=1, span=0.85, height=0.60, loc=(0, 0.14, 0.58), bone_m=None, mem_m=None, sweep_back=0.32):
    """
    True sculpted dragon/demon/gargoyle bat wing.
    Strictly anchored on BACK (+Y) and sweeps OUT (side * +X) and BACK (+Y).
    NEVER intersects head or face!
    """
    bx, by, bz = loc
    # Wing arm joints: shoulder -> elbow -> wrist-claw -> outer tip
    p_sh = Vector((bx + side * 0.06, by, bz))
    p_el = Vector((bx + side * span * 0.34, by + sweep_back * 0.45, bz + height * 0.40))
    p_wr = Vector((bx + side * span * 0.62, by + sweep_back * 0.28, bz + height * 0.72))
    p_t1 = Vector((bx + side * span * 1.02, by + sweep_back * 0.85, bz + height * 0.56))
    p_t2 = Vector((bx + side * span * 0.90, by + sweep_back * 0.95, bz + height * 0.12))
    p_t3 = Vector((bx + side * span * 0.62, by + sweep_back * 0.90, bz - height * 0.24))
    p_t4 = Vector((bx + side * span * 0.30, by + sweep_back * 0.65, bz - height * 0.32))
    p_hip = Vector((bx + side * 0.08, by + 0.04, bz - height * 0.22))

    # Leading bone arm
    add_tube_path(f"{name}_arm", [p_sh, p_el, p_wr, p_t1], [0.030, 0.026, 0.022, 0.010], sides=6, m=bone_m, smooth=True)
    # Thumb claw at wrist
    p_claw = p_wr + Vector((side * 0.03, -0.02, 0.09))
    add_tube_path(f"{name}_claw", [p_wr, p_claw], [0.016, 0.004], sides=5, m=bone_m, smooth=False)
    # Finger ribs
    for idx, tip in enumerate((p_t2, p_t3, p_t4)):
        add_tube_path(f"{name}_f{idx}", [p_wr, tip], [0.016, 0.006], sides=5, m=bone_m, smooth=True)

    # Scalloped wing membrane mesh (solidified for clean double-sided rendering)
    mesh = bpy.data.meshes.new(f"{name}_mem")
    bm = bmesh.new()
    v_sh = bm.verts.new(p_sh)
    v_el = bm.verts.new(p_el)
    v_wr = bm.verts.new(p_wr)
    v_t1 = bm.verts.new(p_t1)
    v_t2 = bm.verts.new(p_t2)
    v_t3 = bm.verts.new(p_t3)
    v_t4 = bm.verts.new(p_t4)
    v_hip = bm.verts.new(p_hip)
    bm.faces.new((v_wr, v_t1, v_t2))
    bm.faces.new((v_wr, v_t2, v_t3))
    bm.faces.new((v_wr, v_t3, v_t4))
    bm.faces.new((v_el, v_wr, v_t4, v_hip))
    bm.faces.new((v_sh, v_el, v_hip))
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.016)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(f"{name}_mem", mesh)
    _link(obj, mem_m, False)


def add_feather_wing(name, side=1, span=0.72, height=0.58, loc=(0, 0.16, 0.62), primary_m=None, accent_m=None, sweep_back=0.30):
    """
    Layered sculpted angelic/valkyrie feathered wing.
    Strictly anchored on BACK (+Y) sweeping OUT (side * +X) and BACK (+Y).
    """
    bx, by, bz = loc
    # Wing shoulder arch
    p0 = Vector((bx + side * 0.06, by, bz))
    p1 = Vector((bx + side * span * 0.36, by + sweep_back * 0.45, bz + height * 0.44))
    p2 = Vector((bx + side * span * 0.72, by + sweep_back * 0.75, bz + height * 0.32))
    add_tube_path(f"{name}_arch", [p0, p1, p2], [0.032, 0.028, 0.016], sides=6, m=accent_m or primary_m)

    # Primary long feathers (6 sculpted tapered blades fanning back and down)
    for i in range(6):
        t = i / 5.0
        root = p1.lerp(p2, t * 0.85) if t > 0.25 else p0.lerp(p1, t / 0.25)
        f_len = span * (0.68 - t * 0.12) * (0.85 + 0.25 * math.sin(t * math.pi))
        tip = root + Vector((
            side * f_len * (0.78 - t * 0.22),
            sweep_back * (0.55 + t * 0.45),
            height * (0.20 - t * 0.72),
        ))
        mid = root.lerp(tip, 0.5) + Vector((0, 0.04, 0.03))
        add_tube_path(
            f"{name}_pf{i}",
            [root, mid, tip],
            [0.032, 0.042, 0.008],
            sides=6,
            m=primary_m,
            smooth=False,
            squash=(1.0, 0.28),
        )
    # Upper covert shorter accent feathers (4)
    for i in range(4):
        t = i / 3.0
        root = p0.lerp(p1, 0.3 + t * 0.7)
        tip = root + Vector((side * span * 0.34, sweep_back * 0.45, height * (0.06 - t * 0.35)))
        add_tube_path(
            f"{name}_cf{i}",
            [root, tip],
            [0.028, 0.009],
            sides=5,
            m=accent_m or primary_m,
            smooth=False,
            squash=(1.0, 0.30),
        )


def add_razor_wing(name, side=1, span=0.80, height=0.62, loc=(0, 0.17, 0.62), blade_m=None, glow_m=None, count=5, sweep_back=0.34):
    """
    Fan of sharp beveled metallic razor-blade wings for Serafim das Asas de Navalha.
    Strictly behind back (+Y) and sweeping OUT & BACK (+Y).
    """
    bx, by, bz = loc
    p_hub = Vector((bx + side * 0.09, by, bz))
    add_sphere(f"{name}_hub", r=0.055, segs=8, rings=6, loc=p_hub, m=glow_m or blade_m)
    for i in range(count):
        t = i / max(1, count - 1)
        b_len = span * (0.95 - abs(t - 0.3) * 0.35)
        tip = p_hub + Vector((
            side * b_len * (0.85 - t * 0.18),
            sweep_back * (0.40 + t * 0.50),
            height * (0.58 - t * 1.05),
        ))
        mid = p_hub.lerp(tip, 0.65)
        add_tube_path(
            f"{name}_rb{i}",
            [p_hub, mid, tip],
            [0.024, 0.044, 0.004],
            sides=4,
            m=blade_m if i % 2 == 0 else (glow_m or blade_m),
            smooth=False,
            squash=(1.0, 0.22),
        )


def add_gear(name, r_outer=0.18, r_inner=0.06, thickness=0.04, teeth=10, loc=(0, 0, 0), rot=(0, 0, 0), m=None):
    """Sculpted toothed clockwork gear wheel."""
    add_cylinder(f"{name}_disc", r1=r_outer * 0.82, r2=r_outer * 0.82, depth=thickness, verts=teeth * 2, loc=loc, rot=rot, m=m, smooth=False)
    add_torus(f"{name}_rim", major_r=r_outer * 0.72, minor_r=thickness * 0.35, major_segs=16, minor_segs=6, loc=loc, rot=rot, m=m)
    rot_m = Euler(rot, "XYZ").to_matrix()
    center = Vector(loc)
    for i in range(teeth):
        a = (2.0 * math.pi * i) / teeth
        local_pos = Vector((math.cos(a) * r_outer * 0.92, math.sin(a) * r_outer * 0.92, 0.0))
        world_pos = center + (rot_m @ local_pos)
        tooth_rot = (rot_m @ Euler((0, 0, a), "XYZ").to_matrix()).to_euler("XYZ")
        add_box(f"{name}_t{i}", size=(r_outer * 0.24, r_outer * 0.18, thickness * 0.95), loc=world_pos, rot=tooth_rot, m=m, bevel=0.004)


def add_shield(name, style="heater", w=0.30, h=0.44, loc=(0, 0, 0), rot=(0, 0, 0), m_body=None, m_rim=None, m_emblem=None):
    """Stylized RPG shield (heater, round, tower, spiked)."""
    if style == "round":
        add_cylinder(f"{name}_b", r1=w * 0.56, r2=w * 0.56, depth=0.045, verts=14, loc=loc, rot=(rot[0] + math.pi / 2, rot[1], rot[2]), m=m_body, bevel=0.008, smooth=False)
        add_torus(f"{name}_r", major_r=w * 0.55, minor_r=0.022, major_segs=16, loc=loc, rot=(rot[0] + math.pi / 2, rot[1], rot[2]), m=m_rim)
        if m_emblem:
            add_sphere(f"{name}_boss", r=w * 0.18, segs=8, rings=6, scale=(1, 0.45, 1), loc=(loc[0], loc[1] - 0.03, loc[2]), m=m_emblem)
    elif style == "tower":
        add_box(f"{name}_b", size=(w * 1.1, 0.055, h * 1.25), loc=loc, rot=rot, m=m_body, bevel=0.018)
        add_box(f"{name}_r", size=(w * 1.16, 0.04, h * 0.14), loc=(loc[0], loc[1], loc[2] + h * 0.52), rot=rot, m=m_rim, bevel=0.008)
        add_box(f"{name}_r2", size=(w * 1.16, 0.04, h * 0.14), loc=(loc[0], loc[1], loc[2] - h * 0.52), rot=rot, m=m_rim, bevel=0.008)
        if m_emblem:
            add_box(f"{name}_emb", size=(w * 0.30, 0.075, h * 0.65), loc=loc, rot=rot, m=m_emblem, bevel=0.01)
    else:  # heater
        add_box(f"{name}_top", size=(w, 0.055, h * 0.65), loc=(loc[0], loc[1], loc[2] + h * 0.12), rot=rot, m=m_body, bevel=0.018)
        add_cone(f"{name}_bot", r=w * 0.52, depth=h * 0.55, verts=4, loc=(loc[0], loc[1], loc[2] - h * 0.28), rot=(math.pi, 0, math.pi / 4 + rot[2]), m=m_body)
        if m_emblem:
            add_box(f"{name}_v", size=(w * 0.22, 0.072, h * 0.55), loc=loc, rot=rot, m=m_emblem, bevel=0.008)
            add_box(f"{name}_h", size=(w * 0.65, 0.072, h * 0.16), loc=(loc[0], loc[1], loc[2] + h * 0.08), rot=rot, m=m_emblem, bevel=0.008)


def add_drake_head(name, loc=(0, -0.45, 0.78), scale=1.0, m_main=None, m_sec=None, m_acc=None, m_glow=None, jaw_open=0.22):
    """Sculpted horned dragon/drake skull facing -Y with snout, fangs, brow ridges and swept horns."""
    hx, hy, hz = loc
    s = scale
    # Cranium
    add_box(f"{name}_cran", size=(0.24 * s, 0.24 * s, 0.18 * s), loc=(hx, hy + 0.04 * s, hz + 0.02 * s), m=m_main, bevel=0.04 * s)
    # Tapered upper snout pointing -Y
    add_box(f"{name}_snout", size=(0.18 * s, 0.28 * s, 0.11 * s), loc=(hx, hy - 0.16 * s, hz + 0.02 * s), rot=(0.06, 0, 0), m=m_main, bevel=0.028 * s)
    # Snout ridge & nostrils
    add_box(f"{name}_ridge", size=(0.06 * s, 0.24 * s, 0.04 * s), loc=(hx, hy - 0.14 * s, hz + 0.08 * s), m=m_acc, bevel=0.01 * s)
    for sx in (-1, 1):
        add_sphere(f"{name}_nost_{sx}", r=0.02 * s, segs=6, rings=4, loc=(hx + sx * 0.055 * s, hy - 0.28 * s, hz + 0.04 * s), m=m_glow)
        # Fierce brow ridge + glowing dragon eye
        add_box(f"{name}_brow_{sx}", size=(0.06 * s, 0.11 * s, 0.035 * s), loc=(hx + sx * 0.10 * s, hy - 0.04 * s, hz + 0.08 * s), rot=(0.15, 0, sx * -0.2), m=m_sec, bevel=0.008 * s)
        add_sphere(f"{name}_eye_{sx}", r=0.032 * s, segs=8, rings=6, loc=(hx + sx * 0.105 * s, hy - 0.06 * s, hz + 0.04 * s), m=m_glow)
        # Swept-back twin dragon horns (+Y)
        add_tube_path(
            f"{name}_horn_{sx}",
            [
                (hx + sx * 0.08 * s, hy + 0.06 * s, hz + 0.09 * s),
                (hx + sx * 0.17 * s, hy + 0.22 * s, hz + 0.20 * s),
                (hx + sx * 0.22 * s, hy + 0.40 * s, hz + 0.26 * s),
            ],
            [0.040 * s, 0.026 * s, 0.007 * s],
            sides=7,
            m=m_acc,
        )
        # Cheek spike
        add_cone(f"{name}_chk_{sx}", r=0.026 * s, depth=0.14 * s, verts=5, loc=(hx + sx * 0.13 * s, hy + 0.06 * s, hz - 0.02 * s), rot=(-1.35, 0, sx * -0.45), m=m_acc)
        # Upper fangs
        add_cone(f"{name}_ufang_{sx}", r=0.016 * s, depth=0.065 * s, verts=4, loc=(hx + sx * 0.055 * s, hy - 0.24 * s, hz - 0.04 * s), rot=(math.pi, 0, 0), m=m_acc)
    # Hinged lower jaw
    add_box(f"{name}_jaw", size=(0.16 * s, 0.25 * s, 0.07 * s), loc=(hx, hy - 0.14 * s, hz - 0.07 * s), rot=(-jaw_open, 0, 0), m=m_sec, bevel=0.02 * s)
    # Glowing molten mouth interior
    add_sphere(f"{name}_maw", r=0.075 * s, segs=8, rings=6, scale=(1.0, 1.3, 0.55), loc=(hx, hy - 0.12 * s, hz - 0.02 * s), m=m_glow)


def finalize_and_export(filepath, target_height=1.05, anchor_z=0.0, max_width_ratio=1.55):
    """
    Normalizes all scene meshes cleanly: centers on X/Y, anchors lowest Z to anchor_z,
    scales height to target_height (clamping extreme horizontal sprawl), and exports .glb.
    """
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError(f"No meshes to export for {filepath}")

    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            min_v.x = min(min_v.x, wc.x)
            min_v.y = min(min_v.y, wc.y)
            min_v.z = min(min_v.z, wc.z)
            max_v.x = max(max_v.x, wc.x)
            max_v.y = max(max_v.y, wc.y)
            max_v.z = max(max_v.z, wc.z)

    h = max(0.001, max_v.z - min_v.z)
    w = max(0.001, max(max_v.x - min_v.x, max_v.y - min_v.y))
    scale = min(target_height / h, (target_height * max_width_ratio) / w)
    cx = (min_v.x + max_v.x) * 0.5
    cy = (min_v.y + max_v.y) * 0.5
    cz = min_v.z

    for o in meshes:
        o.location = Vector((
            (o.location.x - cx) * scale,
            (o.location.y - cy) * scale,
            (o.location.z - cz) * scale + anchor_z,
        ))
        o.scale = o.scale * scale

    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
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
    size = os.path.getsize(filepath)
    print(f"[GLB] {os.path.basename(filepath):32s} {size:7,d} bytes")
    return size
