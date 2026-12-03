"""
Custom High-Craft Faceted Low-Poly Sculpt: Devorador das Profundezas (devourer_boss.glb)
Crafted directly from the user's reference concept art (Image 2):
- Colossal faceted flat-shaded abyssal sandworm coiled on the ground and arching high into a lunging strike
- Accordion-segmented dark obsidian body rings alternating with bold saturated royal-purple stripe bands
- Massive hollow gaping circular maw with bright glowing electric-purple faceted rim
- Deep recessed cavernous plum/dark-magenta throat tunnel inside the open mouth
- Double staggered rings of fierce faceted BONE-WHITE triangular fangs curving inward
- Chunky glowing purple crystal spikes jutting along the dorsal crest and flanks
- Joined into a clean single multi-material flat-shaded GLB (~55-80 KB, <2k tris).
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "devourer_boss.glb"))
PREVIEW_PNG = r"C:\Users\Aluno\.gemini\antigravity\brain\e6cdfd24-1096-4c35-9d5e-1452eaa61e2a\scratch\preview_devourer.png"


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


def catmull_rom(pts, samples_per_seg=4):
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


def link_flat(name, bm, mats):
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
    return obj


def add_fang(bm, base_pos, fwd_dir, in_dir, length=0.22, base_w=0.065, base_h=0.075, bend=0.075,
             base_mi=5, tip_mi=4):
    """Chunky curved faceted bone-white triangular tooth jutting from the circular maw."""
    f = Vector(fwd_dir).normalized()
    inn = Vector(in_dir).normalized()
    side = f.cross(inn)
    if side.length < 1e-4:
        side = f.cross(Vector((0, 0, 1)))
    side.normalize()
    inn = side.cross(f).normalized()
    bp = Vector(base_pos)

    # 4-sided base embedded cleanly into the maw rim
    b0 = bm.verts.new(bp + inn * (base_h * 0.55) - f * 0.03)
    b1 = bm.verts.new(bp + side * (base_w * 0.55) - f * 0.03)
    b2 = bm.verts.new(bp - inn * (base_h * 0.55) - f * 0.03)
    b3 = bm.verts.new(bp - side * (base_w * 0.55) - f * 0.03)

    # Mid-tooth taper curving inward toward center of maw
    mc = bp + f * (length * 0.52) + inn * (bend * 0.38)
    m0 = bm.verts.new(mc + inn * (base_h * 0.28))
    m1 = bm.verts.new(mc + side * (base_w * 0.28))
    m2 = bm.verts.new(mc - inn * (base_h * 0.28))
    m3 = bm.verts.new(mc - side * (base_w * 0.28))

    tip = bm.verts.new(bp + f * length + inn * bend)

    br = [b0, b1, b2, b3]
    mr = [m0, m1, m2, m3]
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((br[s], br[sn], mr[sn], mr[s])).material_index = base_mi
        bm.faces.new((mr[s], mr[sn], tip)).material_index = tip_mi


def add_crystal_spike(bm, base_pos, out_dir, sweep_dir, length=0.22, base_w=0.14, base_th=0.11,
                      sweep=0.06, base_mi=2, tip_mi=3):
    """Chunky faceted glowing purple crystal pyramid jutting out of the worm's armored back."""
    o = Vector(out_dir).normalized()
    sw = Vector(sweep_dir).normalized()
    side = o.cross(sw)
    if side.length < 1e-4:
        side = o.cross(Vector((1, 0, 0)))
    side.normalize()
    sw = side.cross(o).normalized()
    bp = Vector(base_pos)

    # 4-sided chunky crystal base embedded into carapace
    b0 = bm.verts.new(bp - sw * (base_w * 0.55) - o * 0.04)
    b1 = bm.verts.new(bp + side * (base_th * 0.55) - o * 0.04)
    b2 = bm.verts.new(bp + sw * (base_w * 0.55) - o * 0.04)
    b3 = bm.verts.new(bp - side * (base_th * 0.55) - o * 0.04)

    mc = bp + o * (length * 0.45) + sw * (sweep * 0.45)
    m0 = bm.verts.new(mc - sw * (base_w * 0.30))
    m1 = bm.verts.new(mc + side * (base_th * 0.30))
    m2 = bm.verts.new(mc + sw * (base_w * 0.30))
    m3 = bm.verts.new(mc - side * (base_th * 0.30))

    tip = bm.verts.new(bp + o * length + sw * sweep)

    br = [b0, b1, b2, b3]
    mr = [m0, m1, m2, m3]
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((br[s], br[sn], mr[sn], mr[s])).material_index = base_mi
        bm.faces.new((mr[s], mr[sn], tip)).material_index = tip_mi


