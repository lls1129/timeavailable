"""Mesh the sculpts, decimate them, keep the fine normals. -> $CAISHEN_WORK/<name>.npz   usage: python sculpt_run.py [names]"""
import os, sys, time, numpy as np, bpy
from scipy.spatial import cKDTree
from sculpt import ALL
WORK = os.environ.get('CAISHEN_WORK', '/tmp/caishen'); os.makedirs(WORK, exist_ok=True)
KEEP = dict(caishen=dict(robe=.17, gold=.15, skin=.3, hair=.2, eye=.4, dark=.18), ingot=.25, lion=.18, column_dragon=.15, ridge_dragon=.2, cat=.35, pig=.35, pineapple=.4, moonblock=.3, woodfish=.3)

def vnormals(v, f):
    n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for i in range(3): np.add.at(n, f[:, i], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)

def decimate(v, f, ratio):
    m = bpy.data.meshes.new('d'); m.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('d', m); bpy.context.collection.objects.link(o)
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    V = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', V); F = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', F)
    bpy.data.objects.remove(o); return V.reshape(-1, 3), F.reshape(-1, 3)

for name in sys.argv[1:] or ALL:
    t = time.time(); out = {}
    for part, (v, f) in ALL[name]().items():
        n = vnormals(v, f)
        if np.einsum('ij,ij->', v - v.mean(0), n) < 0: f = f[:, ::-1]; n = -n
        k = KEEP[name]; k = k[part] if isinstance(k, dict) else k; V, F = decimate(v, f, k)
        _, i = cKDTree(v).query(V, k=4); N = n[i].sum(1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        out[part + '_v'], out[part + '_n'], out[part + '_f'] = V, N.astype(np.float32), F
    np.savez(os.path.join(WORK, name + '.npz'), **out); print(name, f'{time.time() - t:.1f}s', {k[:-2]: len(a) for k, a in out.items() if k.endswith('_f')}, flush=True)
