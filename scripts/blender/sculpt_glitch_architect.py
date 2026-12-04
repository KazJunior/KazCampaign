"""
Custom High-Craft Faceted Low-Poly Sculpt: Núcleo Null-0, Arquiteto da Falha (glitch_architect_boss.glb)
Crafted in the same faceted low-poly boss aesthetic as Astaroth, Leviatã, Fantasma, Verme Cósmico & Kage:
- Grounded Hexagonal/Octagonal Null-Zone Circuit Pedestal Seal with rising Dead-Pixel glitch cubes
- Towering Fractured Obsidian Octahedron Mainframe Core split into hovering armored shell petals
- Blazing Kernel-Panic Crimson-Magenta Core & Hexagonal Cyan Wireframe Aperture framing the All-Seeing Slitted Eye
- Twin Intersecting Faceted Neon Gyroscope Rings (Cyber Cyan + Kernel Crimson-Magenta) with cardinal data-nodes
- 4 Towering Floating Obsidian Server-Monolith Pylons arrayed like cyber-angel wings with Cyan, Crimson & BSOD-Blue LED bands
- Sovereign Floating Broken Data-Spire Crown hovering above the apex
- Single joined multi-material flat-shaded GLB (~115-165 KB, ~1.9k tris).

Orientation convention:
  -Y = FRONT (faces +Z camera in Three.js after export_yup=True)
  +Y = BACK
  +Z = UP    (grounded cleanly at Z = 0.0)
  +X = Character's LEFT (viewer's right from front)
  -X = Character's RIGHT (viewer's left from front)
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "glitch_architect_boss.glb"))
PREVIEW_DIR = os.environ.get(
    "BOSS_PREVIEW_DIR",
    r"C:\Users\RKHJ\.gemini\antigravity\brain\806c3324-4111-4a4d-adf2-0f93bc09c8dd\scratch",
)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.38, metallic=0.60, emission_hex=None, emission_strength=0.0):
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


def add_plate_shard(name, base_l, base_r, tip, thickness_dir, thick=0.035, mats=None, mi=0, mid_bulge=0.020):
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


def add_faceted_ring(name, center, major_r, minor_r, segs=12, rot=(0, 0, 0), mats=None, mi=0):
    bm = bmesh.new()
    R = Euler(rot, "XYZ").to_matrix()
    c = Vector(center)
    rings = []
    for i in range(segs):
        th = (2.0 * math.pi * i) / segs
        ct, st = math.cos(th), math.sin(th)
        ring = []
        for j in range(4):
            ph = (2.0 * math.pi * j) / 4.0
            cp, sp = math.cos(ph), math.sin(ph)
            p_loc = Vector(((major_r + minor_r * cp) * ct, (major_r + minor_r * cp) * st, minor_r * sp))
            ring.append(bm.verts.new(c + R @ p_loc))
        rings.append(ring)
    for i in range(segs):
        ra, rb = rings[i], rings[(i + 1) % segs]
        for j in range(4):
            jn = (j + 1) % 4
            bm.faces.new((ra[j], rb[j], rb[jn], ra[jn])).material_index = mi
    return link_flat(name, bm, mats, mi)


def add_beveled_block(name, center, sx, sy, sz, rot=(0, 0, 0), bevel=0.014, mats=None, mi=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
    R = Euler(rot, "XYZ").to_matrix()
    c = Vector(center)
    for v in bm.verts:
        v.co = c + R @ v.co
    for f in bm.faces:
        f.material_index = mi
    return link_flat(name, bm, mats, mi)


def add_server_monolith(name, center, rot_euler, height, width, mats, led_mi=4):
    """Towering floating cyber-obsidian server monolith pylon with glowing LED status bands."""
    c = Vector(center)
    R = Euler(rot_euler, "XYZ").to_matrix()
    # Main beveled obsidian chassis
    add_beveled_block(f"{name}_body", c, width, width * 0.72, height, rot=rot_euler, bevel=0.016, mats=mats, mi=0)
    # Tapered top & bottom cyber-crystal end-caps
    add_diamond_gem(f"{name}_top", c + R @ Vector((0, 0,  height * 0.54)), R @ Vector((1, 0, 0)), R @ Vector((0, -1, 0)), R @ Vector((0, 0, 1)), width * 0.44, width * 0.34, height * 0.16, mats, 1)
    add_diamond_gem(f"{name}_bot", c + R @ Vector((0, 0, -height * 0.54)), R @ Vector((1, 0, 0)), R @ Vector((0, -1, 0)), R @ Vector((0, 0, 1)), width * 0.40, width * 0.30, height * 0.14, mats, 1)
    # 3 Glowing Horizontal Data-Bus LED Bands wrapping around the server pylon!
    for li, lz in enumerate((-0.26, 0.02, 0.28)):
        mi = 7 if li == 1 else led_mi
        add_beveled_block(
            f"{name}_led_{li}",
            c + R @ Vector((0, 0, height * lz)),
            width * 1.12, width * 0.84, 0.036,
            rot=rot_euler, bevel=0.004, mats=mats, mi=mi,
        )


def build_glitch_architect():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # NUCLEO NULL-0 CYBER-DEITY PALETTE (Obsidian + Cyber Cyan #06B6D4 + Kernel Red #F43F5E + BSOD Blue!)
    # =========================================================================
    m_obs     = make_mat("ga_obs",     0x0d1326, roughness=0.32, metallic=0.72)   # 0: dark cyber-obsidian mainframe hull
    m_steel   = make_mat("ga_steel",   0x283858, roughness=0.26, metallic=0.82)   # 1: machined titanium bevel plates
    m_void    = make_mat("ga_void",    0x04060e, roughness=0.65, metallic=0.35)   # 2: pitch-black null-void pupil & recess
    m_cyan    = make_mat("ga_cyan",    0x0088b8, roughness=0.18, metallic=0.14,
                         emission_hex=0x06b6d4, emission_strength=0.72)           # 3: electric kernel cyan (#06B6D4)
    m_cyan_hi = make_mat("ga_cyan_hi", 0x18d2f5, roughness=0.12, metallic=0.08,
                         emission_hex=0x22e0ff, emission_strength=1.08)           # 4: blazing cyan wireframe gyroscopes & aperture
    m_red     = make_mat("ga_red",     0xc81040, roughness=0.18, metallic=0.14,
                         emission_hex=0xe11d48, emission_strength=0.76)           # 5: fatal kernel-panic crimson-magenta (#F43F5E)
    m_red_hi  = make_mat("ga_red_hi",  0xf42258, roughness=0.12, metallic=0.08,
                         emission_hex=0xff2a5f, emission_strength=1.18)           # 6: blazing All-Seeing Null-0 Core Eye!
    m_bsod    = make_mat("ga_bsod",    0x1d4ed8, roughness=0.22, metallic=0.14,
                         emission_hex=0x2563eb, emission_strength=0.68)           # 7: BSOD Kernel-Panic electric blue LED accent!
    mats = [m_obs, m_steel, m_void, m_cyan, m_cyan_hi, m_red, m_red_hi, m_bsod]

    # =========================================================================
    # 1. GROUNDED NULL-ZONE CIRCUIT SEAL & RISING DEAD-PIXEL CUBES (Z = 0.0..0.04)
    # =========================================================================
    add_faceted_ring("null_seal_outer", (0, 0, 0.025), major_r=0.56, minor_r=0.026, segs=8, mats=mats, mi=1)
    add_faceted_ring("null_seal_cyan",  (0, 0, 0.028), major_r=0.44, minor_r=0.018, segs=8, mats=mats, mi=4)
    add_faceted_ring("null_seal_red",   (0, 0, 0.028), major_r=0.26, minor_r=0.016, segs=6, mats=mats, mi=5)
    # 6 Cascading Floating "Dead-Pixel" Error Cubes levitating up from the Null-Zone!
    for i in range(6):
        a = (2.0 * math.pi * i) / 6.0 + 0.25
        rad = 0.34 + (0.08 if i % 2 == 0 else -0.04)
        z = 0.14 + (i % 3) * 0.09
        sz = 0.095 if i % 2 == 0 else 0.072
        add_beveled_block(f"dead_px_{i}", (math.cos(a) * rad, math.sin(a) * rad, z), sz, sz, sz, rot=(0.4 * i, 0.3 * i, a), bevel=0.008, mats=mats, mi=0)
        add_beveled_block(f"dead_px_g_{i}", (math.cos(a) * rad, math.sin(a) * rad, z), sz * 1.12, sz * 1.12, sz * 0.26, rot=(0.4 * i, 0.3 * i, a), bevel=0.003, mats=mats, mi=6 if i % 2 == 0 else 4)

    # =========================================================================
    # 2. TOWERING FRACTURED OBSIDIAN OCTAHEDRON CORE & ALL-SEEING KERNEL EYE!
    # =========================================================================
    core_c = Vector((0.0, 0.0, 1.02))
    # Inner Blazing Kernel Singularity Core glowing inside the fractured shell!
    add_diamond_gem("kernel_singularity", core_c, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.26, 0.26, 0.42, mats, 6)
    add_beveled_block("kernel_inner_cube", core_c, 0.34, 0.34, 0.34, rot=(0.78, 0.62, 0.0), bevel=0.018, mats=mats, mi=5)

    # Fractured Hovering Obsidian Mainframe Shell (upper crown pyramid, lower inverted keel spire, 4 armored side petals!)
    # Upper floating obsidian pyramid cap (lifted slightly to reveal blazing energy seam!)
    add_diamond_gem("core_cap_top", core_c + Vector((0, 0,  0.34)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.32, 0.32, 0.34, mats, 0)
    # Lower inverted obsidian keel needle hovering cleanly above the Dead Pixels!
    add_diamond_gem("core_cap_bot", core_c + Vector((0, 0, -0.34)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.30, 0.30, 0.42, mats, 0)

    # 4 Hovering Armored Obsidian Corner-Petals cradling the glowing Kernel Core!
    for k in range(4):
        ang = (2.0 * math.pi * k) / 4.0 + math.pi * 0.25
        ca, sa = math.cos(ang), math.sin(ang)
        out_v = Vector((ca, sa, 0.0)).normalized()
        tan_v = Vector((-sa, ca, 0.0)).normalized()
        p_c = core_c + out_v * 0.32
        add_plate_shard(f"shell_petal_u_{k}", p_c - tan_v * 0.14 - Vector((0, 0, 0.14)), p_c + tan_v * 0.14 - Vector((0, 0, 0.14)), p_c + out_v * 0.06 + Vector((0, 0, 0.36)), out_v, 0.065, mats, 0, 0.036)
        add_plate_shard(f"shell_petal_d_{k}", p_c - tan_v * 0.13 + Vector((0, 0, 0.06)), p_c + tan_v * 0.13 + Vector((0, 0, 0.06)), p_c + out_v * 0.05 - Vector((0, 0, 0.38)), out_v, 0.060, mats, 1, 0.030)

    # ICONIC ALL-SEEING KERNEL-PANIC EYE ON FRONT (-Y)!
    eye_c = core_c + Vector((0.0, -0.32, 0.02))
    # Hexagonal Blazing Cyan Aperture Frame!
    add_faceted_ring("eye_aperture", eye_c, major_r=0.22, minor_r=0.028, segs=6, rot=(math.pi * 0.5, 0, 0), mats=mats, mi=4)
    # Inner Obsidian Iris Ring + Blazing Crimson Sclera + Razor Vertical Pitch-Black Null-Slit Pupil!
    add_diamond_gem("eye_glow_disc", eye_c + Vector((0, 0.01, 0)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.165, 0.055, 0.165, mats, 6)
    add_diamond_gem("eye_pupil_slit", eye_c + Vector((0, -0.048, 0)), (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.036, 0.028, 0.138, mats, 2)

    # Sovereign Floating Broken Data-Spire Crown hovering directly above the apex!
    crown_z = 1.72
    add_plate_shard("crown_center", (-0.06, 0.0, crown_z), (0.06, 0.0, crown_z), (0.0, 0.0, crown_z + 0.26), (0, -1, 0), 0.036, mats, 4, 0.016)
    for sx in (-1, 1):
        add_plate_shard(f"crown_side_{sx}", (sx * 0.12, 0.0, crown_z - 0.04), (sx * 0.20, 0.0, crown_z - 0.04), (sx * 0.26, 0.0, crown_z + 0.18), (0, -1, 0), 0.032, mats, 1, 0.014)

    # =========================================================================
    # 3. TWIN INTERSECTING FACETED NEON WIREFRAME GYROSCOPE RINGS!
    # =========================================================================
    add_faceted_ring("gyro_cyan", core_c, major_r=0.64, minor_r=0.026, segs=12, rot=( 0.58,  0.42, 0.0), mats=mats, mi=4)
    add_faceted_ring("gyro_red",  core_c, major_r=0.56, minor_r=0.024, segs=12, rot=(-0.62, -0.45, 0.0), mats=mats, mi=6)
    # 4 Cardinal Glowing Data-Nodes mounted on the outer cyan gyroscope!
    R_gc = Euler((0.58, 0.42, 0.0), "XYZ").to_matrix()
    for ni in range(4):
        a = ni * (math.pi * 0.5)
        np_loc = core_c + R_gc @ Vector((math.cos(a) * 0.64, math.sin(a) * 0.64, 0.0))
        add_diamond_gem(f"gyro_node_{ni}", np_loc, (1, 0, 0), (0, -1, 0), (0, 0, 1), 0.052, 0.052, 0.072, mats, 6 if ni % 2 == 0 else 7)

    # =========================================================================
    # 4. 4 TOWERING FLOATING OBSIDIAN SERVER-MONOLITH PYLONS (CYBER-ANGEL WINGS!)
    # =========================================================================
    monolith_specs = [
        # (center_xyz, rot_euler, height, width, led_mi)
        ((-0.66, 0.20, 1.18), ( 0.08, -0.22,  0.25), 0.88, 0.17, 4),   # upper-right cyan server wing
        (( 0.66, 0.20, 1.18), ( 0.08,  0.22, -0.25), 0.88, 0.17, 6),   # upper-left crimson server wing
        ((-0.86, 0.34, 0.72), (-0.10, -0.34,  0.40), 0.70, 0.15, 6),   # lower-right crimson server wing
        (( 0.86, 0.34, 0.72), (-0.10,  0.34, -0.40), 0.70, 0.15, 4),   # lower-left cyan server wing
    ]
    for mi, (mc, mrot, mh, mw, mled) in enumerate(monolith_specs):
        add_server_monolith(f"server_wing_{mi}", mc, mrot, mh, mw, mats, led_mi=mled)

    # =========================================================================
    # 5. JOIN, NORMALIZE & EXPORT COMPACT .GLB
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    hero.name = "glitch_architect_boss"

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in hero.bound_box:
        w = hero.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.66 / h
    cx, cy = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5
    hero.location = Vector((-cx * scale, -cy * scale, -mn.z * scale))
    hero.scale = hero.scale * scale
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
    tri_count = sum(len(p.vertices) - 2 for p in hero.data.polygons)
    print(f"[GLITCH ARCHITECT GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

    # =========================================================================
    # 6. RENDER MULTI-ANGLE EEVEE PREVIEWS
    # =========================================================================
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 800
    scene.render.resolution_y = 600

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.008, 0.012, 0.024, 1.0)
        bg.inputs["Strength"].default_value = 0.78

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.58, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.5, 2.8), 190, (0.90, 0.96, 1.0), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.5, 1.8, 2.6), 160, (1.0, 0.20, 0.45), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 80, (0.30, 0.85, 1.0))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_null0_front34.png", Vector((0.90, -3.45, 1.42)), Vector((0.0, 0.0, 0.82))),
        ("preview_null0_left34.png",  Vector((-2.15, -2.75, 1.40)), Vector((0.0, 0.0, 0.82))),
        ("preview_null0_back.png",    Vector((0.90,  3.40, 1.48)), Vector((0.0, 0.0, 0.82))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW NULL-0] Rendered {out_png}")


if __name__ == "__main__":
    build_glitch_architect()
