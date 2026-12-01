"""Scena tła planera podłogi (wariant D): wylewka → podkład → panele → listwy → wykończone wnętrze.
Uruchomienie (Blender 5.2 jako moduł bpy): python podloga.py -- <tryb> <format> [klatki]
  tryb:   prev | mid | final      format: wide (16:9) | tall (9:16)
  klatki: np. 0,24,47 (domyślnie wszystkie 0..N-1)
Klatki są poglądowe — nie przedstawiają konkretnego produktu ani realizacji.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
Q = args[0] if args else 'prev'; FMT = args[1] if len(args) > 1 else 'wide'
N = 48
FR = [int(x) for x in args[2].split(',')] if len(args) > 2 else list(range(N))
OUT = os.environ.get('OUT', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out-podloga', ''))
os.makedirs(OUT, exist_ok=True)

W, H = (1280, 720) if FMT == 'wide' else (608, 1080)
S = {'prev': (W // 3, H // 3, 6), 'mid': (W // 2, H // 2, 12), 'final': (W, H, 14)}[Q]

def cl(x, a=0.0, b=1.0): return max(a, min(b, x))
def sm(t): t = cl(t); return t * t * (3 - 2 * t)
def seg(p, a, b): return sm((p - a) / (b - a))
def lerp(a, b, t): return a + (b - a) * t
def lerpv(a, b, t): return tuple(lerp(x, y, t) for x, y in zip(a, b))

# ---------------- scena ----------------
setup(S[0], S[1], S[2], 'courtyard', 0.9, rot=120, exposure=-0.2)
sc = bpy.context.scene
sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 3
sc.render.film_transparent = False

LX, LY, HW = 5.0, 4.0, 2.7          # pomieszczenie 5 × 4 m (jak domyślne wymiary planera)

def oak(name, c1, c2, c3, rough=0.42, scale=1.0, plank_var=True):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = 0.15
    tc = nt.nodes.new('ShaderNodeTexCoord'); oi = nt.nodes.new('ShaderNodeObjectInfo')
    # przesunięcie rysunku drewna dla każdej deski
    off = nt.nodes.new('ShaderNodeCombineXYZ'); mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 37.0
    nt.links.new(oi.outputs['Random'], mul.inputs[0]); nt.links.new(mul.outputs[0], off.inputs[0]); nt.links.new(mul.outputs[0], off.inputs[1])
    add = nt.nodes.new('ShaderNodeVectorMath'); add.operation = 'ADD'
    nt.links.new(tc.outputs['Object'], add.inputs[0]); nt.links.new(off.outputs[0], add.inputs[1])
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.35 * scale, 9.0 * scale, 9.0 * scale)
    nt.links.new(add.outputs[0], mp.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 6; nz.inputs['Distortion'].default_value = 0.6
    nt.links.new(mp.outputs[0], nz.inputs['Vector'])
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'Y'
    wv.inputs['Scale'].default_value = 1.1; wv.inputs['Distortion'].default_value = 14.0; wv.inputs['Detail'].default_value = 3; wv.inputs['Detail Scale'].default_value = 1.4
    nt.links.new(mp.outputs[0], wv.inputs['Vector'])
    fine = nt.nodes.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 60; fine.inputs['Detail'].default_value = 4
    mpf = nt.nodes.new('ShaderNodeMapping'); mpf.inputs['Scale'].default_value = (4, 160, 1)
    nt.links.new(add.outputs[0], mpf.inputs[0]); nt.links.new(mpf.outputs[0], fine.inputs['Vector'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'FLOAT'; mx.inputs['Factor'].default_value = 0.18
    nt.links.new(wv.outputs['Fac'], mx.inputs['A']); nt.links.new(fine.outputs['Fac'], mx.inputs['B'])
    cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements
    e[0].position = 0.25; e[0].color = (*hexc(c2), 1); e[1].position = 0.8; e[1].color = (*hexc(c1), 1)
    mid = e.new(0.55); mid.color = (*hexc(c3), 1)
    nt.links.new(mx.outputs['Result'], cr.inputs[0])
    # odcień całej deski
    hs = nt.nodes.new('ShaderNodeHueSaturation')
    vr = nt.nodes.new('ShaderNodeMapRange'); vr.inputs[3].default_value = 0.8; vr.inputs[4].default_value = 1.12
    nt.links.new(oi.outputs['Random'], vr.inputs[0]); nt.links.new(vr.outputs[0], hs.inputs['Value'])
    nt.links.new(cr.outputs[0], hs.inputs['Color']); nt.links.new(hs.outputs[0], p.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.08; bp.inputs['Distance'].default_value = 0.002
    nt.links.new(mx.outputs['Result'], bp.inputs['Height']); nt.links.new(bp.outputs[0], p.inputs['Normal'])
    return m

M = {}
M['screed'] = mat('screed', '#9b978f', '#86827b', rough=0.9, nscale=3, bump=0.25, bscale=50)
M['cork'] = mat('cork', '#a07a52', '#7c5b3b', rough=0.95, nscale=140, bump=1.0, bscale=320, voronoi=True)
M['oak'] = oak('oak', '#cfa878', '#a87d4f', '#bf9566')
M['skirt'] = mat('skirt', '#efece6', rough=0.35)
M['frame'] = mat('wframe', '#f3f2ee', rough=0.3)
M['glass'] = mat('glass', '#ffffff', rough=0.0, trans=1.0, ior=1.45)
M['ceil'] = mat('ceil', '#f2f1ed', rough=0.9)
M['sofa'] = mat('sofa', '#5d6673', '#535b67', rough=0.9, nscale=30, bump=0.3, bscale=300)
M['rug'] = mat('rug', '#d9d3c7', '#cbc4b6', rough=0.95, nscale=60, bump=0.5, bscale=500)
M['pot'] = mat('pot', '#2b2f35', rough=0.5)
M['leaf'] = mat('leaf', '#3f5b36', '#2d4427', rough=0.6, nscale=10, bump=0.4, bscale=40)
M['lamp'] = mat('lamp', '#1e2126', rough=0.35, metal=0.8)
M['shade'] = mat('shade', '#f4eadb', rough=0.8, emit='#ffd9a3', estr=0.0)
M['wood2'] = mat('wood2', '#7a5a3c', '#664a31', rough=0.5, nscale=8)

# ściana: mieszanie surowego tynku z farbą (współczynnik ustawiany w każdej klatce)
wall = bpy.data.materials.new('wall'); wall.use_nodes = True; nt = wall.node_tree; pw = nt.nodes['Principled BSDF']
pw.inputs['Roughness'].default_value = 0.92
tcw = nt.nodes.new('ShaderNodeTexCoord'); nzw = nt.nodes.new('ShaderNodeTexNoise'); nzw.inputs['Scale'].default_value = 7; nzw.inputs['Detail'].default_value = 8
nt.links.new(tcw.outputs['Object'], nzw.inputs['Vector'])
raw = nt.nodes.new('ShaderNodeValToRGB'); raw.color_ramp.elements[0].color = (*hexc('#9e9a93'), 1); raw.color_ramp.elements[1].color = (*hexc('#bdb8af'), 1)
nt.links.new(nzw.outputs['Fac'], raw.inputs[0])
paint = nt.nodes.new('ShaderNodeRGB'); paint.outputs[0].default_value = (*hexc('#e6e0d5'), 1)
WMIX = nt.nodes.new('ShaderNodeMix'); WMIX.data_type = 'RGBA'; WMIX.inputs['Factor'].default_value = 0.0
nt.links.new(raw.outputs[0], WMIX.inputs['A']); nt.links.new(paint.outputs[0], WMIX.inputs['B'])
nt.links.new(WMIX.outputs['Result'], pw.inputs['Base Color'])
bw = nt.nodes.new('ShaderNodeBump'); bw.inputs['Distance'].default_value = 0.003
bwn = nt.nodes.new('ShaderNodeTexNoise'); bwn.inputs['Scale'].default_value = 90
nt.links.new(tcw.outputs['Object'], bwn.inputs['Vector']); nt.links.new(bwn.outputs['Fac'], bw.inputs['Height'])
BUMPW = bw; nt.links.new(bw.outputs[0], pw.inputs['Normal'])
M['wall'] = wall

# wylewka i sufit
box('screed', (LX / 2, LY / 2 - 1.5, -0.03), (LX + 0.6, LY + 3.6, 0.06), M['screed'])
box('ceil', (LX / 2, LY / 2 - 1.5, HW + 0.05), (LX + 0.6, LY + 3.6, 0.1), M['ceil'])
# ściany: tylna (y = LY) z oknem, lewa (x = 0) pełna; ściany za kamerą otwarte
T = 0.2
wx0, wx1, wz0, wz1 = 2.9, 4.5, 0.85, 2.35       # okno w tylnej ścianie
B = Batch()
B.box((wx0 / 2, LY + T / 2, HW / 2), (wx0, T, HW))
B.box(((wx1 + LX + T) / 2, LY + T / 2, HW / 2), (LX + T - wx1, T, HW))
B.box(((wx0 + wx1) / 2, LY + T / 2, wz0 / 2), (wx1 - wx0, T, wz0))
B.box(((wx0 + wx1) / 2, LY + T / 2, (wz1 + HW) / 2), (wx1 - wx0, T, HW - wz1))
B.box((-T / 2, (LY + T - 3.0) / 2, HW / 2), (T, LY + T + 3.0, HW))
B.obj('walls', M['wall'])
# okno
F = Batch(); fw = 0.07
for (c, s) in [(((wx0 + wx1) / 2, LY + 0.06, wz0 + fw / 2), (wx1 - wx0, 0.08, fw)), (((wx0 + wx1) / 2, LY + 0.06, wz1 - fw / 2), (wx1 - wx0, 0.08, fw)),
               ((wx0 + fw / 2, LY + 0.06, (wz0 + wz1) / 2), (fw, 0.08, wz1 - wz0)), ((wx1 - fw / 2, LY + 0.06, (wz0 + wz1) / 2), (fw, 0.08, wz1 - wz0)),
               (((wx0 + wx1) / 2, LY + 0.06, (wz0 + wz1) / 2), (fw, 0.08, wz1 - wz0))]:
    F.box(c, s)
F.obj('wframe', M['frame'], bevel=0.004)
box('wglass', ((wx0 + wx1) / 2, LY + 0.06, (wz0 + wz1) / 2), (wx1 - wx0 - 0.1, 0.01, wz1 - wz0 - 0.1), M['glass'])
box('sill', ((wx0 + wx1) / 2, LY - 0.03, wz0 - 0.015), (wx1 - wx0 + 0.12, 0.1, 0.03), M['frame'], bevel=0.004)
# światło dzienne przez okno + rozproszenie z otwartej strony
sun(28, 200, 3.2, '#fff0dc', soft=2.5)
portal = area('portal', ((wx0 + wx1) / 2, LY + 0.35, (wz0 + wz1) / 2), ((wx0 + wx1) / 2, 0, 0.6), 1.5, 180, '#f4f1ea', size_y=1.5)
fill = area('fill', (LX + 1.5, -1.5, 2.2), (LX / 2, LY / 2, 0.3), 4.0, 160, '#eef0f4')

# podkład (paski 1 m rozwijane wzdłuż długości)
UL = []
for k in range(4):
    o = box('ul%d' % k, (0, 0, 0), (1.0, 1.0, 0.002), M['cork'])
    UL.append(o)

# panele 1285 × 193 mm, mijanka, kolejność układania od lewej ściany i od okna
PL, PW, PT = 1.285, 0.193, 0.008
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
for v in bm.verts: v.co = Vector((v.co.x * (PL - 0.003), v.co.y * (PW - 0.003), v.co.z * PT))
pm = bpy.data.meshes.new('plank'); bm.to_mesh(pm); bm.free(); pm.materials.append(M['oak'])
PLANKS = []    # (obj, final_loc, order)
rows = int(math.ceil(LY / PW)); rnd = random.Random(8)
order = 0; EXTRA = 6   # dodatkowe rzędy przed kamerą (poza kadrem aż do końca układania)
for r in range(rows + EXTRA):
    y = LY - (r + 0.5) * PW
    off = (r * 0.43) % PL   # przesunięcie styków
    x = -off
    while x < LX:
        a, b = max(x, 0.0), min(x + PL, LX)
        if b - a > 0.05:
            o = bpy.data.objects.new('p', pm); sc.collection.objects.link(o)
            sx = (b - a) / PL; o.scale = (sx, 1, 1)
            bv = o.modifiers.new('bv', 'BEVEL'); bv.width = 0.0022; bv.segments = 1; bv.limit_method = 'ANGLE'
            PLANKS.append((o, Vector(((a + b) / 2, y, PT / 2 + 0.002)), order, r >= rows)); order += 1
        x += PL
NP = sum(1 for q in PLANKS if not q[3]); NX = len(PLANKS) - NP

# listwy (tylna i lewa ściana + przednie krawędzie poza kadrem)
SK = []
for (c, s) in [((LX / 2, LY - 0.008, 0.04), (LX, 0.016, 0.08)), ((0.008, LY / 2, 0.04), (0.016, LY, 0.08))]:
    o = box('sk', c, s, M['skirt'], bevel=0.004); SK.append((o, Vector(c), s))

# wyposażenie gotowego wnętrza
FURN = []
def furn(o): FURN.append((o, o.location.copy(), o.scale.copy())); return o
rug = furn(box('rug', (2.3, 1.8, 0.012), (2.4, 1.7, 0.012), M['rug'], bevel=0.004))
sb = Batch(); sb.box((0, 0, 0.22), (2.1, 0.9, 0.24)); sb.box((0, 0.36, 0.55), (2.1, 0.18, 0.5)); sb.box((-0.98, 0, 0.42), (0.16, 0.9, 0.18)); sb.box((0.98, 0, 0.42), (0.16, 0.9, 0.18))
sofa = sb.obj('sofa', M['sofa'], bevel=0.035, seg=3); sofa.location = (2.1, 3.15, 0.0); furn(sofa)
tb = Batch(); tb.box((0, 0, 0.36), (1.0, 0.55, 0.04)); [tb.box((sx * 0.44, sy * 0.22, 0.17), (0.04, 0.04, 0.34)) for sx in (-1, 1) for sy in (-1, 1)]
tab = tb.obj('table', M['wood2'], bevel=0.004); tab.location = (2.2, 1.85, 0.012); furn(tab)
pot = cyl('pot', (0.45, 3.55, 0.22), 0.18, 0.44, M['pot'], bevel=0.01); furn(pot)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.38, location=(0.45, 3.55, 0.78)); leaf = bpy.context.object
leaf.data.materials.append(M['leaf']); d = leaf.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('t', 'VORONOI'); tx.noise_scale = 0.18; d.texture = tx; d.strength = 0.25
leaf.scale = (1, 1, 1.25); furn(leaf)
lp = cyl('lpole', (4.2, 3.45, 0.8), 0.012, 1.6, M['lamp']); furn(lp)
lb = cyl('lbase', (4.2, 3.45, 0.01), 0.16, 0.02, M['lamp']); furn(lb)
sh = cone('lshade', (4.2, 3.45, 1.62), 0.2, 0.13, 0.26, M['shade']); furn(sh)
LAMP = point('lamp', (4.2, 3.45, 1.55), 0.0, '#ffcf91', radius=0.08)

# ---------------- oś czasu ----------------
# p: 0.00–0.10 podkład · 0.08–0.58 panele · 0.56–0.70 listwy · 0.66–0.92 ściany i wnętrze · do 1.00 kamera
CAM0 = ((2.1, 1.35, 1.55), (1.7, 3.1, 0.0), 30)
CAM1 = ((4.8, 0.1, 1.6), (1.7, 2.85, 0.72), 17)
cam = camera(CAM0[0], CAM0[1], lens=CAM0[2])
if FMT == 'tall':
    CAM0 = ((1.9, 1.2, 1.7), (1.7, 3.1, 0.0), 24)
    CAM1 = ((4.75, 0.12, 1.5), (1.9, 2.9, 0.75), 14)

def state(p):
    # podkład
    for k, o in enumerate(UL):
        t = seg(p, 0.0 + k * 0.018, 0.08 + k * 0.018)
        L = max(0.001, LX * t)
        o.scale = (L, 1.0, 1.0); o.location = (L / 2, LY - 0.5 - k * 1.0, 0.001)
        o.hide_render = t <= 0.0
    # panele: każda deska opada i dosuwa się na zamek
    for o, fl, k, extra in PLANKS:
        st = (0.1 + 0.44 * k / NP) if not extra else (0.5 + 0.04 * (k - NP) / NX); t = seg(p, st, st + 0.035)
        o.hide_render = t <= 0.0
        o.location = (fl.x, fl.y - 0.05 * (1 - t), fl.z + 0.05 * (1 - t) ** 1.5)
        o.rotation_euler = (0.22 * (1 - t), 0.0, 0.0)
    # listwy: wsuwają się wzdłuż ścian
    for i, (o, c, s) in enumerate(SK):
        t = seg(p, 0.56 + i * 0.04, 0.66 + i * 0.04)
        o.hide_render = t <= 0.0
        if i == 0: o.scale = (max(t, 1e-3), 1, 1); o.location = (c.x * t, c.y, c.z)
        else: o.scale = (1, max(t, 1e-3), 1); o.location = (c.x, LY - (LY - c.y) * t, c.z)
    # ściany: wykończenie tynku i farby
    w = seg(p, 0.66, 0.8); WMIX.inputs['Factor'].default_value = w; BUMPW.inputs['Strength'].default_value = lerp(0.35, 0.05, w)
    # wyposażenie
    for i, (o, loc, scl) in enumerate(FURN):
        t = seg(p, 0.74 + i * 0.012, 0.86 + i * 0.012)
        o.hide_render = t <= 0.0
        o.location = (loc.x, loc.y, loc.z - 0.04 * (1 - t)); o.scale = tuple(v * (0.96 + 0.04 * t) for v in scl)
    LAMP.data.energy = 60 * seg(p, 0.85, 0.97)
    M['shade'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.8 * seg(p, 0.85, 0.97)
    # kamera: od zbliżenia na posadzkę do szerokiego ujęcia wnętrza
    t0 = cl((p - 0.02) / 0.88); tc = 1 - (1 - t0) ** 2.2
    cam.location = lerpv(CAM0[0], CAM1[0], tc)
    aim(cam, lerpv(CAM0[1], CAM1[1], tc)); cam.data.lens = lerp(CAM0[2], CAM1[2], tc)
    cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = lerp(4.0, 8.0, tc)
    cam.data.dof.focus_distance = (Vector(cam.location) - Vector(lerpv(CAM0[1], CAM1[1], tc))).length * 0.9
    # światło: wieczorne ocieplenie na końcu
    portal.data.energy = lerp(180, 140, seg(p, 0.8, 1.0))

for f in FR:
    p = f / (N - 1)
    state(p)
    sc.render.filepath = OUT + '%s-%02d.png' % (FMT, f)
    bpy.ops.render.render(write_still=True)
    print('FRAME', FMT, f, flush=True)
