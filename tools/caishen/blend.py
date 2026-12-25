"""Geometry -> Blender: used to light the site (bake) and to preview it with the real textures."""
import os, sys, numpy as np, bpy
from mathutils import Vector
import temple as T
from texlib import OUT
# group -> (texture, metres per tile, metallic, tint multiplies texture)
TEX = dict(paving=4.8, granite=2., plaster=3., lacquer=1.5, gold=.8, tile=1., wood=1.5, bronze=1.2, floor=1.2, pavers=3., sand=2., beam=1, coffer=1, bracket=1, lamps=1, brocade=1., cushion=1, signs=1, facade=1)
FLAT = dict(skin=.34, paint=.45, stucco=.8, leaf=.6, wax=.4, ash=.95, hair=.45, eye=.2, bamboo=.45, orange=.45, paper=.8, trunk=.9, palm=.55, fur=.9, glaze=.3)
EMIT = dict(lantern=('#d8200c', 1.1), neon=(None, 6.), bulb=('#ffc6dc', 6.), ember=('#ff5a10', 5.), neon_sign=(None, 4.))
SRC = dict(city='facade', neon_sign='signs'); METAL = dict(skin=.5, gold=1., bronze=.85)
base = lambda g: g[:-2] if g.endswith('_i') else g

def reset(threads=4):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = threads; return sc

def material(g, textured):
    m = bpy.data.materials.get(g) or bpy.data.materials.new(g)
    if m.get('done'): return m
    m['done'] = 1; m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']; k = base(g); s = SRC.get(k, k)
    tint = N.new('ShaderNodeVertexColor'); tint.layer_name = 'tint'; mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1.; A, B, O = mul.inputs[6], mul.inputs[7], mul.outputs[2]; L.new(tint.outputs[0], B)
    A.default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = FLAT.get(k, .5); b.inputs['Metallic'].default_value = METAL.get(k, 0.)
    if s in TEX:
        if textured:
            uv = N.new('ShaderNodeUVMap'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / TEX[s],) * 2 + (1,); L.new(uv.outputs[0], mp.inputs[0])
            a = N.new('ShaderNodeTexImage'); a.image = bpy.data.images.load(f'{OUT}/{s}_a.jpg', check_existing=True); L.new(mp.outputs[0], a.inputs[0]); L.new(a.outputs[0], A)
            if s not in ('facade',):
                n = N.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f'{OUT}/{s}_n.jpg', check_existing=True); n.image.colorspace_settings.name = 'Non-Color'; L.new(mp.outputs[0], n.inputs[0]); sp = N.new('ShaderNodeSeparateColor'); L.new(n.outputs[0], sp.inputs[0]); L.new(sp.outputs[2], b.inputs['Roughness'])
                cb = N.new('ShaderNodeCombineColor'); cb.inputs[2].default_value = 1; L.new(sp.outputs[0], cb.inputs[0]); L.new(sp.outputs[1], cb.inputs[1]); nm = N.new('ShaderNodeNormalMap'); L.new(cb.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], b.inputs['Normal'])
            if s in ('facade', 'lamps') and k != 'neon_sign': e = N.new('ShaderNodeTexImage'); e.image = bpy.data.images.load(f'{OUT}/{s}_e.jpg', check_existing=True); L.new(mp.outputs[0], e.inputs[0]); L.new(e.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 3. if s == 'lamps' else .6
            if k == 'signs': mm = N.new('ShaderNodeTexImage'); mm.image = bpy.data.images.load(f'{OUT}/signs_m.jpg', check_existing=True); mm.image.colorspace_settings.name = 'Non-Color'; L.new(mp.outputs[0], mm.inputs[0]); s2 = N.new('ShaderNodeSeparateColor'); L.new(mm.outputs[0], s2.inputs[0]); L.new(s2.outputs[0], b.inputs['Metallic'])
        else:
            im = bpy.data.images.load(f'{OUT}/{s}_a.jpg', check_existing=True); p = np.array(im.pixels[:]).reshape(-1, 4)[::97, :3]; A.default_value = (*(p ** 2.2 if p.max() <= 1 else p).mean(0), 1)
    L.new(O, b.inputs['Base Color'])
    if k in EMIT and textured: c, st = EMIT[k]; L.new(O, b.inputs['Emission Color']) if c is None else setattr(b.inputs['Emission Color'], 'default_value', (*T.col(c), 1)); b.inputs['Emission Strength'].default_value = st
    if k == 'paper' and textured: b.inputs['Emission Color'].default_value = (1, .6, .3, 1); b.inputs['Emission Strength'].default_value = .5
    return m

def obj(name, m, textured=True):
    V, N, UV, C, F = m; me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 3)); me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.normals_split_custom_set_from_vertices(N.tolist())
    uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', UV[F.ravel()].ravel()); a = me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1), np.float32)], 1).ravel())
    o = bpy.data.objects.new(name, me); me.materials.append(material(name.split('@')[0], textured)); bpy.context.scene.collection.objects.link(o); return o

