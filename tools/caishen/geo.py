"""Mesh builder: every shape appends to a named material group as split-normal vertices ready for vertex baking.
Coordinates: metres, Z up, the temple looks towards -Y. UVs are in metres (box projection) unless a rect is given."""
import numpy as np
from sdf import rot

sin, cos, pi = np.sin, np.cos, np.pi
G = {}                                                                 # group -> list of (V, N, UV, C, F)
M = [np.eye(4)]                                                        # transform stack

class at:
    """with at(x, y, z, rz=90, s=1): ... places everything built inside."""
    def __init__(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, s_=1.): s.m = np.eye(4); s.m[:3, :3] = rot(rx, ry, rz) @ np.diag(np.broadcast_to(s_, 3)); s.m[:3, 3] = [x, y, z]
    def __enter__(s): M.append(M[-1] @ s.m)
    def __exit__(s, *a): M.pop()

def col(c):                                                            # sRGB hex -> linear tint
    if not isinstance(c, str): return np.array(c, float)
    v = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(v < .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)

def add(g, V, N, UV, F, c=(1, 1, 1)):
    V = np.asarray(V, float).reshape(-1, 3); N = np.asarray(N, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 3); m = M[-1]; A = m[:3, :3]
    C = np.broadcast_to(col(c), V.shape).copy(); V = V @ A.T + m[:3, 3]; N = N @ np.linalg.inv(A); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    if np.linalg.det(A) < 0: F = F[:, ::-1]
    if UV is None: a = np.abs(N).argmax(1); UV = np.where((a == 0)[:, None], V[:, [1, 2]], np.where((a == 1)[:, None], V[:, [0, 2]], V[:, [0, 1]]))
    G.setdefault(g, []).append((V, N, np.asarray(UV, float).reshape(-1, 2), C, F))

def lattice(nu, nv, wrap=False):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); a = (i * nv + j).ravel(); b = a + nv; return np.concatenate([np.stack([a, b, b + 1], 1), np.stack([a, b + 1, a + 1], 1)])

def surf(g, P, UV=None, c=(1, 1, 1), flip=False, N=None):
    """P: (nu, nv, 3) grid -> smooth surface; normal = dU x dV."""
    P = np.asarray(P, float); nu, nv = P.shape[:2]
    if N is None: N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); L = np.linalg.norm(N, axis=2, keepdims=True); N = N / (L + 1e-12)
    F = lattice(nu, nv)
    if flip: N = -N; F = F[:, ::-1]
    add(g, P, N, UV, F, c)

def quad(g, o, u, v, seg=.35, uv=None, c=(1, 1, 1)):
    """Flat panel from corner o along u and v (normal u x v), cut into cells of about `seg` for the bake. uv = (u0, v0, u1, v1)."""
    o, u, v = (np.asarray(a, float) for a in (o, u, v)); nu = max(2, int(np.ceil(np.linalg.norm(u) / seg)) + 1); nv = max(2, int(np.ceil(np.linalg.norm(v) / seg)) + 1)
    s, t = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); P = o + s[..., None] * u + t[..., None] * v; n = np.cross(u, v)
    UV = None if uv is None else np.stack([uv[0] + (uv[2] - uv[0]) * s, uv[1] + (uv[3] - uv[1]) * t], -1)
    add(g, P, np.broadcast_to(n / np.linalg.norm(n), P.shape), UV, lattice(nu, nv), c)

FACES = [(0, 1, 2), (1, 2, 0), (2, 0, 1)]
def box(g, c, h, bev=.012, seg=.35, tint=(1, 1, 1), edge=None, skip='', uv=None):
    """Chamfered box, half sizes h. edge = (group, tint) of a gilded chamfer. skip drops faces, e.g. '-z'."""
    c, h = np.asarray(c, float), np.asarray(h, float); bev = min(bev, h.min() * .5); e = np.eye(3)
    for a, b, d in FACES:
        for s in (1, -1):
            if ('+' if s > 0 else '-') + 'xyz'[a] in skip: continue
            u, v = (e[b], e[d]) if s > 0 else (e[d], e[b]); hu, hv = (h[b], h[d]) if s > 0 else (h[d], h[b]); o = c + s * e[a] * h[a] - u * (hu - bev) - v * (hv - bev)
            quad(g, o, u * 2 * (hu - bev), v * 2 * (hv - bev), seg, uv, tint)
    if bev <= 0: return
    eg, et = edge or (g, tint)
    for a, b, d in FACES:                                              # 12 chamfers, shaded round
        for sb in (1, -1):
            for sd in (1, -1):
                p, q = c + e[b] * sb * h[b] + e[d] * sd * (h[d] - bev), c + e[b] * sb * (h[b] - bev) + e[d] * sd * h[d]; w = e[a] * (h[a] - bev)
                V = [p - w, p + w, q + w, q - w]; N = [e[b] * sb, e[b] * sb, e[d] * sd, e[d] * sd] if not edge else [(e[b] * sb + e[d] * sd) / 2 ** .5] * 4
                F = [[0, 1, 2], [0, 2, 3]]; F = F if np.dot(np.cross(V[1] - V[0], V[2] - V[0]), e[b] * sb + e[d] * sd) > 0 else [f[::-1] for f in F]; add(eg, V, N, None, F, et)

