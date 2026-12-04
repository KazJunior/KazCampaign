"""
Custom High-Craft Faceted Low-Poly Sculpt: Verme Cósmico Devorador do Tempo (cosmic_time_worm_boss.glb)
Crafted in the same organic faceted low-poly boss aesthetic as Devorador, Leviatã & Fantasma do Tempo:
- Colossal coiled & high-lunging Cosmic Chrono-Worm erupting from a grounded Clockwork Gold & Crimson Temporal Rift Seal
- Accordion-segmented cosmic nebula-indigo carapace alternating with raised forged Clockwork Gold & glowing Crimson rift rings
- 3 Nested Tilted Brass & Temporal-Crimson Astrolabe / Ouroboros Rings orbiting the soaring mid-body
- Giant Cronos Clockwork Halo Crown hovering behind the lunging neck with 12 gilded hour-spikes
- Hollow gaping Cosmic Singularity Maw with receding glowing crimson throat & deep event-horizon gullet
- 4 Massive Articulated Gilded-Obsidian Outer Mandible Blades flaring around a ring of 12 curved crystalline ivory fangs
- Chunky glowing temporal-crimson crystal spikes jutting along the dorsal crest
- Single joined multi-material flat-shaded GLB (~110-165 KB, ~2.2k tris).

Orientation convention:
  -Y = FRONT (faces +Z camera in Three.js after export_yup=True)
  +Y = BACK
  +Z = UP    (grounded cleanly at Z = 0.0)
  +X = Character's LEFT (viewer's right from front)
  -X = Character's RIGHT (viewer's left from front)
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_GLB = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "models", "cosmic_time_worm_boss.glb"))
PREVIEW_DIR = os.environ.get(
    "BOSS_PREVIEW_DIR",
    r"C:\Users\RKHJ\.gemini\antigravity\brain\806c3324-4111-4a4d-adf2-0f93bc09c8dd\scratch",
)


def s2l(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def make_mat(name, hex_col, roughness=0.50, metallic=0.22, emission_hex=None, emission_strength=0.0):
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


def add_faceted_ring(name, center, major_r, minor_r, segs=18, rot=(0, 0, 0), mats=None, mi=0):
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


def add_plate_shard(name, base_l, base_r, tip, thickness_dir, thick=0.03, mats=None, mi=0, mid_bulge=0.016):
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


def add_fang_bm(bm, base_pos, fwd_dir, in_dir, length=0.18, base_w=0.06, base_h=0.068, bend=0.055, base_mi=6, tip_mi=6):
    f = Vector(fwd_dir).normalized()
    inn = Vector(in_dir).normalized()
    side = f.cross(inn)
    if side.length < 1e-4:
        side = f.cross(Vector((0, 0, 1)))
    side.normalize()
    inn = side.cross(f).normalized()
    bp = Vector(base_pos)
    b0 = bm.verts.new(bp + inn * (base_h * 0.55) - f * 0.03)
    b1 = bm.verts.new(bp + side * (base_w * 0.55) - f * 0.03)
    b2 = bm.verts.new(bp - inn * (base_h * 0.55) - f * 0.03)
    b3 = bm.verts.new(bp - side * (base_w * 0.55) - f * 0.03)
    mc = bp + f * (length * 0.52) + inn * (bend * 0.38)
    m0 = bm.verts.new(mc + inn * (base_h * 0.28))
    m1 = bm.verts.new(mc + side * (base_w * 0.28))
    m2 = bm.verts.new(mc - inn * (base_h * 0.28))
    m3 = bm.verts.new(mc - side * (base_w * 0.28))
    tip = bm.verts.new(bp + f * length + inn * bend)
    br, mr = [b0, b1, b2, b3], [m0, m1, m2, m3]
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((br[s], br[sn], mr[sn], mr[s])).material_index = base_mi
        bm.faces.new((mr[s], mr[sn], tip)).material_index = tip_mi


def add_mandible_bm(bm, base_pos, fwd_dir, out_dir, length=0.38, base_w=0.14, base_h=0.11, flare=0.16, hook_in=0.08,
                    armor_mi=2, edge_mi=4):
    """Massive articulated gilded-obsidian cosmic outer mandible flaring out then hooking inward!"""
    f = Vector(fwd_dir).normalized()
    out = Vector(out_dir).normalized()
    side = f.cross(out)
    if side.length < 1e-4:
        side = f.cross(Vector((0, 0, 1)))
    side.normalize()
    out = side.cross(f).normalized()
    bp = Vector(base_pos)

    # Ring 0: root embedded into maw rim
    r0 = [
        bm.verts.new(bp + out * (base_h * 0.55) - f * 0.04),
        bm.verts.new(bp + side * (base_w * 0.55) - f * 0.04),
        bm.verts.new(bp - out * (base_h * 0.55) - f * 0.04),
        bm.verts.new(bp - side * (base_w * 0.55) - f * 0.04),
    ]
    # Ring 1: wide menacing outward flare
    c1 = bp + f * (length * 0.48) + out * flare
    r1 = [
        bm.verts.new(c1 + out * (base_h * 0.40)),
        bm.verts.new(c1 + side * (base_w * 0.38)),
        bm.verts.new(c1 - out * (base_h * 0.35)),
        bm.verts.new(c1 - side * (base_w * 0.38)),
    ]
    # Tip: sharp inward-hooking predatory pincer tip!
    tip = bm.verts.new(bp + f * length + out * (flare - hook_in))
    for s in range(4):
        sn = (s + 1) % 4
        mi = edge_mi if s in (1, 2) else armor_mi
        bm.faces.new((r0[s], r0[sn], r1[sn], r1[s])).material_index = mi
        bm.faces.new((r1[s], r1[sn], tip)).material_index = edge_mi if s in (1, 2) else (armor_mi + 1)


def add_crystal_spike_bm(bm, base_pos, out_dir, sweep_dir, length=0.22, base_w=0.14, base_th=0.10,
                         sweep=0.06, base_mi=4, tip_mi=5):
    o = Vector(out_dir).normalized()
    sw = Vector(sweep_dir).normalized()
    side = o.cross(sw)
    if side.length < 1e-4:
        side = o.cross(Vector((1, 0, 0)))
    side.normalize()
    sw = side.cross(o).normalized()
    bp = Vector(base_pos)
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
    br, mr = [b0, b1, b2, b3], [m0, m1, m2, m3]
    for s in range(4):
        sn = (s + 1) % 4
        bm.faces.new((br[s], br[sn], mr[sn], mr[s])).material_index = base_mi
        bm.faces.new((mr[s], mr[sn], tip)).material_index = tip_mi


def build_cosmic_time_worm():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # =========================================================================
    # COSMIC OUROBOROS CHRONO-WORM PALETTE (Cosmic Indigo + Clockwork Gold + Crimson #DC2626!)
    # =========================================================================
    m_nebula   = make_mat("ctw_neb",    0x261245, roughness=0.46, metallic=0.32)   # 0: deep cosmic nebula-indigo armor
    m_nebula_d = make_mat("ctw_neb_d",  0x130826, roughness=0.56, metallic=0.26)   # 1: shadow cosmic void plates
    m_gold     = make_mat("ctw_gold",   0xd99b16, roughness=0.26, metallic=0.88)   # 2: forged antique clockwork gold rings
    m_gold_hi  = make_mat("ctw_gold_h", 0xfacc3c, roughness=0.20, metallic=0.92)   # 3: bright gilded clock-crest bevels
    m_crim     = make_mat("ctw_crim",   0x9e0a12, roughness=0.22, metallic=0.14,
                          emission_hex=0xc40e18, emission_strength=0.60)           # 4: rich deep temporal crimson (#DC2626)
    m_crim_hi  = make_mat("ctw_crim_h", 0xd6141e, roughness=0.14, metallic=0.08,
                          emission_hex=0xee1a22, emission_strength=0.95)           # 5: fierce ruby-crimson singularity core!
    m_fang     = make_mat("ctw_fang",   0xf4eaf2, roughness=0.34, metallic=0.06)   # 6: sharp ivory-rose crystalline fangs
    m_gullet   = make_mat("ctw_gull",   0x120318, roughness=0.84, metallic=0.00)   # 7: deep event-horizon throat core
    mats = [m_nebula, m_nebula_d, m_gold, m_gold_hi, m_crim, m_crim_hi, m_fang, m_gullet]

    # =========================================================================
    # 1. GROUNDED COSMIC TEMPORAL RIFT PORTAL BASE (Z = 0.0..0.04)
    # =========================================================================
    add_faceted_ring("rift_outer_gold", (0, 0.04, 0.025), major_r=0.66, minor_r=0.032, segs=20, mats=mats, mi=2)
    add_faceted_ring("rift_inner_crim", (0, 0.04, 0.028), major_r=0.52, minor_r=0.022, segs=16, mats=mats, mi=4)
    for k in range(12):
        a = (2.0 * math.pi * k) / 12.0
        cx, sy = math.cos(a), math.sin(a)
        p_in = Vector((cx * 0.65, 0.04 + sy * 0.65, 0.025))
        p_out = Vector((cx * (0.76 if k % 3 == 0 else 0.72), 0.04 + sy * (0.76 if k % 3 == 0 else 0.72), 0.030))
        tv = Vector((-sy, cx, 0.0))
        add_plate_shard(f"rift_tick_{k}", p_in - tv * 0.03, p_in + tv * 0.03, p_out, (0, 0, 1), 0.024, mats, 3 if k % 3 == 0 else 4, 0.010)

    # =========================================================================
    # 2. COLOSSAL COILED & S-ARCHING SEGMENTED COSMIC WORM BODY!
    # =========================================================================
    ctrl_pts = [
        # Coiled tail emerging from temporal rift base on right (+X)
        ( 0.52,  0.34, 0.14),
        ( 0.56, -0.02, 0.17),
        ( 0.24, -0.26, 0.19),
        (-0.22, -0.20, 0.22),
        (-0.40,  0.14, 0.28),
        # Muscular S-curving cosmic ascent soaring high out of the rift!
        (-0.14,  0.24, 0.54),
        ( 0.10,  0.22, 0.84),
        ( 0.04,  0.08, 1.12),
        # Thick upper neck lunging boldly FORWARD (-Y) into massive 4-mandible maw!
        ( 0.00, -0.22, 1.24),
        ( 0.00, -0.52, 1.20),
    ]
    ctrl_r = [
        0.10, 0.17, 0.21, 0.23, 0.24,
        0.25, 0.27, 0.29,
        0.31, 0.33,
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
    rng = random.Random(110)

    bm = bmesh.new()
    rings = []
    frames = []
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
        up = prev_up - tang * prev_up.dot(tang)
        if up.length < 1e-4:
            up = Vector((0, 0, 1)) if abs(tang.z) < 0.9 else Vector((0, 1, 0))
            up = up - tang * up.dot(tang)
        up.normalize()
        prev_up = up
        side = tang.cross(up).normalized()

        # Accordion cosmic carapace + raised clockwork gold armor rings + recessed crimson rift bands!
        phase = i % 4
        if i == n_rings - 1:
            r_mod = 1.04   # ornate golden jaw collar
        elif i == n_rings - 2:
            r_mod = 1.09   # heavy armored crown ridge behind maw
        elif phase == 0:
            r_mod = 1.08   # raised clockwork gold band!
        elif phase == 2:
            r_mod = 0.93   # cinched glowing crimson rift seam!
        else:
            r_mod = 1.03   # cosmic indigo carapace plate

        r = r_base * r_mod
        frames.append((p, tang, side, up, r))

        rv = []
        for k in range(n_sides):
            ang = 2.0 * math.pi * k / n_sides
            jit = 1.0 + (rng.uniform(-0.025, 0.025) if i < n_rings - 2 else 0.0)
            vp = p + side * (math.cos(ang) * r * jit) + up * (math.sin(ang) * r * jit)
            if i < int(n_rings * 0.50) and vp.z < 0.02:
                vp.z = 0.02
            rv.append(bm.verts.new(vp))
        rings.append(rv)

    for i in range(n_rings - 1):
        ra, rb = rings[i], rings[i + 1]
        is_rim = (i == n_rings - 2)
        is_gold_band = (i % 4 == 0) and (i < n_rings - 2)
        is_crim_band = (i % 4 == 2) and (i < n_rings - 2)
        for s in range(n_sides):
            sn = (s + 1) % n_sides
            if is_rim:
                mi = 2   # forged clockwork gold maw collar!
            elif is_gold_band:
                mi = 2 if (i + s) % 2 == 0 else 3
            elif is_crim_band:
                mi = 4   # blazing temporal crimson rift seam!
            else:
                mi = 1 if (i + s) % 3 == 0 else 0
            if (i + s) % 2 == 0:
                bm.faces.new((ra[s], ra[sn], rb[sn])).material_index = mi
                bm.faces.new((ra[s], rb[sn], rb[s])).material_index = mi
            else:
                bm.faces.new((ra[s], ra[sn], rb[s])).material_index = mi
                bm.faces.new((ra[sn], rb[sn], rb[s])).material_index = mi

    # Cap tapered tail end cleanly
    p0, t0, _, _, _ = frames[0]
    v_tail_tip = bm.verts.new(p0 - t0 * 0.14)
    for s in range(n_sides):
        sn = (s + 1) % n_sides
        bm.faces.new((rings[0][sn], rings[0][s], v_tail_tip)).material_index = 2

    # =========================================================================
    # 3. HOLLOW GAPING COSMIC SINGULARITY MAW, 4 ARTICULATED MANDIBLES & FANGS!
    # =========================================================================
    pm, tm, sm, um, rm = frames[-1]
    gullet_specs = [
        ( 0.03, 0.88, 4),   # blazing crimson inner lip rim
        (-0.09, 0.76, 5),   # incandescent temporal singularity throat!
        (-0.24, 0.60, 4),   # mid crimson maw tunnel
        (-0.42, 0.42, 7),   # deep event-horizon gullet
        (-0.56, 0.22, 7),
    ]
    prev_ring = rings[-1]
    for depth_off, r_rat, g_mi in gullet_specs:
        gc = pm + tm * depth_off
        gr = rm * r_rat
        g_ring = []
        for k in range(n_sides):
            ang = 2.0 * math.pi * k / n_sides
            g_ring.append(bm.verts.new(gc + sm * (math.cos(ang) * gr) + um * (math.sin(ang) * gr)))
        for s in range(n_sides):
            sn = (s + 1) % n_sides
            bm.faces.new((prev_ring[s], prev_ring[sn], g_ring[sn], g_ring[s])).material_index = g_mi
        prev_ring = g_ring
    v_throat_end = bm.verts.new(pm - tm * 0.64)
    for s in range(n_sides):
        sn = (s + 1) % n_sides
        bm.faces.new((prev_ring[s], prev_ring[sn], v_throat_end)).material_index = 7

    # 4 MASSIVE ARTICULATED GILDED-CRIMSON OUTER COSMIC MANDIBLES flaring around the maw!
    for mi_idx in range(4):
        ang = (2.0 * math.pi * mi_idx) / 4.0 + math.pi * 0.25
        rad = (sm * math.cos(ang) + um * math.sin(ang)).normalized()
        add_mandible_bm(
            bm,
            base_pos=pm + rad * (rm * 0.92) - tm * 0.05,
            fwd_dir=tm,
            out_dir=rad,
            length=0.44,
            base_w=0.125,
            base_h=0.085,
            flare=0.19,
            hook_in=0.12,
            armor_mi=2,
            edge_mi=4,
        )

    # Ring of 12 Sharp Crystalline Ivory Fangs curving inward inside the gaping singularity maw!
    for k in range(12):
        ang = (2.0 * math.pi * k) / 12.0
        rad = (sm * math.cos(ang) + um * math.sin(ang)).normalized()
        sz = 1.0 + 0.20 * math.sin(k * 2.1)
        add_fang_bm(
            bm,
            base_pos=pm + rad * (rm * 0.80) + tm * 0.01,
            fwd_dir=(tm * 0.94 - rad * 0.14).normalized(),
            in_dir=-rad,
            length=0.19 * sz,
            base_w=0.068,
            base_h=0.074,
            bend=0.048 * sz,
            base_mi=6,
            tip_mi=6,
        )

    # Chunky Glowing Temporal-Crimson Dorsal Crystal Spikes running along the spine!
    for idx in (6, 10, 14, 18, 22, 26, 30, 33):
        if idx >= n_rings - 2:
            continue
        p, tang, side, up, r = frames[idx]
        out_v = (up * 0.78 + Vector((0, 0.35, 0.55)).normalized() * 0.42).normalized() if idx >= 18 else (Vector((0, 0, 1)) * 0.85 + side * (0.25 if idx % 2 == 0 else -0.25)).normalized()
        add_crystal_spike_bm(
            bm,
            base_pos=p + out_v * (r * 0.82),
            out_dir=out_v,
            sweep_dir=-tang,
            length=0.28 if idx >= 24 else 0.20,
            base_w=0.15,
            base_th=0.11,
            sweep=0.08,
            base_mi=4,
            tip_mi=5,
        )

    link_flat("cosmic_worm_body", bm, mats)

    # =========================================================================
    # 4. 3 NESTED TILTED CLOCKWORK ASTROLABE RINGS & GIANT CRONOS CLOCK CROWN!
    # =========================================================================
    # 3 Orbiting Ouroboros Astrolabe Rings around the rising cosmic worm!
    add_faceted_ring("astro_ring_1", (0.0, 0.06, 0.82), major_r=0.66, minor_r=0.028, segs=20, rot=(0.55,  0.38, 0.0), mats=mats, mi=2)
    add_faceted_ring("astro_ring_2", (0.0, 0.06, 0.82), major_r=0.56, minor_r=0.022, segs=18, rot=(-0.62, -0.35, 0.0), mats=mats, mi=4)
    add_faceted_ring("astro_ring_3", (0.0, 0.06, 0.82), major_r=0.47, minor_r=0.020, segs=16, rot=(1.10,  0.22, 0.0), mats=mats, mi=3)

    # Giant Cronos Clockwork Halo Crown hovering behind the lunging head (+Y = 0.24, Z = 1.30)!
    halo_c = Vector((0.0, 0.24, 1.30))
    add_faceted_ring("cronos_halo_gold", halo_c, major_r=0.52, minor_r=0.030, segs=16, rot=(math.pi * 0.5, 0, 0), mats=mats, mi=2)
    add_faceted_ring("cronos_halo_crim", halo_c + Vector((0, -0.01, 0)), major_r=0.43, minor_r=0.016, segs=16, rot=(math.pi * 0.5, 0, 0), mats=mats, mi=4)
    for k in range(12):
        a = (2.0 * math.pi * k) / 12.0
        cx, cz = math.cos(a), math.sin(a)
        is_card = (k % 3 == 0)
        p_in = halo_c + Vector((cx * 0.43, 0.0, cz * 0.43))
        p_out = halo_c + Vector((cx * (0.66 if is_card else 0.58), 0.0, cz * (0.66 if is_card else 0.58)))
        tv = Vector((-cz, 0.0, cx))
        add_plate_shard(f"cronos_tick_{k}", p_in - tv * 0.028, p_in + tv * 0.028, p_out, (0, -1, 0), 0.022, mats, 3 if is_card else 5, 0.010)

    # =========================================================================
    # 5. JOIN INTO SINGLE CLEAN MESH, NORMALIZE & EXPORT COMPACT .GLB
    # =========================================================================
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    hero.name = "cosmic_time_worm_boss"

    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for c in hero.bound_box:
        w = hero.matrix_world @ Vector(c)
        mn.x, mn.y, mn.z = min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)
        mx.x, mx.y, mx.z = max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)
    h = max(0.001, mx.z - mn.z)
    scale = 1.62 / h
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
    print(f"[COSMIC TIME WORM GLB] {os.path.basename(OUT_GLB)} ({os.path.getsize(OUT_GLB):,} bytes, {tri_count:,} tris)")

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
        bg.inputs["Color"].default_value = (0.018, 0.010, 0.022, 1.0)
        bg.inputs["Strength"].default_value = 0.80

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.62, depth=0.06, location=(0, 0, -0.03))
    bpy.context.active_object.data.materials.append(make_mat("ped", 0xdc4a4a, roughness=0.4))

    def add_light(name, ltype, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lo)

    add_light("key", "AREA", (-1.8, -3.5, 2.8), 195, (1.0, 0.94, 0.90), (0.85, 0.0, -0.45))
    add_light("rim", "AREA", (2.6, 1.8, 2.6), 160, (1.0, 0.30, 0.25), (1.0, 0.0, 2.3))
    add_light("fill", "POINT", (2.2, -2.2, 1.4), 85, (0.95, 0.82, 0.72))

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 42
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("preview_ctworm_v2_front34.png", Vector((1.25, -3.20, 1.45)), Vector((0.0, 0.0, 0.80))),
        ("preview_ctworm_v2_left34.png",  Vector((-2.15, -2.55, 1.40)), Vector((0.0, 0.0, 0.80))),
        ("preview_ctworm_v2_back.png",    Vector((1.00,  3.30, 1.50)), Vector((0.0, 0.0, 0.80))),
    ]
    for fname, cam_loc, target in views:
        cam.location = cam_loc
        direction = target - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        out_png = os.path.join(PREVIEW_DIR, fname)
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW COSMIC WORM] Rendered {out_png}")


if __name__ == "__main__":
    build_cosmic_time_worm()
