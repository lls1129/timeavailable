"""Light the site with Cycles into vertices. A = sky plus sunlight bounces (direct sun is drawn live), B = lanterns, candles, neon.
usage: python bake.py [spp]   -> $CAISHEN_WORK/baked.npz"""
import os, sys, time, numpy as np, bpy
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
import temple as T, blend
spp = int(sys.argv[1]) if len(sys.argv) > 1 else 12

def bake(o, spp, kind='DIFFUSE', filt=('DIRECT', 'INDIRECT')):
    me = o.data; a = me.color_attributes.get('bk') or me.color_attributes.new('bk', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.context.scene.cycles.samples = spp
    if kind == 'AO': bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    else: bpy.ops.object.bake(type='DIFFUSE', pass_filter=set(filt), target='VERTEX_COLORS')
    v = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes['bk'].data.foreach_get('color', v); return v.reshape(-1, 4)[:, :3].copy()

def clean(m, L, it=2):
    """Weld split vertices, fill points buried in neighbouring geometry, then smooth along edges."""
    V, N, _, _, F = m; key = np.round(np.concatenate([V * 500, N * 1.4], 1)).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1
    cnt = np.bincount(inv, minlength=n); X = np.stack([np.bincount(inv, L[:, k], n) / cnt for k in range(3)], 1); f = inv[F]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); W = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); W = W + W.T; W.data[:] = 1
    lum = X.max(1); ref = np.percentile(lum, 60); dead = lum < ref * .012
    for _ in range(3):                                                 # grow light into dead points
        w = (~dead).astype(float); s = W @ w; g = dead & (s > 0)
        if not g.any(): break
        X[g] = (W @ (X * w[:, None]))[g] / s[g][:, None] * .55; dead = dead & ~g
    deg = np.asarray(W.sum(1)).ravel()[:, None] + 1e-9
    for _ in range(it): X = X * .5 + (W @ X) / deg * .5
    return X[inv].astype(np.float32)

if __name__ == '__main__':
    t0 = time.time(); sc = blend.reset(4); sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 4; sc.cycles.glossy_bounces = 1; sc.cycles.caustics_reflective = False; sc.render.use_persistent_data = True; sc.cycles.sample_clamp_indirect = 6; sc.render.bake.margin = 0
    B = T.build(); obs = {g: blend.obj(g, m, False) for g, m in B.items()}; P = T.props()
    for g, o in obs.items():
        if g.startswith(('neon', 'bulb')): o.visible_shadow = o.visible_diffuse = False
    for x, y, r, s in T.ANCHOR['palms']:
        for g, m in P['palm'].items(): o = blend.obj(f'{g}@palm', m, False) if f'{g}@palm' not in bpy.data.objects else bpy.data.objects[f'{g}@palm'].copy(); o.location = (x, y, 0); o.rotation_euler[2] = np.radians(r); o.scale = (s,) * 3; o.name in sc.collection.objects or sc.collection.objects.link(o)
    for m in bpy.data.materials:                                       # a diffuse bake of metal is black, so light it as if it were matt
        for n in (m.node_tree.nodes if m.use_nodes else ()):
            if n.type == 'BSDF_PRINCIPLED': n.inputs['Metallic'].default_value = 0
    out = {}
    def wipe():
        for o in [o for o in sc.collection.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    def run(tag, filt, k=1.):
        for g, o in obs.items():
            if g.split('_i')[0] in ('neon', 'bulb', 'neon_sign', 'ember'): L = np.zeros_like(B[g][0])
            else: L = bake(o, max(1, int(spp * k)), filt=filt)
            out[f'{tag}:{g}'] = L
        print(tag, f'{time.time() - t0:.0f}s', flush=True)
    blend.lights(sun=False, lamps=False, sky='dusk'); run('sky', ('DIRECT', 'INDIRECT')); wipe()
    blend.lights(sun=True, lamps=False, sky=None); run('sun', ('INDIRECT',), .75); wipe()
    blend.lights(sun=False, lamps=True, sky=None); run('lamp', ('DIRECT', 'INDIRECT'), 1.3); wipe()
    np.savez(os.path.join(T.WORK, 'raw.npz'), **out)
    fin = {}
    for g, m in B.items(): fin['A:' + g] = clean(m, out['sky:' + g] + out['sun:' + g]); fin['B:' + g] = clean(m, out['lamp:' + g])
    for o in list(sc.collection.objects): bpy.data.objects.remove(o)
    w = bpy.data.worlds.new('ao'); sc.world = w; w.light_settings.distance = 1.2
    for n, p in P.items():                                             # loose props only get their own occlusion
        os_ = {g: blend.obj(f'{g}@{n}', m, False) for g, m in p.items()}
        for g, o in os_.items(): fin[f'AO:{n}:{g}'] = clean(p[g], bake(o, 24, 'AO'), 1)[:, 0]
        for o in os_.values(): bpy.data.objects.remove(o)
    np.savez(os.path.join(T.WORK, 'baked.npz'), **fin); print('done', f'{time.time() - t0:.0f}s')
    for g in ('paving', 'floor_i', 'brocade_i', 'plaster', 'lacquer', 'skin_i'): print(g, 'A', np.percentile(fin['A:' + g].mean(1), [5, 50, 95]).round(3), 'B', np.percentile(fin['B:' + g].mean(1), [5, 50, 95]).round(3))
