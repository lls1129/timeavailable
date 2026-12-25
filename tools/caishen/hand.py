"""WebXR generic hand (MIT, Amazon / @webxr-input-profiles/assets) -> assets/hand.json: smoothed mesh, skin weights, joint rest matrices.
usage: python hand.py path/to/right.glb"""
import sys, os, json, struct, base64, numpy as np, bpy
from texlib import OUT
raw = open(sys.argv[1], 'rb').read(); n = struct.unpack_from('<I', raw, 12)[0]; J = json.loads(raw[20:20 + n])
skin = J['skins'][0]; names = [J['nodes'][j]['name'] for j in skin['joints']]
acc = J['accessors'][skin['inverseBindMatrices']]; bv = J['bufferViews'][acc['bufferView']]; o = 20 + n + 8 + bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
ibm = np.frombuffer(raw, '<f4', 16 * acc['count'], o).reshape(-1, 4, 4)                     # column major, as three.js wants it
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[1]); ob = next(o for o in bpy.data.objects if o.type == 'MESH' and o.vertex_groups)
arm = ob.find_armature()
for m in list(ob.modifiers): ob.modifiers.remove(m)
import bmesh; b = bmesh.new(); b.from_mesh(ob.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(ob.data); b.free()
s = ob.modifiers.new('s', 'SUBSURF'); s.levels = 1; me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
gi = {g.index: names.index(g.name) for g in ob.vertex_groups}; V = np.array([v.co[:] for v in me.vertices]); N = np.array([v.normal[:] for v in me.vertices]); F = np.array([t.vertices[:] for t in me.loop_triangles])
up = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); V, N = up(V), up(N); I = np.zeros((len(V), 4), np.uint8); W = np.zeros((len(V), 4))
for k, v in enumerate(me.vertices):
    g = sorted(((x.weight, gi[x.group]) for x in v.groups if x.weight > 1e-3), reverse=True)[:4]
    for j, (w, i) in enumerate(g): I[k, j], W[k, j] = i, w
W = np.round(W / W.sum(1, keepdims=True) * 255).astype(np.uint8); e = lambda a, t: base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
rest = np.linalg.inv(ibm.transpose(0, 2, 1))
json.dump(dict(names=names, ibm=[[round(float(x), 6) for x in m.ravel()] for m in ibm], v=e(np.round(V * 1e5), '<i2'), n=e(np.round(N * 127), 'i1'), si=e(I, 'u1'), sw=e(W, 'u1'), f=e(F.ravel(), '<u2')), open(os.path.join(OUT, 'hand.json'), 'w'), separators=(',', ':'))
print(len(V), 'verts', os.path.getsize(os.path.join(OUT, 'hand.json')) // 1024, 'KB', V.min(0).round(3), V.max(0).round(3))
d = lambda m, a: np.round(m[:3, a], 2)
for k in ('wrist', 'index-finger-phalanx-proximal', 'index-finger-tip', 'thumb-tip'): m = rest[names.index(k)]; print(k, m[:3, 3].round(3), 'x', d(m, 0), 'y', d(m, 1), 'z', d(m, 2))
