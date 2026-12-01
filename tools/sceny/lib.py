"""Funkcje pomocnicze scen tła (Blender 5.2 / Cycles)."""
import bpy, bmesh, math, random, os
from mathutils import Vector, Euler

# mapy HDRI dołączone do Blendera (CC0, Poly Haven)
HDRI = os.path.join(bpy.utils.system_resource('DATAFILES', path='studiolights/world'), '')

def setup(w, h, samples=32, hdri='studio', strength=1.0, rot=0.0, exposure=0.0, look=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 6; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    try:
        sc.view_settings.view_transform = 'AgX'
        if look: sc.view_settings.look = look
    except Exception as e: print('cm', e)
    sc.view_settings.exposure = exposure
    W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; nt = W.node_tree
    bg = nt.nodes['Background']; bg.inputs[1].default_value = strength
    if hdri:
        env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(HDRI + hdri + '.exr')
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Rotation'].default_value[2] = math.radians(rot)
        nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], env.inputs[0])
        nt.links.new(env.outputs[0], bg.inputs[0])
    return sc

def world_mix_color(color, strength):
    """Make camera rays see a flat colour while lighting still comes from HDRI."""
    nt = bpy.context.scene.world.node_tree
    bg = nt.nodes['Background']; out = nt.nodes['World Output']
    lp = nt.nodes.new('ShaderNodeLightPath'); b2 = nt.nodes.new('ShaderNodeBackground')
    b2.inputs[0].default_value = (*color, 1); b2.inputs[1].default_value = strength
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0])
    nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])

