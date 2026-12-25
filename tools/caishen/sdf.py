"""Sculpting with signed distance fields: a list of soft-blended primitives -> smooth mesh.
Each sculpt is a dict of named parts, so every material gets a crisp boundary. Units are metres, Z up, front = -Y."""
import numpy as np, numba as nb
from skimage.measure import marching_cubes

ELL, CAP, BOX, TOR, CYL, DISK = range(6)
_eye = np.eye(3)

def rot(rx=0, ry=0, rz=0):
    c, s = np.cos(np.radians([rx, ry, rz])), np.sin(np.radians([rx, ry, rz]))
    X = np.array([[1, 0, 0], [0, c[0], -s[0]], [0, s[0], c[0]]]); Y = np.array([[c[1], 0, s[1]], [0, 1, 0], [-s[1], 0, c[1]]]); Z = np.array([[c[2], -s[2], 0], [s[2], c[2], 0], [0, 0, 1]])
    return Z @ Y @ X

class Part:
    """op 0 = soft union, 1 = soft subtraction."""
    def __init__(s): s.p = []; s.disp = None
    def _add(s, t, pos, R, a, k, op, bound): s.p.append(np.concatenate([[t, op, k, bound], pos, (R if R is not None else _eye).T.ravel(), a]).astype(np.float64)); return s
    def ell(s, pos, r, R=None, k=.03, op=0): r = np.broadcast_to(np.asarray(r, float), 3); return s._add(ELL, pos, R, [*r, 0, 0, 0], k, op, r.max())
    def box(s, pos, h, rd=.01, R=None, k=.01, op=0): return s._add(BOX, pos, R, [*h, rd, 0, 0], k, op, float(np.linalg.norm(h)))
    def tor(s, pos, R0, r0, R=None, k=.01, op=0, flat=1.): return s._add(TOR, pos, R, [R0, r0, flat, 0, 0, 0], k, op, R0 + r0 * max(1, flat))
    def cyl(s, pos, r, h, rd=.01, R=None, k=.01, op=0): return s._add(CYL, pos, R, [r, h, rd, 0, 0, 0], k, op, float(np.hypot(r, h)))
    def cap(s, a, b, ra, rb=None, k=.03, op=0):              # round cone from a to b
        a, b = np.asarray(a, float), np.asarray(b, float); rb = ra if rb is None else rb
        return s._add(CAP, a, None, [*(b - a), ra, rb, 0], k, op, float(np.linalg.norm(b - a)) + max(ra, rb))
    def chain(s, pts, rs, k=.02, op=0):
        rs = np.interp(np.linspace(0, 1, len(pts)), np.linspace(0, 1, len(rs)), rs)
        for a, b, x, y in zip(pts[:-1], pts[1:], rs[:-1], rs[1:]): s.cap(a, b, x, y, k, op)
        return s
    def mirror(s, i0=0):                                      # duplicate primitives i0.. across X
        M = np.diag([-1., 1, 1])
        for p in list(s.p[i0:]):
            q = p.copy(); q[4] *= -1
            if q[0] == CAP: q[16] *= -1
            else: q[7:16] = (M @ q[7:16].reshape(3, 3).T @ M).T.ravel()
            s.p.append(q)
        return s

@nb.njit(parallel=True, fastmath=True, cache=True)
def _eval(P, xs, ys, zs):
    nx, ny, nz = len(xs), len(ys), len(zs); out = np.empty((nx, ny, nz), np.float32)
    for i in nb.prange(nx):
        for j in range(ny):
            for l in range(nz):
                d = 1e3
                for m in range(P.shape[0]):
                    p = P[m]; k = p[2]; x = xs[i] - p[4]; y = ys[j] - p[5]; z = zs[l] - p[6]
                    far = np.sqrt(x * x + y * y + z * z) - p[3]
                    if p[1] == 0:
                        if far > d + k: continue
                    elif far > k: continue
                    X = p[7] * x + p[8] * y + p[9] * z; Y = p[10] * x + p[11] * y + p[12] * z; Z = p[13] * x + p[14] * y + p[15] * z
                    a, b, c, e, f = p[16], p[17], p[18], p[19], p[20]
                    if p[0] == 0:
                        k0 = np.sqrt((X / a) ** 2 + (Y / b) ** 2 + (Z / c) ** 2); k1 = np.sqrt((X / a ** 2) ** 2 + (Y / b ** 2) ** 2 + (Z / c ** 2) ** 2)
                        q = k0 * (k0 - 1) / (k1 + 1e-9) if k0 > 1e-6 else -min(a, b, c)
                    elif p[0] == 1:
                        t = (x * a + y * b + z * c) / (a * a + b * b + c * c + 1e-12); t = min(1., max(0., t))
                        q = np.sqrt((x - a * t) ** 2 + (y - b * t) ** 2 + (z - c * t) ** 2) - (e + (f - e) * t)
                    elif p[0] == 2:
                        qx, qy, qz = abs(X) - a + e, abs(Y) - b + e, abs(Z) - c + e
                        q = np.sqrt(max(qx, 0.) ** 2 + max(qy, 0.) ** 2 + max(qz, 0.) ** 2) + min(max(qx, max(qy, qz)), 0.) - e
                    elif p[0] == 3:
                        rt = np.sqrt(X * X + Y * Y) - a; q = np.sqrt(rt * rt + (Z / c) ** 2) - b
                    else:
                        rc = np.sqrt(X * X + Y * Y) - a + c; hc = abs(Z) - b + c
                        q = np.sqrt(max(rc, 0.) ** 2 + max(hc, 0.) ** 2) + min(max(rc, hc), 0.) - c
                    if p[1] == 0:
                        h = max(k - abs(d - q), 0.) / k; d = min(d, q) - h * h * k * .25
                    else:
                        h = max(k - abs(-d - q), 0.) / k; d = max(d, -q) + h * h * k * .25
                out[i, j, l] = d
    return out

def bounds(part):
    lo = np.full(3, 1e9); hi = -lo
    for p in part.p:
        if p[1]: continue
        c = p[4:7]; b = p[3]
        if p[0] == CAP: e = c + p[16:19]; r = max(p[19:21]); lo = np.minimum(lo, np.minimum(c, e) - r); hi = np.maximum(hi, np.maximum(c, e) + r)
        elif p[0] == ELL: h = np.sqrt(((p[7:16].reshape(3, 3).T * p[16:19]) ** 2).sum(1)); lo = np.minimum(lo, c - h); hi = np.maximum(hi, c + h)
        else: lo = np.minimum(lo, c - b); hi = np.maximum(hi, c + b)
    return lo, hi

def mesh(part, res):
    """-> vertices, triangles. res = voxel size. part.disp(x, y, z) may add relief."""
    lo, hi = bounds(part); pad = res * 4 + .02; ax = [np.arange(a - pad, b + pad, res) for a, b in zip(lo, hi)]
    d = _eval(np.array(part.p), *ax)
    if part.disp:
        band = np.abs(d) < .06; i = np.nonzero(band); d[band] += part.disp(ax[0][i[0]], ax[1][i[1]], ax[2][i[2]]).astype(np.float32)
    v, f, _, _ = marching_cubes(d, 0., spacing=(res,) * 3)
    return (v + [a[0] for a in ax]).astype(np.float32), f[:, ::-1].astype(np.int32)

def merge(meshes):
    V, F, n = [], [], 0
    for v, f in meshes: V.append(v); F.append(f + n); n += len(v)
    return np.concatenate(V), np.concatenate(F)