def lights(sun=True, lamps=True, sky='dusk', scale=1.):
    sc = bpy.context.scene; z = np.load(os.path.join(T.WORK, 'sky.npz')); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
    if sky:
        a = z[sky]; h, wd = a.shape[:2]; full = np.zeros((wd // 2, wd, 4), np.float32); full[..., 3] = 1; rows = np.linspace(90, -90, wd // 2); src = np.clip((90 - rows) / 96 * h, 0, h - 1).astype(int); full[..., :3] = a[src]; full[rows < -1, :, :3] = a[-20].mean(0) * .35
        full = np.roll(full[:, ::-1], wd // 4, 1)                      # ours: 0 = -Y growing towards +X; Blender: -Y at u = .25, growing towards -X
        im = bpy.data.images.new('sky', wd, wd // 2, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(full[::-1].ravel()); e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = im; nt.links.new(e.outputs[0], bg.inputs[0])
    else: bg.inputs[0].default_value = (0, 0, 0, 1)
    bg.inputs[1].default_value = scale
    if sun: l = bpy.data.lights.new('sun', 'SUN'); l.energy = 11.; l.color = (1., .5, .24); l.angle = .012; o = bpy.data.objects.new('sun', l); o.rotation_euler = Vector(z['sun']).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o)
    if lamps:
        for i, (k, p, c, wt, s, aim) in enumerate(T.LIGHTS):
            l = bpy.data.lights.new(f'L{i}', {'point': 'POINT', 'spot': 'SPOT'}.get(k, 'AREA')); l.color = c / c.max(); l.energy = wt
            if k == 'point': l.shadow_soft_size = s
            elif k == 'spot': l.shadow_soft_size = s; l.spot_size = 1.15; l.spot_blend = .8
            elif k == 'area': l.size = s
            else: l.shape = 'RECTANGLE'; l.size, l.size_y = s
            o = bpy.data.objects.new(f'L{i}', l); o.location = p; sc.collection.objects.link(o)
            if aim is not None: o.rotation_euler = Vector(aim - p).to_track_quat('-Z', 'Y' if k != 'area2' else 'Z').to_euler()
            if k == 'area2':                                           # size = (horizontal, vertical)
                d = Vector(aim - p).normalized(); zc = -d; xc = Vector((0, 0, 1)).cross(zc).normalized(); yc = zc.cross(xc); from mathutils import Matrix; o.rotation_euler = Matrix((xc, yc, zc)).transposed().to_euler()

def site(textured=True, prop_objects=True):
    B = T.build(); obs = {g: obj(g, m, textured) for g, m in B.items()}; P = T.props()
    if prop_objects:
        def put(n, loc, rz=0, s=1., rx=0):
            for g, m in P[n].items(): o = obj(f'{g}@{n}', m, textured); o.location = loc; o.rotation_euler = (np.radians(rx), 0, np.radians(rz)); o.scale = (s,) * 3; obs.setdefault('props', []).append(o)
        A = T.ANCHOR; put('bell', A['bell'][0], 90); put('drum', A['drum'][0], -90); put('coinring', A['coin'][0], 90); put('ingot', A['ingot'][0], 0, .36); put('cat_body', A['cat'][0]); put('cat_head', np.array(A['cat'][0]) + [0, -.065, .285]); put('cat_tail', np.array(A['cat'][0]) + [0, .16, .03]); put('tubecup', A['sticks'][0])
        t = np.array(A['tabletop'][0]); put('pig', t + [0, 0, .02], 90, .8); put('pineapple', t + [.62, .05, .0], 0, 1.1); put('dish', t + [-.62, -.02, 0])
        for x, y, r, s in A['palms']: put('palm', (x, y, 0), r, s)
    return obs, P

CAMS = dict(start=((0, -20.5, 1.65), (0, -8, 3.4), 24), yard=((-2.2, -12.6, 1.65), (.6, 0, 3.3), 22), hall=((0, 3.2, 2.65), (0, 11, 3.1), 22), altar=((.5, 6.1, 2.6), (0, 10.7, 3.2), 26), back=((0, -6, 1.7), (-4, -30, 3.0), 22), left=((0, -8, 1.65), (-9.5, -7, 2.), 20), right=((0, -8, 1.65), (9.5, -7.5, 2.), 20), top=((-26, -32, 26), (0, -3, 2), 28))
def shoot(names, out, res=(960, 540), spp=40, threads=4):
    sc = bpy.context.scene; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.view_transform = 'AgX'; sc.render.use_persistent_data = True; sc.cycles.max_bounces = 5
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; c.sensor_width = 36; c.clip_start = .02; c.clip_end = 900
    for n in names: p, a, f = CAMS[n]; o.location = p; o.rotation_euler = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); c.lens = f; sc.render.filepath = f'{out}_{n}.png'; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    reset(int(os.environ.get('THREADS', 4))); site(); lights(scale=1.); bpy.context.scene.view_settings.exposure = float(os.environ.get('EXPOSURE', 0)); shoot(sys.argv[2:], sys.argv[1], tuple(int(a) for a in os.environ.get('RES', '960x540').split('x')), spp=int(os.environ.get('SPP', 32)))
