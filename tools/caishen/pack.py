"""Quantise geometry + baked light into assets/site.txt (base64 of raw deflate) and assets/site.json. Loader: public/caishen/js/pack.js"""
import base64, os, json, zlib, numpy as np
import temple as T
from texlib import OUT
baked = np.load(os.path.join(T.WORK, 'baked.npz')); blob = bytearray()

def zz(a): d = np.diff(a.astype(np.int64), prepend=0); return ((d << 1) ^ (d >> 63)).astype(np.uint32)
def planes(a, nb):                                                    # byte planes compress far better than interleaved words
    global blob
    for k in range(nb): blob += ((a >> (8 * k)) & 255).astype(np.uint8).tobytes()
def u16(a, lo, hi):                                                   # per-column delta coding, wraps at 16 bit
    q = np.round((a - lo) / np.maximum(hi - lo, 1e-9) * 65535).astype(np.int64)
    for k in range(a.shape[1]): d = np.diff(q[:, k], prepend=0) & 65535; planes(np.where(d > 32767, ((65536 - d) << 1) - 1, d << 1).astype(np.uint32) & 65535, 2)
def u8(a):
    for k in range(a.shape[1]): d = np.diff(a[:, k].astype(np.int64), prepend=0) & 255; planes(d.astype(np.uint32), 1)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
r5 = lambda a: [round(float(x), 5) for x in a]

def part(name, m, A, B):
    V, N, UV, C, F = m; V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1); N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1)          # Y up
    lo, hi, ul, uh = V.min(0), V.max(0), UV.min(0), UV.max(0); n = N / (np.abs(N).sum(1, keepdims=True) + 1e-9); o = n[:, :2].copy(); neg = n[:, 2] < 0
    o[neg] = (1 - np.abs(n[neg][:, [1, 0]])) * np.where(n[neg][:, :2] >= 0, 1, -1)                                          # octahedral normals
    ca = max(1e-6, float(np.percentile(A, 99.9))); cb = max(1e-6, float(np.percentile(B, 99.9))); start = len(blob)
    u16(V, lo, hi); u16(UV, ul, uh); u8(np.round(o * 127).astype(np.int64) & 255); u8(np.round(np.clip(srgb(np.clip(C, 0, 1)), 0, 1) * 255))
    u8(np.round(np.sqrt(np.clip(A / ca, 0, 1)) * 255)); u8(np.round(np.sqrt(np.clip(B / cb, 0, 1)) * 255)); planes(zz(F.ravel()), 3)
    return dict(name=name, v=len(V), i=int(F.size), lo=r5(lo), hi=r5(hi), ul=r5(ul), uh=r5(uh), a=round(ca, 5), b=round(cb, 5), o=start)

flip = lambda p: [p[0], p[2], -p[1]]
B, P = T.build(), T.props(); site = [part(g, m, baked['A:' + g], baked['B:' + g]) for g, m in B.items()]
props = {n: [part(g, m, np.repeat(baked[f'AO:{n}:{g}'][:, None], 3, 1), np.zeros((len(m[0]), 3))) for g, m in p.items()] for n, p in P.items()}
sun = np.load(os.path.join(T.WORK, 'sky.npz'))['sun']; anchors = {k: ([flip(q) for q in v] if k != 'palms' else v) for k, v in T.ANCHOR.items()}
json.dump(dict(site=site, props=props, anchors=anchors, solids=[[a, -d, c, -b] for a, b, c, d in T.SOLID], sun=r5(flip(sun)), signs=T.SIGNS), open(os.path.join(OUT, 'site.json'), 'w'), separators=(',', ':'))
c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(bytes(blob)) + c.flush(); open(os.path.join(OUT, 'site.txt'), 'wb').write(base64.b64encode(z))
print(f'{sum(s["v"] for s in site)} site verts, raw {len(blob) / 1e6:.1f} MB -> {len(z) / 1e6:.2f} MB, json {os.path.getsize(os.path.join(OUT, "site.json")) // 1024} KB')