def lathe(g, prof, n=32, c=(1, 1, 1), a0=0., a1=2 * pi, uvs=1., sharp=40):
    """Revolve [(r, z), ...] about Z; creases sharper than `sharp` degrees are split."""
    p = np.asarray(prof, float); runs = [[p[0]]]
    for i in range(1, len(p)):
        runs[-1].append(p[i])
        if i < len(p) - 1:
            a, b = p[i] - p[i - 1], p[i + 1] - p[i]
            if np.degrees(np.arccos(np.clip(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-12), -1, 1))) > sharp: runs.append([p[i]])
    t = np.linspace(a0, a1, n + 1); L = 0.
    for r in runs:
        r = np.array(r); d = np.gradient(r, axis=0); nr = np.stack([d[:, 1], -d[:, 0]], 1); nr /= np.linalg.norm(nr, axis=1, keepdims=True) + 1e-12
        s = L + np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(r, axis=0), axis=1))]); L = s[-1]; rm = max(.05, r[:, 0].max())
        P = np.stack([r[None, :, 0] * cos(t)[:, None], r[None, :, 0] * sin(t)[:, None], np.broadcast_to(r[None, :, 1], (n + 1, len(r)))], -1)
        N = np.stack([nr[None, :, 0] * cos(t)[:, None], nr[None, :, 0] * sin(t)[:, None], np.broadcast_to(nr[None, :, 1], (n + 1, len(r)))], -1)
        k = max(1, round(2 * pi * rm / uvs)) if a1 - a0 > 6 else rm * (a1 - a0); UV = np.stack(np.broadcast_arrays(t[:, None] / (2 * pi) * k * uvs, s[None]), -1); add(g, P, N, UV, lattice(n + 1, len(r)), c)

def tube(g, path, r, n=8, c=(1, 1, 1), cap=True):
    """Sweep a circle (radius scalar or per point) along a polyline."""
    p = np.asarray(path, float); r = np.broadcast_to(np.asarray(r, float), len(p)); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-12
    u = np.zeros_like(p); w = np.array([0, 0, 1.]) if abs(d[0][2]) < .9 else np.array([1., 0, 0])
    for i in range(len(p)): w = w - d[i] * (w @ d[i]); w = w / (np.linalg.norm(w) + 1e-12); u[i] = w
    v = np.cross(d, u); t = np.linspace(0, 2 * pi, n + 1); N = u[:, None] * cos(t)[None, :, None] + v[:, None] * sin(t)[None, :, None]; P = p[:, None] + N * r[:, None, None]
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); UV = np.stack(np.broadcast_arrays(t[None] / 6.283 * max(.1, 6.283 * r.max()), s[:, None]), -1)
    F = lattice(len(p), n + 1)[:, ::-1]; add(g, P, N, UV, F, c)
    if cap:
        for i, s_ in ((0, -1), (-1, 1)):
            if r[i] > .003: q = np.vstack([p[i], P[i][:-1]]); k = np.arange(1, n + 1); f = np.stack([0 * k, k, k % n + 1], 1); add(g, q, np.broadcast_to(d[i] * s_, q.shape), None, f if s_ > 0 else f[:, ::-1], c)

def ball(g, c, r, n=12, tint=(1, 1, 1), m=None):
    m = m or n // 2; a = np.linspace(-pi / 2, pi / 2, m + 1); r = np.broadcast_to(np.asarray(r, float), 3)
    with at(*c, s_=r): lathe(g, np.stack([cos(a).clip(0), sin(a)], 1), n, tint, sharp=180)

def disc(g, c, r, n=24, normal=1, tint=(1, 1, 1), rings=3, uv=None):
    t = np.linspace(0, 2 * pi, n + 1); q = np.linspace(0, 1, rings + 1); P = np.stack([c[0] + r * q[:, None] * cos(t), c[1] + r * q[:, None] * sin(t), np.full((rings + 1, n + 1), c[2])], -1)
    UV = None if uv is None else np.stack([uv[0] + uv[2] * (.5 + .5 * q[:, None] * cos(t)), uv[1] + uv[3] * (.5 + .5 * q[:, None] * sin(t))], -1); surf(g, P, UV, tint, normal < 0, np.broadcast_to([0, 0, 1.], P.shape))

def sculpt(g, z, part, c=(1, 1, 1), uvk=1.):
    V, N, F = z[part + '_v'], z[part + '_n'], z[part + '_f']; add(g, V, N, None, F, c)
    v, n, uv, cc, f = G[g][-1]; G[g][-1] = (v, n, uv * uvk, cc, f)

def merged(g):
    n = 0; out = [[], [], [], [], []]
    for V, N, UV, C, F in G[g]:
        for o, a in zip(out, (V, N, UV, C, F + n)): o.append(a)
        n += len(V)
    V, N, UV, C, F = (np.concatenate(o) for o in out)
    a = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); F = F[a > 1e-10]
    use = np.zeros(len(V), bool); use[F] = True; k = np.cumsum(use) - 1
    return V[use].astype(np.float32), N[use].astype(np.float32), UV[use].astype(np.float32), C[use].astype(np.float32), k[F].astype(np.int32)