def build_devourer():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Rich Saturated Faceted Palette matching Reference Image 2!
    m_dark = make_mat("dev_dark", 0x251e3a, roughness=0.55, metallic=0.14)             # 0: dark obsidian rings
    m_dark_d = make_mat("dev_dark_d", 0x171128, roughness=0.62, metallic=0.16)         # 1: shadow obsidian facets
    m_band = make_mat("dev_band", 0x3b1272, roughness=0.46, metallic=0.14,
                      emission_hex=0x441088, emission_strength=0.16)                   # 2: deep moody violet body bands
    m_rim = make_mat("dev_rim", 0x6f12e6, roughness=0.24, metallic=0.12,
                     emission_hex=0x7814f0, emission_strength=0.46)                    # 3: saturated glowing purple maw rim & crystal tips
    m_fang = make_mat("dev_fang", 0xeae2f0, roughness=0.36, metallic=0.05)             # 4: bright ivory/bone faceted fangs!
    m_fang_b = make_mat("dev_fang_b", 0xb8aec4, roughness=0.44, metallic=0.05)         # 5: shadowed bone fang base
    m_throat = make_mat("dev_throat", 0x581456, roughness=0.62, metallic=0.04,
                        emission_hex=0x521050, emission_strength=0.24)                 # 6: fleshy magenta-plum inner mouth
    m_gullet = make_mat("dev_gullet", 0x16041a, roughness=0.82, metallic=0.0)          # 7: deep dark abyssal throat core
    mats = [m_dark, m_dark_d, m_band, m_rim, m_fang, m_fang_b, m_throat, m_gullet]

    # =========================================================================
    # 1. SEGMENTED COILED + ARCHED LUNGING SANDWORM BODY
    # =========================================================================
    # Convention: -Y = FRONT (+Z in Three.js), +X = RIGHT (tail coils back-right, head lunges forward -Y!)
    ctrl_pts = [
        # Tail coiled back-right along the ground
        ( 0.72,  0.58, 0.14),
        ( 0.90,  0.26, 0.16),
        ( 0.62, -0.02, 0.18),
        ( 0.18,  0.04, 0.19),
        (-0.26,  0.00, 0.21),
        (-0.42, -0.20, 0.26),
        # Tight muscular upward S-arch rising high!
        (-0.18, -0.02, 0.48),
        ( 0.04,  0.14, 0.76),
        ( 0.02,  0.02, 1.00),
        # Thick upper head curving cleanly FORWARD (-Y) into massive gaping maw!
        ( 0.00, -0.26, 1.06),
        ( 0.00, -0.58, 1.00),
    ]
    ctrl_r = [
        0.10, 0.17, 0.21, 0.23, 0.24, 0.25,
        0.26, 0.28, 0.30,
        0.33, 0.35,
    ]

    samples = 4
    raw_pts = catmull_rom(ctrl_pts, samples_per_seg=samples)
    raw_r = []
    for i in range(len(ctrl_r) - 1):
        for s in range(samples):
            t = s / float(samples)
            raw_r.append(ctrl_r[i] * (1.0 - t) + ctrl_r[i + 1] * t)
    raw_r.append(ctrl_r[-1])

    n_rings = len(raw_pts)
    n_sides = 12
    rng = random.Random(42)

    bm = bmesh.new()
    rings = []
    frames = []

    # Parallel-transport framing so cross-sections never twist or pinch!
    prev_up = Vector((0, 0, 1))
    for i in range(n_rings):
        p = raw_pts[i]
        r_base = raw_r[i]
        if i == 0:
            tang = (raw_pts[1] - raw_pts[0]).normalized()
        elif i == n_rings - 1:
            tang = (raw_pts[-1] - raw_pts[-2]).normalized()
        else:
            tang = (raw_pts[i + 1] - raw_pts[i - 1]).normalized()

        # Project prev_up perpendicular to tang for smooth twist-free frame
        up = prev_up - tang * prev_up.dot(tang)
        if up.length < 1e-4:
            up = Vector((0, 0, 1)) if abs(tang.z) < 0.9 else Vector((0, 1, 0))
            up = up - tang * up.dot(tang)
        up.normalize()
        prev_up = up
        side = tang.cross(up).normalized()

        # Accordion segmented rib modulation (every 3 rings: bulging dark armor vs recessed violet band!)
        seg_phase = i % 3
        if i == n_rings - 1:
            r_mod = 1.02  # tapered organic lip edge (NOT flat pipe flange!)
        elif i == n_rings - 2:
            r_mod = 1.07  # muscular armored jaw ridge right behind the lip
        elif seg_phase == 0:
            r_mod = 1.07  # bulging armored carapace ring
        elif seg_phase == 1:
            r_mod = 1.02
        else:
            r_mod = 0.94  # cinched royal-purple segmented groove!

        r = r_base * r_mod
        frames.append((p, tang, side, up, r))

        rv = []
        for k in range(n_sides):
            ang = 2.0 * math.pi * k / n_sides
            jit = 1.0 + (rng.uniform(-0.035, 0.035) if i < n_rings - 2 else 0.0)
            vp = p + side * (math.cos(ang) * r * jit) + up * (math.sin(ang) * r * jit)
            # Rest coiled lower body naturally on floor without clipping below Z=0
            if i < int(n_rings * 0.58) and vp.z < 0.01:
                vp.z = 0.01
            rv.append(bm.verts.new(vp))
        rings.append(rv)

    # Connect exterior body rings with iconic alternating dark obsidian & glowing purple stripe bands!
    for i in range(n_rings - 1):
        ra, rb = rings[i], rings[i + 1]
        is_rim = (i == n_rings - 2)
        is_purple_band = (i % 3 == 2) and (i < n_rings - 3)
        for s in range(n_sides):
            sn = (s + 1) % n_sides
            if is_rim:
                mi = 3  # bright glowing electric-purple maw lip rim!
            elif is_purple_band:
                mi = 2  # bold royal-purple circumferential stripe!
            else:
                mi = 1 if (i + s) % 3 == 0 else 0
            if (i + s) % 2 == 0:
                f1 = bm.faces.new((ra[s], ra[sn], rb[sn]))
                f2 = bm.faces.new((ra[s], rb[sn], rb[s]))
            else:
                f1 = bm.faces.new((ra[s], ra[sn], rb[s]))
                f2 = bm.faces.new((ra[sn], rb[sn], rb[s]))
            f1.material_index = mi
            f2.material_index = mi

    # Cap tapered tail end cleanly
    p0, t0, s0, u0, r0 = frames[0]
    v_tail_tip = bm.verts.new(p0 - t0 * 0.14)
    for s in range(n_sides):
        sn = (s + 1) % n_sides
        bm.faces.new((rings[0][sn], rings[0][s], v_tail_tip)).material_index = 0

    # =========================================================================
    # 2. MASSIVE HOLLOW GAPING CIRCULAR MAW & DEEP CAVERNOUS THROAT!
    # =========================================================================
    pm, tm, sm, um, rm = frames[-1]
    # Build receding inner lip & cavernous gullet rings turning INWARD along -tm!
    gullet_specs = [
        # (offset along tm, radius_ratio, mat_idx)
        ( 0.03, 0.90, 3),   # thick glowing purple inner lip edge
        (-0.08, 0.78, 6),   # outer magenta-plum mouth wall
        (-0.24, 0.64, 6),   # mid cavernous gullet
        (-0.42, 0.46, 7),   # deep dark throat
        (-0.58, 0.24, 7),   # abyssal core
    ]
    prev_ring = rings[-1]
    for depth_off, r_rat, g_mi in gullet_specs:
        gc = pm + tm * depth_off
        gr = rm * r_rat
        g_ring = []
        for k in range(n_sides):
            ang = 2.0 * math.pi * k / n_sides
            jit = 1.0 + rng.uniform(-0.04, 0.04)
            g_ring.append(bm.verts.new(gc + sm * (math.cos(ang) * gr * jit) + um * (math.sin(ang) * gr * jit)))
        for s in range(n_sides):
            sn = (s + 1) % n_sides
            # Wind inward-facing normals so the hollow throat is visible from outside!
            bm.faces.new((prev_ring[s], prev_ring[sn], g_ring[sn], g_ring[s])).material_index = g_mi
        prev_ring = g_ring

    # Cap deep abyssal throat core
    v_throat_end = bm.verts.new(pm - tm * 0.66)
    for s in range(n_sides):
        sn = (s + 1) % n_sides
        bm.faces.new((prev_ring[s], prev_ring[sn], v_throat_end)).material_index = 7

    # =========================================================================
    # 3. DOUBLE RINGS OF FIERCE CURVED BONE-WHITE TRIANGULAR FANGS!
    # =========================================================================
    # Outer Ring: 12 huge menacing bone-white teeth curving sharply INWARD around the circular maw!
    n_outer_fangs = 12
    for k in range(n_outer_fangs):
        ang = (2.0 * math.pi * k) / n_outer_fangs + 0.14
        radial = (sm * math.cos(ang) + um * math.sin(ang)).normalized()
        inward = -radial
        size_var = 1.0 + 0.24 * math.sin(k * 2.3)
        fang_base = pm + radial * (rm * 0.86) + tm * 0.015
        add_fang(
            bm,
            base_pos=fang_base,
            fwd_dir=(tm * 0.96 + inward * 0.08).normalized(),
            in_dir=inward,
            length=0.23 * size_var,
            base_w=0.082,
            base_h=0.090,
            bend=0.048 * size_var,
            base_mi=5,
            tip_mi=4,
        )

    # Inner Recessed Ring: 10 secondary bone-white fangs deeper inside the wide-open hollow mouth!
    n_inner_fangs = 10
    for k in range(n_inner_fangs):
        ang = (2.0 * math.pi * (k + 0.5)) / n_inner_fangs
        radial = (sm * math.cos(ang) + um * math.sin(ang)).normalized()
        inward = -radial
        fang_base = pm - tm * 0.16 + radial * (rm * 0.72)
        add_fang(
            bm,
            base_pos=fang_base,
            fwd_dir=(tm * 0.84 + inward * 0.34).normalized(),
            in_dir=inward,
            length=0.145,
            base_w=0.058,
            base_h=0.066,
            bend=0.042,
            base_mi=5,
            tip_mi=4,
        )

    # =========================================================================
    # 4. CHUNKY GLOWING PURPLE CRYSTAL SPIKES ALONG DORSAL CREST & FLANKS!
    # =========================================================================
    dorsal_indices = [3, 7, 11, 16, 20, 24, 28, 32, 35, 37]
    for idx in dorsal_indices:
        if idx >= n_rings - 2:
            continue
        p, tang, side, up, r = frames[idx]
        if idx >= 22:
            out_v = (up * 0.78 + Vector((0, 0.35, 0.55)).normalized() * 0.42).normalized()
            sp_len = 0.31 if idx >= 30 else 0.23
        else:
            out_v = (Vector((0, 0, 1)) * 0.85 + side * (0.25 if idx % 2 == 0 else -0.25)).normalized()
            sp_len = 0.18
        add_crystal_spike(
            bm,
            base_pos=p + out_v * (r * 0.82),
            out_dir=out_v,
            sweep_dir=-tang,
            length=sp_len,
            base_w=0.17,
            base_th=0.13,
            sweep=0.09,
            base_mi=2,
            tip_mi=3,
        )

    # Lateral chunky purple crystal spikes jutting from upper-left & upper-right flanks!
    flank_specs = [
        (34,  1, 0.19), (34, -1, 0.19),
        (29,  1, 0.16), (29, -1, 0.16),
        (22, -1, 0.17), (18, -1, 0.16),
        (14, -1, 0.15), ( 9,  1, 0.14),
    ]
    for idx, sgn, sp_len in flank_specs:
        if idx >= n_rings - 2:
            continue
        p, tang, side, up, r = frames[idx]
        out_v = (side * (sgn * 0.86) + up * 0.38).normalized()
        add_crystal_spike(
            bm,
            base_pos=p + out_v * (r * 0.85),
            out_dir=out_v,
            sweep_dir=-tang,
            length=sp_len,
            base_w=0.13,
            base_th=0.10,
            sweep=0.04,
            base_mi=2,
            tip_mi=3,
        )

    worm = link_flat("devourer_boss", bm, mats)

    # =========================================================================
    # 5. NORMALIZE & EXPORT COMPACT SINGLE-MESH .GLB
    # =========================================================================
    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in worm.bound_box:
        w = worm.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.40 / h
    cx, cy, cz = (mn.x + mx.x) * 0.5, (mn.y + mx.y) * 0.5, mn.z
    worm.location = Vector((-cx * scale, -cy * scale, -cz * scale))
    worm.scale = worm.scale * scale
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
    print(f"[DEVOURER GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes)")

    # =========================================================================
    # 6. RENDER EEVEE PREVIEW MATCHING REFERENCE 3/4 VIEW
    # =========================================================================
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 800
    scene.render.resolution_y = 520
    scene.render.filepath = PREVIEW_PNG

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.018, 0.032, 1.0)
        bg.inputs["Strength"].default_value = 0.75

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.2, 2.6), 170, (0.95, 0.92, 1.0), (0.85, 0.0, -0.50))
    add_light("rim", "AREA", (2.6, 1.6, 2.4), 140, (0.72, 0.40, 1.0), (1.0, 0.0, 2.4))
    add_light("fill", "POINT", (2.4, -2.2, 1.1), 65, (0.72, 0.70, 0.96))

    # Front-right 3/4 view so head/maw faces left-front and coiled body stretches right, matching Image 2!
    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("Cam", cam_d)
    cam.location = Vector((2.60, -2.10, 1.35))
    direction = Vector((-0.05, 0.0, 0.62)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam

    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW DEVOURER] Rendered {PREVIEW_PNG}")


if __name__ == "__main__":
    build_devourer()