def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def mat(name, c1, c2=None, rough=0.6, metal=0.0, nscale=8.0, bump=0.0, bscale=60.0, coat=0.0,
        trans=0.0, emit=None, estr=0.0, rough2=None, coord='Object', voronoi=False, alpha=1.0, ior=1.45):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Transmission Weight'].default_value = trans
    p.inputs['IOR'].default_value = ior
    if alpha < 1: p.inputs['Alpha'].default_value = alpha
    tc = nt.nodes.new('ShaderNodeTexCoord')
    c1 = hexc(c1) if isinstance(c1, str) else c1
    if c2:
        c2 = hexc(c2) if isinstance(c2, str) else c2
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = nscale; nz.inputs['Detail'].default_value = 6
        nt.links.new(tc.outputs[coord], nz.inputs['Vector'])
        cr = nt.nodes.new('ShaderNodeValToRGB')
        cr.color_ramp.elements[0].position = 0.3; cr.color_ramp.elements[1].position = 0.75
        cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
        nt.links.new(nz.outputs['Fac'], cr.inputs[0]); nt.links.new(cr.outputs[0], p.inputs['Base Color'])
        if rough2 is not None:
            mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = rough; mr.inputs[4].default_value = rough2
            nt.links.new(nz.outputs['Fac'], mr.inputs[0]); nt.links.new(mr.outputs[0], p.inputs['Roughness'])
    else:
        p.inputs['Base Color'].default_value = (*c1, 1)
    if bump:
        if voronoi:
            bz = nt.nodes.new('ShaderNodeTexVoronoi'); bz.inputs['Scale'].default_value = bscale; out = bz.outputs['Distance']
        else:
            bz = nt.nodes.new('ShaderNodeTexNoise'); bz.inputs['Scale'].default_value = bscale; bz.inputs['Detail'].default_value = 10; out = bz.outputs['Fac']
        nt.links.new(tc.outputs[coord], bz.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.02
        nt.links.new(out, bp.inputs['Height']); nt.links.new(bp.outputs[0], p.inputs['Normal'])
    if emit:
        p.inputs['Emission Color'].default_value = (*hexc(emit), 1); p.inputs['Emission Strength'].default_value = estr
    return m

def wood(name, c1='#b88a57', c2='#7a5230', scale=3.0, rough=0.55, axis='X'):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1, 12, 12) if axis == 'X' else (12, 1, 12)
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'X' if axis == 'X' else 'Y'
    wv.inputs['Scale'].default_value = scale; wv.inputs['Distortion'].default_value = 6; wv.inputs['Detail'].default_value = 4
    nt.links.new(mp.outputs[0], wv.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color = (*hexc(c1), 1); cr.color_ramp.elements[1].color = (*hexc(c2), 1)
    nt.links.new(wv.outputs['Fac'], cr.inputs[0]); nt.links.new(cr.outputs[0], p.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.15
    nt.links.new(wv.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], p.inputs['Normal'])
    return m

# ---------- geometry ----------
class Batch:
    """Collects boxes into a single mesh (fast for hundreds of blocks)."""
    def __init__(self): self.bm = bmesh.new()
    def box(self, c, s, rz=0.0, rx=0.0, ry=0.0):
        r = bmesh.ops.create_cube(self.bm, size=1.0)
        vs = r['verts']
        for v in vs:
            v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
            v.co.rotate(Euler((rx, ry, rz)))
            v.co += Vector(c)
        return self
    def obj(self, name, material, bevel=0.0, seg=2, smooth=False):
        me = bpy.data.meshes.new(name); self.bm.to_mesh(me); self.bm.free()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        me.materials.append(material)
        if bevel:
            b = o.modifiers.new('bv', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = False
        if smooth or bevel:
            for pl in me.polygons: pl.use_smooth = True
        return o

def box(name, c, s, material, bevel=0.0, seg=2, rz=0.0, rx=0.0, ry=0.0):
    return Batch().box(c, s, rz, rx, ry).obj(name, material, bevel, seg)

def cyl(name, c, r, h, material, verts=48, bevel=0.0, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=h)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = c; o.rotation_euler = rot; me.materials.append(material)
    for pl in me.polygons: pl.use_smooth = True
    if bevel:
        b = o.modifiers.new('bv', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    return o

def cone(name, c, r1, r2, h, material, verts=48, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r1, radius2=r2, depth=h)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = c; me.materials.append(material)
    for pl in me.polygons: pl.use_smooth = True
    if bevel:
        b = o.modifiers.new('bv', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    return o

def grid_mesh(name, nx, ny, sx, sy, f, material, thick=0.0):
    bm = bmesh.new(); vs = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            x = i / nx * sx; y = j / ny * sy
            row.append(bm.verts.new((x, y, f(x, y))))
        vs.append(row)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(material)
    for pl in me.polygons: pl.use_smooth = True
    if thick:
        s = o.modifiers.new('sd', 'SOLIDIFY'); s.thickness = thick
    return o

def dup(o, loc=None, rot=None, name=None):
    n = o.copy(); bpy.context.scene.collection.objects.link(n)
    if loc is not None: n.location = loc
    if rot is not None: n.rotation_euler = rot
    return n

def cyclorama(material, w=30, depth=14, height=10, r=4.0, y0=6.0):
    """Floor that curves up into a back wall at y=y0."""
    prof = []
    prof.append((-depth, 0.0))
    steps = 16
    for k in range(steps + 1):
        a = -math.pi / 2 + k / steps * math.pi / 2
        prof.append((y0 - r + r * math.cos(a) + 0, r + r * math.sin(a)))
    prof.append((y0, height))
    bm = bmesh.new(); L = []; R = []
    for (y, z) in prof:
        L.append(bm.verts.new((-w / 2, y, z))); R.append(bm.verts.new((w / 2, y, z)))
    for k in range(len(prof) - 1):
        bm.faces.new((L[k], R[k], R[k + 1], L[k + 1]))
    me = bpy.data.meshes.new('cyc'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('cyc', me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(material)
    for pl in me.polygons: pl.use_smooth = True
    return o

def area(name, loc, target, size, energy, color='#ffffff', shape='RECTANGLE', size_y=None, spread=180):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.color = hexc(color)
    l.shape = shape; l.size = size
    if size_y: l.size_y = size_y
    l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = loc
    aim(o, target); return o

def point(name, loc, energy, color='#ffd9a8', radius=0.05):
    l = bpy.data.lights.new(name, 'POINT'); l.energy = energy; l.color = hexc(color); l.shadow_soft_size = radius
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = loc; return o

def sun(angle_deg, az_deg, energy, color='#fff1dc', soft=1.5):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = energy; l.color = hexc(color); l.angle = math.radians(soft)
    o = bpy.data.objects.new('sun', l); bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = Euler((math.radians(90 - angle_deg), 0, math.radians(az_deg))); return o

def aim(o, target):
    d = Vector(target) - o.location
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def camera(loc, target, lens=50, fstop=None, focus=None, shift_y=0.0, shift_x=0.0):
    c = bpy.data.cameras.new('cam'); c.lens = lens; c.shift_y = shift_y; c.shift_x = shift_x
    o = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(o)
    o.location = loc; aim(o, target); bpy.context.scene.camera = o
    if fstop:
        c.dof.use_dof = True; c.dof.aperture_fstop = fstop
        c.dof.focus_distance = focus if focus else (Vector(target) - Vector(loc)).length
    return o

def render(path):
    import time
    sc = bpy.context.scene; sc.render.filepath = path; t = time.time()
    bpy.ops.render.render(write_still=True); print('RENDERED', path, round(time.time() - t, 1), 's')

# ---------- reusable props ----------
def pallet(x, y, z=0.0, sx=1.2, sy=0.8, m=None, name='pal'):
    m = m or wood('palw', '#c9a77a', '#9c7a52', axis='X')
    b = Batch()
    for k in range(7):  # top boards
        b.box((x, y - sy / 2 + 0.05 + k * (sy - 0.1) / 6, z + 0.132), (sx, 0.1, 0.022))
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            b.box((x + i * (sx / 2 - 0.05), y + j * (sy / 2 - 0.05), z + 0.067), (0.1, 0.1, 0.078))
    for j in (-1, 0, 1):
        b.box((x, y + j * (sy / 2 - 0.05), z + 0.014), (sx, 0.1, 0.022))
    return b.obj(name, m, bevel=0.003)

def block_stack(x, y, z0, nx, ny, nz, bs, m, gap=0.004, name='blk', jitter=0.002, bevel=0.006, rz=0.0):
    b = Batch(); rnd = random.Random(hash(name) & 0xffff)
    for k in range(nz):
        for i in range(nx):
            for j in range(ny):
                cx = (i - (nx - 1) / 2) * (bs[0] + gap); cy = (j - (ny - 1) / 2) * (bs[1] + gap)
                cx, cy = cx * math.cos(rz) - cy * math.sin(rz), cx * math.sin(rz) + cy * math.cos(rz)
                b.box((x + cx + rnd.uniform(-jitter, jitter), y + cy + rnd.uniform(-jitter, jitter), z0 + bs[2] / 2 + k * (bs[2] + 0.002)),
                      bs, rz + rnd.uniform(-0.006, 0.006))
    return b.obj(name, m, bevel=bevel)

def bag(name, c, s, m, rz=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.scale = (s[0] / 1.0, s[1] / 1.0, s[2] / 1.0); o.location = c; o.rotation_euler = (0, 0, rz)
    me.materials.append(m)
    sd = o.modifiers.new('ss', 'SUBSURF'); sd.levels = 3; sd.render_levels = 3
    bv = o.modifiers.new('bv', 'BEVEL'); bv.width = 0.02
    o.modifiers.move(1, 0)
    for pl in me.polygons: pl.use_smooth = True
    return o

def bucket(name, c, r, h, body, lid, band=None):
    cone(name, (c[0], c[1], c[2] + h / 2), r * 0.92, r, h, body, bevel=0.004)
    cyl(name + 'l', (c[0], c[1], c[2] + h + 0.012), r * 1.03, 0.028, lid, bevel=0.006)
    if band:
        cone(name + 'b', (c[0], c[1], c[2] + h * 0.55), r * 0.96 + 0.002, r * 0.985 + 0.002, h * 0.42, band)

def sky_gradient(top, mid, horizon, strength=1.0):
    """Camera rays see a vertical gradient; lighting still from HDRI."""
    nt = bpy.context.scene.world.node_tree
    bg = nt.nodes['Background']; out = nt.nodes['World Output']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Window'], sep.inputs[0])
    cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements
    e[0].position = 0.35; e[0].color = (*hexc(horizon), 1); e[1].position = 1.0; e[1].color = (*hexc(top), 1)
    m = e.new(0.6); m.color = (*hexc(mid), 1)
    nt.links.new(sep.outputs['Y'], cr.inputs[0])
    b2 = nt.nodes.new('ShaderNodeBackground'); b2.inputs[1].default_value = strength
    nt.links.new(cr.outputs[0], b2.inputs[0])
    lp = nt.nodes.new('ShaderNodeLightPath'); mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0])
    nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
