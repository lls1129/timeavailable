"""The whole site as code: seafront promenade, gate, courtyard, hall, altar. Groups ending in _i sit inside the hall.
build() fills geo.G; LIGHTS and ANCHOR are filled on the way."""
import json, os, numpy as np
from geo import *
WORK = os.environ.get('CAISHEN_WORK', '/tmp/caishen'); HERE = os.path.dirname(__file__)
SIGNS = json.load(open(os.path.join(HERE, 'signs.json')))
LIGHTS, ANCHOR, SOLID = [], {}, []                                      # (kind, pos, colour, watts, size, aim); named points; colliders (x0, y0, x1, y1)
FL = 1.0                                                               # hall floor height
RED, GOLD, BLUE, GREEN, CREAM = '#a4211a', '#ffc867', '#164f86', '#1b7357', '#e9dcc0'
load = lambda n: np.load(os.path.join(WORK, n + '.npz'))
def wp(*p): return (M[-1] @ np.array([*p, 1.]))[:3]
def anchor(k, *p): ANCHOR.setdefault(k, []).append([round(float(v), 3) for v in wp(*p)])
def solid(x0, y0, x1, y1): a = np.array([wp(x, y, 0) for x in (x0, x1) for y in (y0, y1)]); SOLID.append([round(float(v), 2) for v in (*a[:, :2].min(0), *a[:, :2].max(0))])
def light(p, c, w, r=.06): LIGHTS.append(('point', wp(*p), col(c), w, r, None))
def rect(n, inset=0): x, y, w, h = SIGNS[n]; return ((x + inset) / 2048, 1 - (y + h - inset) / 2048, (x + w - inset) / 2048, 1 - (y + inset) / 2048)
def sign(n, w, h, d=.05, i='', frame=True, glow=False):
    """Board centred on the origin, face towards -Y."""
    if frame: box('wood' + i, [0, d / 2 + .004, 0], [w / 2 + .03, d / 2, h / 2 + .03], .012)
    quad(('neon_sign' if glow else 'signs') + i, [-w / 2, 0, -h / 2], [w, 0, 0], [0, 0, h], .3, rect(n, 2))

# ---------- roofs ----------
def roof(a, b, ta, tb, H, lift=.8, ext=.35, tint='#d08a1e', sp=.26, beasts=4, i='', over=1.5, thick=.13, raft=True):
    """Hipped roof with concave slopes and swept corners. (a, b) half eave, (ta, tb) half ridge; origin at eave height."""
    r = np.random.default_rng(int(a * 100)); f = lambda t: .52 * t + .48 * t * t
    def pos(side, w, t, dz):                                          # side 0 = front/back, 1 = ends; w = signed metres along the eave
        A, B, TA, TB = (a, b, ta, tb) if side == 0 else (b, a, tb, ta); u = np.abs(w) / np.maximum(1e-6, A - (A - TA) * t); k = np.clip(u, 0, 1) ** 6 * (1 - t) ** 2
        return w + np.sign(w) * ext * k, -(B - (B - TB) * t) - ext * k, H * f(t) + lift * k + dz
    for side in (0, 1):
        A, TA, B, TB = (a, ta, b, tb) if side == 0 else (b, tb, a, ta); n = int(round(2 * A / sp)); pr = np.array([0, .24, .31, .4, .5, .6, .69, .76]); hh = np.array([0, .004, .046, .082, .094, .082, .046, .004])
        w = np.concatenate([(k + pr) * sp - A for k in range(n)] + [[A]]); w *= A / abs(w[0]); dz = np.concatenate([np.tile(hh, n), [0]]); q = np.linspace(0, 1, 8)[None]
        tm = np.clip((A - np.abs(w)) / (A - TA + 1e-9), 0, 1)[:, None]; t = q * tm; x, y, z = pos(side, w[:, None], t, dz[:, None]); tone = np.repeat(r.uniform(.78, 1.12, n), 8); tone = np.append(tone, 1.)[:, None] * np.ones((1, 8))
        slope = t * np.hypot(B - TB, H); P = np.stack([x, y, z], -1); UV = np.stack([np.broadcast_to(w[:, None], x.shape), slope], -1); C = (tone[..., None] * col(tint)).reshape(-1, 3)
        q5 = np.linspace(0, 1, 5)[None]; ws = np.linspace(-A, A, 25); t5 = q5 * np.clip((A - np.abs(ws)) / (A - TA + 1e-9), 0, 1)[:, None]; sx, sy, sz = pos(side, ws[:, None], t5, -thick); S = np.stack([sx, sy, sz], -1)
        ex, ey, ez = pos(side, ws, 0 * ws, 0.); E = np.stack([np.stack([ex, ey, ez + .01], -1), np.stack([ex, ey, ez - thick], -1)], 1)
        for rz in ((0, 180) if side == 0 else (90, -90)):
            with at(rz=rz):
                surf('tile' + i, P, UV, C); surf('paint' + i, S, None, '#7d1b14', True); surf('gold' + i, E, None, '#e2a844', True)
                for k in range(n):                                    # antefix discs
                    x0 = w[k * 8 + 4]; X, Y, Z = pos(side, x0, 0., .045)
                    with at(X, Y - .012, Z, rx=90): lathe('gold' + i, [(.068, -.02), (.06, .012), (.035, .002), (0, .014)], 7, sharp=180)
                if raft:
                    m = int(2 * (A - .5) / .34)
                    for k in range(m + 1):
                        x0 = -(A - .5) + 2 * (A - .5) * k / m; t1 = min(over / (B - TB + 1e-9), max(.02, (A - abs(x0)) / (A - TA + 1e-9))); X, Y, Z = pos(side, x0, .02, -thick - .05); X1, Y1, Z1 = pos(side, x0, t1, -thick - .05)
                        L = np.hypot(Y1 - Y, Z1 - Z)
                        with at((X + X1) / 2, (Y + Y1) / 2, (Z + Z1) / 2, rx=np.degrees(np.arctan2(Z1 - Z, Y1 - Y))): box('paint' + i, [0, 0, 0], [.045, L / 2, .045], 0, 2., '#2a6e58'); box('paint' + i, [0, -L / 2 - .004, 0], [.046, .004, .046], 0, 2., '#e0b04a')
    t = np.linspace(-.0, 1, 14)
    for sx in (1, -1):
        for sy in (1, -1):                                             # hip ridges, their upswept tips and the little procession
            x, y, z = pos(0, (a - (a - ta) * t), t, .1); P = np.stack([x * sx, y * sy, z], 1); d = P[0] - P[1]; d /= np.linalg.norm(d); tip = [P[0] + d * .5 + [0, 0, .34], P[0] + d * .3 + [0, 0, .12]]
            tube('tile' + i, np.vstack([tip, P]), np.concatenate([[.02, .075], np.full(14, .1)]), 8, '#a9650f'); tube('gold' + i, np.vstack([tip, P]) + [0, 0, .09], .028, 6)
            for k in range(beasts):
                g = P[0] + (P[3] - P[0]) * (k * .24 + .1); s_ = .8 + .1 * (k == 0); ball('gold' + i, g + [0, 0, .19 * s_], [.06, .06, .1], 6, m=4); ball('gold' + i, g + [d[0] * .05, d[1] * .05, .32 * s_], .05, 6, m=3)
    return H

def ridge(L, i='', dragons=True, s=1.):
    box('tile' + i, [0, 0, .12 * s], [L + .1, .12 * s, .16 * s], .02, 1., '#b06a12'); box('gold' + i, [0, 0, .34 * s], [L + .04, .07 * s, .08 * s], .02, 1.); box('tile' + i, [0, 0, .46 * s], [L + .12, .11 * s, .05 * s], .02, 1., '#b06a12')
    for x in np.arange(-L + .2, L, .42 * s): ball('gold' + i, [x, -.07 * s, .34 * s], [.12 * s, .03, .055 * s], 10); ball('gold' + i, [x, .07 * s, .34 * s], [.12 * s, .03, .055 * s], 8)
    for k in (1, -1):                                                 # curling finials
        t = np.linspace(0, 1, 26); an = -1.2 + 5.6 * t; q = .42 * s * (1 - .7 * t); P = np.stack([k * (L + .02 - .1 * s + q * cos(an)), 0 * t, .75 * s + q * sin(an)], 1); tube('gold' + i, P, np.linspace(.13, .035, 26) * s, 8)
        for j in range(3): tube('gold' + i, [[k * (L + .15 * s), 0, (.5 + j * .2) * s], [k * (L + .34 * s), 0, (.62 + j * .22) * s], [k * (L + .42 * s), 0, (.85 + j * .22) * s]], [.06 * s, .045 * s, .008], 6)
    if dragons:
        z = load('ridge_dragon')
        for k in (1, -1):
            with at(-k * L * .52, 0, .5 * s, s_=(k * 1.25 * s, 1.25 * s, 1.25 * s)): sculpt('gold' + i, z, 'gold')
        with at(0, 0, .5 * s):
            ball('gold' + i, [0, 0, .62 * s], .2 * s, 18); tube('gold' + i, [[0, 0, 0], [0, 0, .5 * s]], [.1 * s, .05 * s], 8)
            for a in range(9): t = a * 2 * pi / 9; tube('gold' + i, [[.17 * s * cos(t), 0, .62 * s + .17 * s * sin(t)], [.3 * s * cos(t + .25), 0, .62 * s + .32 * s * sin(t + .25)], [.38 * s * cos(t + .1), 0, .62 * s + .46 * s * sin(t + .1)]], [.045 * s, .032 * s, .004], 5)

BL, GR = (0, 0, .5, 1), (.5, 0, 1, 1)
def dougong(i='', s=1.):
    b = lambda c, h, k: box('bracket' + i, np.array(c) * s, np.array(h) * s, 0, 2., uv=k)
    b([0, 0, .07], [.13, .13, .07], BL); b([0, 0, .2], [.36, .055, .06], GR); b([0, -.17, .2], [.055, .33, .06], GR)
    for x, y in ((.31, 0), (-.31, 0), (0, -.42)): b([x, y, .3], [.075, .075, .04], BL)
    b([0, 0, .4], [.5, .055, .06], BL); b([0, -.42, .4], [.36, .055, .06], GR); b([0, -.36, .4], [.055, .52, .06], BL)
    for x, y in ((.31, -.42), (-.31, -.42), (0, -.78)): b([x, y, .5], [.075, .075, .04], GR)
    b([0, -.78, .6], [.4, .055, .06], BL); b([0, -.42, .6], [.5, .055, .06], GR); b([0, -.45, .6], [.05, .62, .055], GR)
    with at(0, -.98 * s, .19 * s, rx=24): box('bracket' + i, [0, 0, 0], [.04 * s, .2 * s, .035 * s], 0, 2., uv=BL)

def beam(x0, x1, y, z, h, d, i=''):
    """Painted architrave seen from front, back and below; origin row runs along X."""
    L = x1 - x0; box('wood' + i, [(x0 + x1) / 2, y, z], [L / 2, d / 2, h / 2], .015, .5, skip='-y+y-z')
    quad('beam' + i, [x0, y - d / 2, z - h / 2], [L, 0, 0], [0, 0, h], .3, (0, 0, 1, 1)); quad('beam' + i, [x1, y + d / 2, z - h / 2], [-L, 0, 0], [0, 0, h], .3, (0, 0, 1, 1)); quad('beam' + i, [x0, y + d / 2, z - h / 2], [L, 0, 0], [0, -d, 0], .3, (0, .2, 1, .8))

def column(x, y, z0, z1, r=.25, i='', base=True, block=False):
    with at(x, y, 0):
        if base: lathe('granite' + i, [(r * 1.75, z0), (r * 1.75, z0 + .07), (r * 1.6, z0 + .1), (r * 1.72, z0 + .19), (r * 1.55, z0 + .28), (r * 1.15, z0 + .33), (r, z0 + .34)], 24)
        n = max(4, int((z1 - z0) / .3)); lathe('lacquer' + i, [(r, z) for z in np.linspace(z0 + (.33 if base else 0), z1, n)], 24, uvs=1.5)
        for z, h in ((z1 - .42, .035), (z1 - .16, .05), (z0 + .42, .03)): lathe('gold' + i, [(r + .002, z - h), (r + .022, z - h * .6), (r + .022, z + h * .6), (r + .002, z + h)], 24)
    if block: solid(x - r - .1, y - r - .1, x + r + .1, y + r + .1)

def lantern(x, y, z, s=.32, i='', drop=.4, w=22, lit=True, n=20):
    with at(x, y, z):
        a = np.linspace(-1.25, 1.25, 11); lathe('lantern' + i, [(s * cos(t) ** .75, s * .82 * sin(t)) for t in a], n, sharp=180, uvs=1.)
        for k in (1, -1): lathe('gold' + i, sorted([(s * .36, k * s * .84), (s * .42, k * s * .72), (s * .3, k * s * .72)], key=lambda q: q[1]) if k > 0 else [(s * .3, -s * .72), (s * .42, -s * .72), (s * .36, -s * .84), (0, -s * .84)][::-1], 12)
        tube('paint' + i, [[0, 0, s * .8], [0, 0, s * .8 + drop]], .008, 4, '#2a1a10', False); lathe('brocade' + i, [(.012, -s * .84 - s * 1.15), (s * .15, -s * .84 - s * 1.1), (s * .1, -s * .84 - s * .3), (.02, -s * .84)], 8, uvs=.3); ball('gold' + i, [0, 0, -s * .95], s * .1, 8)
        if lit: light([0, 0, 0], '#ff9040', w, s * .7); anchor('lantern' + i, 0, 0, 0)

def lattice_leaf(w, h, i='', solid_h=.32, paper=True):
    """Lattice door leaf in the XZ plane, origin bottom centre, front -Y."""
    g = 'wood' + i; e = ('gold' + i, (1, 1, 1)); f = .05; b = lambda c, hh, **k: box(g, c, hh, k.pop('bev', 0), 1., **k)
    for x in (-w / 2 + f / 2, w / 2 - f / 2): b([x, 0, h / 2], [f / 2, .03, h / 2], bev=.006)
    hs = h * solid_h
    for z in (f / 2, hs, hs + .16, h - f / 2): b([0, 0, z], [w / 2 - f, .028, f / 2], bev=.006)
    b([0, .004, hs / 2], [w / 2 - f, .012, hs / 2]); box('gold' + i, [0, -.012, hs / 2 + .01], [w / 2 - f - .05, .008, hs / 2 - .09], .008, 1.); b([0, -.02, hs / 2 + .01], [w / 2 - f - .075, .008, hs / 2 - .115]); ball('gold' + i, [0, -.026, hs / 2 + .01], [w * .2, .02, w * .2], 14)
    z0, z1 = hs + .19, h - f; nx = 4; nz = int(round((z1 - z0) / ((w - 2 * f) / nx)))
    for k in range(1, nx): b([-w / 2 + f + (w - 2 * f) * k / nx, 0, (z0 + z1) / 2], [.011, .014, (z1 - z0) / 2])
    for k in range(1, nz): b([0, 0, z0 + (z1 - z0) * k / nz], [w / 2 - f, .013, .011])
    for a in range(nx):
        for c in range(nz):
            if (a + c) % 2 == 0: ball('gold' + i, [-w / 2 + f + (w - 2 * f) * (a + .5) / nx, -.004, z0 + (z1 - z0) * (c + .5) / nz], [.028, .012, .028], 6, m=3)
    if paper: quad('paper' + i, [-w / 2 + f, .016, z0], [w - 2 * f, 0, 0], [0, 0, z1 - z0], .4); quad('paper' + i, [w / 2 - f, .018, z0], [-(w - 2 * f), 0, 0], [0, 0, z1 - z0], .4)

def balustrade(x0, x1, y, z, rz=0):
    n = max(1, int(round((x1 - x0) / 1.25))); s = (x1 - x0) / n
    for k in range(n + 1):
        x = x0 + s * k; box('granite', [x, y, z + .5], [.085, .085, .5], .02); lathe_at('granite', x, y, z + 1., [(.05, 0), (.085, .03), (.1, .1), (.075, .17), (.03, .22), (0, .23)], 12)
        if k < n: box('granite', [x + s / 2, y, z + .34], [s / 2 - .085, .045, .3], .02); box('granite', [x + s / 2, y, z + .82], [s / 2 - .085, .06, .055], .025); ball('granite', [x + s / 2, y - .046, z + .36], [s * .28, .02, .16], 16); ball('granite', [x + s / 2, y, z + .7], [.05, .05, .07], 10)
def lathe_at(g, x, y, z, prof, n=24, c=(1, 1, 1), **k):
    with at(x, y, z): lathe(g, prof, n, c, **k)

# ---------- pieces ----------
def hall():
    X, Y0, Y1 = 9.5, .5, 13.6; zc = FL + 4.5
    quad('granite', [-X, Y0, FL], [2 * X, 0, 0], [0, 3.7, 0], .3); quad('floor_i', [-8.1, 4.2, FL], [16.2, 0, 0], [0, 8.5, 0], .22)
    for s in (1, -1): quad('granite', [s * 8.1 if s > 0 else -X, 4.2, FL], [X - 8.1, 0, 0], [0, Y1 - 4.2, 0], .5)
    for x0, x1 in ((-X, -3.9), (3.9, X)):                              # moulded platform
        L = x1 - x0; c = (x0 + x1) / 2
        for z, h, o in ((.08, .08, .1), (.24, .08, .04), (.55, .23, -.04), (.83, .05, .03), (.94, .06, .1)): box('granite', [c, Y0 + .3, z], [L / 2 + o * 0, .3 + o, h], .03, .4, skip='+y')
        for k in range(int(L / 1.1)): ball('granite', [x0 + .6 + k * 1.1, Y0 + .045, .55], [.36, .03, .13], 16)
        balustrade(x0 + .1, x1 - .1, Y0 + .18, FL); solid(x0, Y0 - .1, x1, Y0 + .4)
    for s in (1, -1): box('granite', [s * (X - .15), (Y0 + Y1) / 2 + .3, .5], [.15, (Y1 - Y0) / 2, .5], .03, .5); solid(s * X - .3, Y0, s * X + .3, Y1)
    for k in range(6): z = FL * (k + 1) / 6; y = Y0 - (5 - k) * .32 - .16; box('granite', [0, y + .16, z - FL / 12], [3.55, .32, FL / 12], .018, .3)
    for s in (1, -1):
        with at(s * 3.72, Y0 - .86, .5, rx=np.degrees(np.arctan2(1, 1.92))): box('granite', [0, 0, 0], [.17, 1.12, .1], .03, .3)
        box('granite', [s * 3.72, Y0 - .5, .28], [.15, .55, .28], .02); box('granite', [s * 3.72, Y0 - 1.95, .13], [.2, .2, .13], .03); solid(s * 3.72 - .2, Y0 - 2.1, s * 3.72 + .2, Y0 + .1)
    cx = (2.2, 5.2, 8.); z = load('column_dragon')
    for x in cx:
        for s in (1, -1):
            for y in (1.8, 4.2, 12.6): column(s * x, y, FL, zc, block=True)
    for s in (1, -1):
        with at(s * 2.2, 1.8, FL + .28, s_=(s * 1., 1, 1.02)): sculpt('gold', z, 'gold')
    pts = [-8, -5.2, -2.2, 2.2, 5.2, 8]
    for a, b in zip(pts[:-1], pts[1:]):
        beam(a + .2, b - .2, 1.8, zc - .3, .5, .24); beam(a + .2, b - .2, 1.8, zc - .92, .3, .16); beam(a + .2, b - .2, 4.2, zc - .3, .5, .24)
        for k in range(int((b - a) / .32) - 1): lathe_at('gold', a + .45 + k * .32, 1.8, zc - .74, [(.0, 0), (.04, .03), (.045, .1), (.02, .19)], 8)
        for s, x in ((1, a + .24), (-1, b - .24)):                     # carved spandrels under the beam
            for q, r in ((.5, .03), (.34, .028), (.2, .025)): t = np.linspace(0, 1.57, 8); tube('gold', np.stack([x + s * q * (1 - sin(t)) , 0 * t + 1.8, zc - 1.07 - q * (1 - cos(t))], 1), r, 6)
    for s in (1, -1):
        with at(s * 8, 3., 0, rz=90): beam(-1., 1., 0, zc - .3, .5, .24)
        with at(s * 8, 8.4, 0, rz=90): beam(-4., 4., 0, zc - .3, .5, .24)
    for x in np.concatenate([np.linspace(-7.4, 7.4, 15)]):
        with at(x, 1.8, zc - .04): dougong()
    for s in (1, -1):
        for y in np.linspace(2.6, 12., 9):
            with at(s * 8, y, zc - .04, rz=90 * s): dougong()
        with at(s * 8, 1.8, zc - .04, rz=45 * s): dougong(s=1.12)
    # porch ceiling, side walls
    quad('coffer', [-7.9, 4.2, zc + .45], [15.8, 0, 0], [0, -2.3, 0], .4, (0, 0, 17.5, 2.55))
    for s in (1, -1):
        x = s * 8.1; quad('plaster', [x, 4.2 if s > 0 else 12.8, FL + .5], [0, 8.6 * s, 0], [0, 0, 4.], .4); box('granite', [x - s * .02, 8.5, FL + .25], [.06, 4.3, .25], .02, .5); solid(min(x, x - s * .4), 4.2, max(x, x - s * .4), 12.8)
    # front line: open centre, lattice leaves either side, windows at the ends
    dh = zc - .56 - FL
    for s in (1, -1):
        with at(s * 1.95, 4.2, FL): 
            for k, (dx, dy, a) in enumerate(((0, .37, 90 * s), (-s * .05, 1.1, 88 * s))):
                with at(dx, dy, 0, rz=a): lattice_leaf(.72, dh, paper=k >= 0)
        for k in range(4):
            with at(s * (2.45 + .3125 + k * .625), 4.2, FL): lattice_leaf(.62, dh)
        solid(s * 3.7 - 1.35, 4.05, s * 3.7 + 1.35, 4.35); solid(s * 1.95 - .12, 4.1, s * 1.95 + .12, 5.7); solid(s * 6.6 - 1.5, 4.0, s * 6.6 + 1.5, 4.4)
        box('plaster', [s * 6.6, 4.2, FL + .55], [1.16, .14, .55], .01, .3); box('granite', [s * 6.6, 4.18, FL + 1.13], [1.2, .2, .05], .02)
        for k in range(3):
            with at(s * (5.44 + .386 + k * .772), 4.2, FL + 1.18): lattice_leaf(.76, dh - 1.18, solid_h=.02)
    # roofs
    with at(0, 7.2, zc + .62):
        roof(10.4, 8.0, 7.2, 4.8, 1.55, 1.0, .45, over=1.9)
    with at(0, 7.2, zc + 2.1):
        box('lacquer', [0, 0, .35], [7.2, 4.8, .5], .01, .6)
        for a, b in zip(np.linspace(-7.2, 7.2, 5)[:-1], np.linspace(-7.2, 7.2, 5)[1:]): beam(a, b, -4.85, .62, .42, .1)
        for x in np.linspace(-6.8, 6.8, 13):
            with at(x, -4.85, .84): dougong(s=.95)
        for s in (1, -1):
            with at(s * 7.2, 0, 0, rz=90 * s):
                beam(-4.8, 4.8, -.05, .62, .42, .1)
                for y in np.linspace(-4.2, 4.2, 8):
                    with at(y, -.05, .84): dougong(s=.95)
            with at(s * 7.2, -4.85, .84, rz=45 * s): dougong(s=1.05)
        with at(0, -5.62, .52, rx=-12): sign('temple', 3.5, 1.367, .1); box('gold', [0, .03, .76], [1.9, .05, .05], .02); box('gold', [0, .03, -.76], [1.9, .05, .05], .02); [box('gold', [q * 1.84, .03, 0], [.05, .05, .76], .02) for q in (1, -1)]
        with at(0, 0, 1.36):
            roof(9.0, 6.5, 5.2, .06, 3.1, 1.15, .5, over=1.7)
            with at(0, 0, 3.05): ridge(5.2)
    light([0, -.6 + 2, zc + 2.1], '#ffc890', 60, .3); LIGHTS.append(('area', np.array([0, -1.6, zc + 1.2]), col('#ffd9a8'), 160, 2.4, np.array([0, 1.2, zc + 2.9])))
    for x in (-3.7, -1.25, 1.25, 3.7): lantern(x, 1.75, zc - 1.6, .36, drop=.75, w=34)
    for x in (-6.6, 6.6): lantern(x, 1.75, zc - 1.5, .3, drop=.7, w=26)

def interior():
    zc = FL + 4.5
    quad('wood_i', [-8.0, 12.55, FL], [16., 0, 0], [0, 0, 4.9], .35); quad('plaster', [8.1, 12.75, 0], [-16.2, 0, 0], [0, 0, 5.6], .8)
    for s in (1, -1):
        x = s * 7.95; y0, y1 = (5.1, 12.1)
        quad('wood_i', [x, 12.6 if s > 0 else 4.2, FL], [0, -8.4 * s, 0], [0, 0, 4.9], .4); a, b = (y1, y0) if s > 0 else (y0, y1); quad('lamps_i', [x - s * .06, a, FL + .8], [0, b - a, 0], [0, 0, 3.2], .3, (0, 0, 7, 3.2))
        for z in (FL + .74, FL + 4.06): box('gold_i', [x - s * .08, 8.6, z], [.08, 3.56, .06], .02, .5)
        for y in (5.04, 8.6, 12.16): box('gold_i', [x - s * .08, y, FL + 2.4], [.08, .06, 1.7], .02, .5)
        box('wood_i', [x - s * .25, 8.6, FL + .33], [.25, 3.7, .33], .02, .4); solid(min(x, x - s * .55), 4.8, max(x, x - s * .55), 12.4)
        LIGHTS.append(('area2', np.array([x - s * .12, 8.6, FL + 2.4]), col('#ffab52'), 130, (3.2, 7.), np.array([x - s * 3, 8.6, FL + 2.4])))
    quad('wood_i', [8., 4.34, zc - .56], [-16., 0, 0], [0, 0, .95], .4)
    quad('coffer_i', [-8, 12.6, zc + .32], [16, 0, 0], [0, -8.4, 0], .4, (0, 0, 17.78, 9.33))
    for k in range(10): box('lacquer_i', [-8 + 1.8 * k - .1, 8.4, zc + .27], [.05, 4.2, .07], .01, .6)
    for k in range(6): box('lacquer_i', [0, 4.4 + 1.6 * k, zc + .27], [8, .05, .065], .01, .6)
    for s in (1, -1):
        for y in (6.6, 10.4): column(s * 4.1, y, FL, zc + .25, .22, '_i', block=True)
        with at(s * 4.1, 6.6 - .235, FL + 2.35, rx=0): sign(f'couplet{0 if s > 0 else 1}', .46, 2.84, .03, '_i')
        with at(s * 2.75, 12.42, FL + 2.6): sign(f'scroll{0 if s > 0 else 1}', .62, 2.53, .03, '_i')
    beam(-3.88, 3.88, 6.6, zc - .1, .5, .24, '_i'); beam(-3.88, 3.88, 10.4, zc - .1, .5, .24, '_i')
    for s in (1, -1): beam(min(s * 4.32, s * 7.9), max(s * 4.32, s * 7.9), 6.6, zc - .1, .5, .2, '_i')
    with at(0, 6.42, zc - .72, rx=-14): sign('hall', 2.7, .87, .07, '_i'); [box('gold_i', [0, .03, q * .5], [1.45, .045, .045], .02) for q in (1, -1)]; [box('gold_i', [q * 1.42, .03, 0], [.045, .045, .5], .02) for q in (1, -1)]
    # dais, throne, halo, god
    e = ('gold_i', (1, 1, 1))
    for z, w, d, h in ((.12, 2.3, 1.75, .12), (.34, 2.1, 1.55, .1), (.62, 1.95, 1.4, .18), (.9, 2.1, 1.55, .1)): box('lacquer_i', [0, 11., FL + z], [w, d, h], .03, .35, edge=e, skip='+y')
    for k in range(17): ball('gold_i', [-1.84 + k * .23, 9.58, FL + .62], [.1, .05, .15], 10)
    for k in range(18): ball('gold_i', [-1.95 + k * .23, 9.44, FL + .34], [.085, .045, .07], 8)
    solid(-2.35, 9.2, 2.35, 12.6); B = FL + 1.
    with at(0, 10.75, B):
        z = load('caishen')
        for p, g, c, k in (('robe', 'brocade_i', (1, 1, 1), 2.7), ('gold', 'gold_i', (1, 1, 1), 2.), ('skin', 'skin_i', '#f3b562', 1.2), ('hair', 'hair_i', '#15100e', 3.), ('eye', 'eye_i', '#f2ead8', 1), ('dark', 'hair_i', '#1b1616', 2.)): sculpt(g, z, p, c, k)
        box('lacquer_i', [0, .16, .23], [.78, .5, .23], .03, .3, edge=e); box('lacquer_i', [0, .62, .82], [.8, .07, .82], .03, .3, edge=e)
        for s in (1, -1):                                              # dragon-arm throne
            box('lacquer_i', [s * .84, .12, .72], [.07, .46, .28], .03, .3, edge=e); tube('gold_i', [[s * .84, .5, 1.03], [s * .84, 0, 1.05], [s * .84, -.36, 1.03], [s * .84, -.52, 1.12], [s * .84, -.6, 1.05]], [.06, .065, .07, .09, .03], 10); ball('gold_i', [s * .84, -.46, 1.16], [.07, .1, .08], 12)
            tube('gold_i', [[s * .8, .62, 1.62], [s * .9, .6, 1.78], [s * 1.02, .56, 1.74], [s * 1.04, .54, 1.62]], [.06, .06, .05, .02], 8)
        nt, nr = 144, 16; t = np.linspace(0, 2 * pi, nt + 1); q = np.linspace(0, 1, nr)[:, None]; R = 1.1 + .16 * np.maximum(0, sin(t)) ** 2 + .055 * np.abs(sin(t * 12)) ** .5 * 1.  # flaming mandorla
        rr = .3 + (R - .3) * q; dep = .05 * np.abs(sin(t * 12 + 6 * q)) * (q > .55) + .03 * np.abs(sin(q * 26)) * (q <= .55) + .09 * (1 - q)
        surf('gold_i', np.stack([rr * cos(t), .78 - dep, 1.86 + rr * sin(t)], -1), None, flip=False); surf('gold_i', np.stack([rr[::15] * cos(t), .8 + 0 * rr[::15], 1.86 + rr[::15] * sin(t)], -1), None, flip=True)
        for r0, c in ((1.17, '#ff3d6e'), (.66, '#ffc14a')): t = np.linspace(0, 2 * pi, 73); tube('neon_i', np.stack([(r0 + .16 * np.maximum(0, sin(t)) ** 2 * (r0 > 1)) * cos(t), 0 * t + .69, 1.86 + (r0 + .16 * np.maximum(0, sin(t)) ** 2 * (r0 > 1)) * sin(t)], 1), .014, 6, c, False)
        anchor('god', 0, 0, 0); anchor('godface', 0, -.25, 2.0)
    for s in (1, -1):                                                  # gilded shrine frame and drapes
        lathe_at('gold_i', s * 2.05, 9.75, B, [(.16, 0), (.16, .06), (.1, .1), (.085, .2)] + [(.085 + .018 * (k % 2), .2 + k * .085) for k in range(1, 33)] + [(.1, 3.02), (.17, 3.1), (.17, 3.16)], 14)
        u, v = np.meshgrid(np.linspace(0, 1, 40), np.linspace(0, 1, 22), indexing='ij'); pinch = 1 - .62 * np.exp(-((v - .42) / .16) ** 2); X_ = 2.02 - u * .62 * pinch; P = np.stack([s * X_, 9.86 + .055 * sin(u * 34) * (.5 + .5 * pinch), B + .08 + 3.0 * v], -1)
        surf('brocade_i', P, np.stack([u * 1.3, v * 3], -1), (1, 1, 1), s < 0); tube('gold_i', [[s * 2.03, 9.8, B + 1.34], [s * 1.7, 9.76, B + 1.3]], .03, 8); lathe_at('gold_i', s * 1.72, 9.74, B + .95, [(.01, 0), (.045, .02), (.03, .25), (.012, .34)], 8)
    t = np.linspace(-1, 1, 61); u = np.linspace(0, 1, 8)[None]                     # swagged pelmet
    dr = .34 + .2 * np.abs(cos(t * pi * 2.)) ; P = np.stack([np.broadcast_to(2.05 * t[:, None], (61, 8)), 9.68 - .05 * sin(u * 3.1) + .03 * sin(t[:, None] * 60), B + 3.22 - u * dr[:, None]], -1); surf('brocade_i', P, np.stack([np.broadcast_to(2.05 * t[:, None], (61, 8)), u * dr[:, None]], -1), flip=True); tube('gold_i', P[:, -1] + [0, -.005, 0], .018, 6)
    box('gold_i', [0, 9.75, B + 3.26], [2.28, .12, .07], .03, .4); [ball('gold_i', [x, 9.66, B + 3.38], [.13, .06, .1], 10) for x in np.linspace(-2, 2, 15)]; ball('gold_i', [0, 9.66, B + 3.52], [.34, .08, .2], 18)
    # altar table, offerings already there, cushions
    T = FL + .98; box('wood_i', [0, 8.35, T - .035], [2.05, .44, .035], .012, .25, edge=e); box('gold_i', [0, 8.35, T - .1], [1.98, .4, .03], .01, .4)
    u, v = np.meshgrid(np.linspace(-1, 1, 90), np.linspace(0, 1, 10), indexing='ij'); surf('brocade_i', np.stack([1.96 * u, 7.945 - .02 * v * (1 + sin(u * 44)), T - .06 - .78 * v], -1), np.stack([1.96 * u, -.78 * v], -1), flip=True)
    for k in range(66): x = -1.95 + k * .06; tube('gold_i', [[x, 7.93, T - .83], [x, 7.925, T - .93]], .011, 4, cap=False)
    for s in (1, -1):
        for y in (8.0, 8.7): box('wood_i', [s * 1.93, y, (T + FL) / 2 - .05], [.06, .06, (T - FL) / 2 - .05], .015)
    solid(-2.1, 7.85, 2.1, 8.85); ANCHOR['tabletop'] = [[0, 8.35, T]]
    for s in (1, -1):
        with at(s * 1.68, 8.42, T):                                    # dragon candle and vase
            lathe('gold_i', [(.11, 0), (.11, .02), (.05, .05), (.035, .14), (.08, .2), (.08, .22), (.03, .24)], 16); lathe('wax_i', [(.045, .22), (.045, .74), (.04, .76), (0, .75)], 14, '#c5140f'); t = np.linspace(0, 1, 34); tube('gold_i', np.stack([.05 * cos(t * 15), .05 * sin(t * 15), .28 + .4 * t], 1), .008, 5); anchor('flame', 0, 0, .8); light([0, 0, .84], '#ff8a33', 26, .03)
        with at(s * 1.3, 8.5, T):
            lathe('paint_i', [(.06, 0), (.1, .08), (.105, .15), (.05, .26), (.04, .31), (.065, .35)], 18, '#1c4f93'); r = np.random.default_rng(3)
            for k in range(26): a = r.uniform(0, 6.28); l = r.uniform(.1, .26); p = np.array([l * .7 * cos(a), l * .7 * sin(a), .36 + l]); tube('leaf_i', [[0, 0, .33], p * [.5, .5, .85], p], .003, 3, '#3c5a24', False); ball('paint_i', p, [.032, .032, .026], 6, '#e7568a' if k % 3 else '#ffd0dc', 3)
    for x in (-1.45, 0, 1.45):
        with at(x, 6.15, FL): lathe('cushion_i', [(0, 0), (.36, .0), (.4, .05), (.4, .12), (.34, .17), (.0, .185)], 32); fix_disc_uv('cushion_i', .41)
    # fortune-stick table (left), wishing ingot (right)
    with at(-2.75, 7.35, FL):
        lathe('wood_i', [(.34, 0), (.34, .04), (.12, .1), (.07, .3), (.07, .6), (.16, .72), (.36, .76), (.38, .78), (.38, .82), (0, .82)], 28); lathe('gold_i', [(.382, .775), (.392, .8), (.382, .825)], 28); solid(-.4, -.4, .4, .4); anchor('sticks', 0, 0, .82)
    with at(2.75, 7.35, FL):
        box('lacquer_i', [0, 0, .3], [.46, .36, .3], .03, .25, edge=e); box('brocade_i', [0, 0, .63], [.42, .32, .03], .025, .2); solid(-.5, -.4, .5, .4); anchor('ingot', 0, 0, .66)
        with at(0, .37 - .735, .3): quad('signs_i', [-.3, 0, -.19], [.6, 0, 0], [0, 0, .38], .2, rect('ingots', 2))
    for x, y in ((-1.9, 5.2), (1.9, 5.2), (-6., 6.0), (6., 6.0), (-6., 9.6), (6., 9.6)): lantern(x, y, zc - .75, .34, '_i', drop=.7, w=30)
    for x, y in ((-6, 7.8), (6, 7.8), (-3.0, 9.0), (3.0, 9.0), (-2.9, 5.0), (2.9, 5.0)):   # hanging incense coils
        t = np.linspace(0, 1, 150); a = t * 6.5 * 2 * pi; q = .05 + .36 * t; P = np.stack([q * cos(a), q * sin(a), -.95 * t ** 1.15], 1) + [x, y, zc - .55]; tube('paint_i', P, .0075, 4, '#7a4a22', True); tube('paint_i', [[x, y, zc - .55], [x, y, zc + .3]], .004, 3, '#c9a050', False); [tube('paint_i', [[x, y, zc - .55], P[k]], .0025, 3, '#c9a050', False) for k in (128, 136, 144)]; ANCHOR.setdefault('coil', []).append([round(float(c), 3) for c in P[-1]])
    LIGHTS.append(('spot', np.array([0, 6.4, zc - .1]), col('#ffdcae'), 800, .25, np.array([0, 10.6, FL + 2.6]))); LIGHTS.append(('spot', np.array([0, 8.6, FL + 1.5]), col('#ffc98a'), 170, .2, np.array([0, 10.6, FL + 3.]))); LIGHTS.append(('spot', np.array([-1.7, 9.35, FL + .4]), col('#ff5a4a'), 60, .1, np.array([0, 10.7, FL + 3.]))); LIGHTS.append(('spot', np.array([1.7, 9.35, FL + .4]), col('#ff9a3a'), 60, .1, np.array([0, 10.7, FL + 3.])))
    light([0, 11.2, FL + 2.9], '#ff4b72', 26, .3); light([0, 7.4, FL + 2.8], '#ffb878', 40, .4)

def fix_disc_uv(g, r):                                               # map the last lathe pieces of group g onto a printed disc
    m = np.linalg.inv(M[-1])
    for k in range(len(G[g]) - 1, -1, -1):
        V, N, UV, C, F = G[g][k]; p = V @ m[:3, :3].T + m[:3, 3]
        if np.abs(p[:, :2]).max() > r * 1.01: break
        s = np.where(np.abs(N[:, 2]) > .5, 1, .96); G[g][k] = (V, N, np.stack([.5 + p[:, 0] / r * .49 * s, .5 + p[:, 1] / r * .49 * s], 1), C, F)

def wall(x0, x1, z1=2.9):
    """Red courtyard wall along local X at y = 0, tile coping on top."""
    L = x1 - x0; c = (x0 + x1) / 2; box('granite', [c, 0, .25], [L / 2, .24, .25], .03, .4); box('plaster', [c, 0, (z1 + .5) / 2], [L / 2, .18, (z1 - .5) / 2], .01, .35, skip='-z')
    for k in range(int(L / 1.6)):
        box('gold', [x0 + 1. + k * 1.6, 0, z1 - .06], [.6, .21, .05], .015, .6)
    n = int(L / .26); pr = np.array([0, .24, .32, .5, .68, .76]); hh = np.array([0, 0, .05, .09, .05, 0]); w = np.append(np.concatenate([(k + pr) * L / n + x0 for k in range(n)]), x1); dz = np.append(np.tile(hh, n), 0)
    for s in (1, -1):
        y = np.linspace(.46, .05, 3); P = np.stack(np.broadcast_arrays(w[:, None], -s * y[None], z1 + .02 + (.46 - y[None]) * .85 + dz[:, None]), -1); surf('tile', P, np.stack(np.broadcast_arrays(w[:, None], .46 - y[None]), -1), '#c17f1c', s < 0)
    box('paint', [c, 0, z1 + .0], [L / 2, .44, .02], .0, .5, '#7d1b14'); tube('tile', [[x, 0, z1 + .43] for x in np.linspace(x0, x1, max(2, int(L / .6)))], .1, 8, '#a9650f'); solid(x0, -.35, x1, .35)

def gate():
    y = -15.
    for s in (1, -1):
        for x, h, r in ((2.7, 5.6, .24), (5.0, 4.5, .2)): column(s * x, 0, 0, h, r); box('granite', [s * x, 0, .3], [.42, .52, .3], .05); solid(s * x - .45, -.55, s * x + .45, .55); ball('granite', [s * x, -.5, .78], [.1, .22, .22], 16)
        beam(min(s * 2.9, s * 4.85), max(s * 2.9, s * 4.85), 0, 4.1, .5, .26); beam(min(s * 2.9, s * 4.85), max(s * 2.9, s * 4.85), 0, 3.5, .3, .18)
        for x in (3.3, 3.87, 4.45): [exec_at(s * x, 0, 4.34, q, .75) for q in (0, 180)]
        with at(s * 3.9, 0, 4.95): roof(1.75, 1.0, 1.05, .05, .85, .45, .2, sp=.22, beasts=2, over=.6); ridge_small(1.05, .8)
        with at(s * 9.1, 0, 0): wall(-3.9, 3.9)
    beam(-2.5, 2.5, 0, 5.2, .6, .3); beam(-2.5, 2.5, 0, 3.98, .36, .2)
    with at(0, -.2, 4.6): sign('gate', 2.6, .76, .06)
    with at(0, .2, 4.6, rz=180): sign('gate', 2.6, .76, .06)
    for s in (1, -1): box('gold', [s * 1.95, 0, 4.6], [.45, .05, .26], .02); [ball('gold', [s * (1.7 + k * .25), q * .05, 4.6], [.1, .04, .17], 10) for k in range(3) for q in (1, -1)]
    for x in np.linspace(-2.1, 2.1, 6): [exec_at(x, 0, 5.48, q, .85) for q in (0, 180)]
    with at(0, 0, 6.2): roof(3.7, 1.35, 2.6, .05, 1.25, .7, .3, sp=.24, beasts=3, over=.8)
    with at(0, 0, 7.42): ridge(2.6, dragons=True, s=.62)
    for x in (-1.6, 1.6): lantern(x, -.0, 3.05, .34, drop=.42, w=34)
    for s in (1, -1): lantern(s * 3.87, 0, 2.7, .28, drop=.4, w=22)
def exec_at(x, y, z, rz, s):
    with at(x, y, z, rz=rz): dougong(s=s)
def ridge_small(L, z): box('tile', [0, 0, z + .1], [L + .1, .09, .14], .02, 1., '#b06a12'); [tube('gold', [[k * (L + .05), 0, z + .1], [k * (L + .25), 0, z + .26], [k * (L + .3), 0, z + .5], [k * (L + .16), 0, z + .6]], [.08, .07, .05, .01], 6) for k in (1, -1)]

def pavilion(kind):
    """Bell or drum pavilion, open side -Y."""
    box('granite', [0, 0, .14], [1.75, 1.75, .14], .04, .35)
    for x in (1.3, -1.3):
        for y in (1.3, -1.3): column(x, y, .28, 3.35, .15); solid(x - .28, y - .28, x + .28, y + .28)
    for rz in (0, 90, 180, 270):
        with at(rz=rz):
            beam(-1.18, 1.18, -1.3, 3.12, .4, .18)
            for x in (-.75, 0, .75):
                with at(x, -1.3, 3.32): dougong(s=.62)
    with at(0, 0, 3.72): roof(2.35, 2.35, .08, .08, 1.7, .6, .25, sp=.23, beasts=2, over=1.0); lathe_at('gold', 0, 0, 1.66, [(.2, 0), (.24, .08), (.12, .16), (.2, .3), (.2, .42), (.07, .56), (.09, .64), (0, .95)], 16)
    lantern(0, -1.42, 2.55, .2, drop=.25, w=12); light([0, 0, 2.9], '#ffb878', 16, .1)
    if kind == 'bell': box('wood', [0, 0, 3.02], [1.3, .1, .1], .02); solid(-.75, -.6, .75, .9); anchor('bell', 0, 0, 2.86)
    else:
        for s in (1, -1): box('wood', [s * .5, .1, .75], [.07, .3, .47], .02); box('wood', [s * .5, .1, .34], [.1, .5, .06], .02)
        box('wood', [0, .1, .62], [.5, .07, .07], .02); solid(-.8, -.4, .8, .8); anchor('drum', 0, 0, 1.55)

def courtyard():
    quad('paving', [-13, -15.1, 0], [26, 0, 0], [0, 15.7, 0], .2); 
    for s in (1, -1): quad('paving', [min(s * 9.5, s * 13), .6, 0], [3.5, 0, 0], [0, 13.4, 0], .4)
    for s in (1, -1):
        with at(s * 13.1, -.5, 0, rz=90): wall(-14.5, 14.5, 3.1)
        with at(s * 4.75, -1.7, 0):                                    # lions
            box('granite', [0, 0, .1], [.5, .6, .1], .03); box('granite', [0, 0, .38], [.4, .5, .2], .02); box('granite', [0, 0, .63], [.47, .57, .06], .025); solid(-.55, -.65, .55, .65)
            with at(0, .05, .69, s_=(s * 1., 1, 1)): sculpt('granite', load('lion'), 'stone', '#d8d2c6', 1.2)
        tree(s * 6.6, -.7); tree(s * 5.9, -13.2, 0, .95); tree(s * 3.75, 3.3, FL, .8)
    with at(-9.6, -4.4, 0, rz=90): pavilion('bell')
    with at(9.6, -4.4, 0, rz=-90): pavilion('drum')
    # censer
    with at(0, -6.4, 0):
        lathe('granite', [(1.05, 0), (1.05, .1), (.95, .16), (.95, .22), (0, .22)], 8, sharp=20); solid(-.85, -.85, .85, .85)
        lathe('bronze', [(.3, .62), (.52, .66), (.66, .78), (.71, .92), (.7, 1.04), (.6, 1.12), (.62, 1.18), (.78, 1.2), (.8, 1.24), (.78, 1.28), (.68, 1.28), (.66, 1.2), (.6, 1.17)], 48); lathe('gold', [(.722, .9), (.735, .92), (.735, .98), (.72, 1.0)], 48)
        for k in range(24): a = k * 2 * pi / 24; ball('bronze', [.71 * cos(a), .71 * sin(a), .83], [.06, .06, .045], 8)
        disc('ash', [0, 0, 1.215], .665, 32, tint='#b9b0a6', rings=6)
        for k in range(3): a = k * 2 * pi / 3 + pi / 2; c, s = cos(a), sin(a); tube('bronze', [[.45 * c, .45 * s, .78], [.62 * c, .62 * s, .62], [.56 * c, .56 * s, .42], [.66 * c, .66 * s, .24]], [.16, .15, .09, .12], 14); ball('bronze', [.66 * c, .66 * s, .68], [.13, .13, .13], 14); ball('gold', [.75 * c, .75 * s, .7], .05, 10)
        for s in (1, -1): t = np.linspace(-.35, pi + .35, 18); tube('bronze', np.stack([s * (.79 + .05 * sin(t)), .2 * cos(t), 1.34 + .26 * sin(t)], 1), .042, 10)
        anchor('censer', 0, 0, 1.215)
    with at(2.75, -7.5, 0, rz=-24):                                    # candle trough and incense stand
        for x in (-.62, .62): tube('bronze', [[x, -.18, 0], [x * .9, 0, .5], [x, -.18, .86]], .028, 8); tube('bronze', [[x, .18, 0], [x * .9, 0, .5], [x, .18, .86]], .028, 8)
        box('bronze', [0, 0, .88], [.8, .24, .05], .02, .3); box('ash', [0, 0, .925], [.76, .2, .012], 0, .3, '#3a1a14'); solid(-.9, -.35, .9, .35)
        r = np.random.default_rng(8)
        for k in range(15):
            x = -.66 + .094 * k; y = -.09 if k % 2 else .09; h = r.uniform(.1, .27) if k != 7 else .3; lathe_at('wax', x, y, .92, [(.021, 0), (.021, h), (.017, h + .008), (0, h - .004)], 9, '#d01a12'); anchor('candle', x, y, .92 + h + .012)
        light([-.4, 0, 1.28], '#ff8a33', 14, .05); light([.4, 0, 1.28], '#ff8a33', 14, .05); anchor('rack', 0, 0, .95)
        tube('bronze', [[-.76, .22, .9], [-.76, .22, 1.62], [.76, .22, 1.62], [.76, .22, .9]], .016, 6)
        with at(0, .2, 1.62): lathe_at('gold', 0, 0, 0, [(0, -.03), (.05, 0), (.03, .06), (0, .12)], 10)
    with at(-4.7, -11.5, 0):                                           # purification basin
        lathe('granite', [(.5, 0), (.52, .1), (.36, .2), (.3, .42), (.42, .56), (.66, .66), (.72, .78), (.7, .86), (.63, .86), (.56, .74), (.3, .66), (0, .64)], 40); solid(-.75, -.75, .75, .75)
        tube('bamboo', [[-.62, .75, 0], [-.62, .75, 1.34]], .045, 10, '#8c9a44'); tube('bamboo', [[-.66, .8, 1.26], [-.1, .1, 1.1]], [.036, .034], 10, '#9aa650'); [tube('bamboo', [[-.62, .75, z], [-.62, .75, z + .02]], .052, 10, '#6d7834') for z in (.35, .75, 1.12)]; anchor('basin', 0, 0, .8); anchor('spout', -.09, .09, 1.09)
    furnace(9.3, -11.4); coinframe(-9.9, -11.2)
    with at(5.4, -9.9, 0):                                             # firecracker mast
        lathe('granite', [(.34, 0), (.34, .12), (.12, .2), (.07, .34)], 16); tube('bamboo', [[0, 0, .2], [0, 0, 3.4]], [.045, .034], 10, '#8c9a44'); tube('bamboo', [[.12, 0, 3.3], [-.95, 0, 3.3]], [.03, .024], 8, '#8c9a44'); [tube('bamboo', [[0, 0, z], [0, 0, z + .02]], .05, 10, '#6d7834') for z in np.arange(.5, 3.3, .42)]; anchor('cracker', -.85, 0, 3.27); solid(-.35, -.35, .35, .35)
    # festoon lanterns
    for x0, x1, y in ((-4.3, 4.3, -11.8), (-5.5, 5.5, -8.4), (-6.5, 6.5, -3.4)):
        for a, b in ((x0, x1),):
            t = np.linspace(0, 1, 25); H0 = 4.5; P = np.stack([a + (b - a) * t, 0 * t + y, H0 - .9 * 4 * t * (1 - t)], 1); tube('paint', P, .009, 4, '#201612', False)
            for k in range(1, 8): q = k / 8; lantern(a + (b - a) * q, y, H0 - .9 * 4 * q * (1 - q) - .34, .19, drop=.17, w=8, lit=True, n=12)
        for x in (x0, x1): tube('bamboo', [[x, y, 0], [x, y, 4.62]], .04, 8, '#5b2a18'); solid(x - .12, y - .12, x + .12, y + .12); ball('gold', [x, y, 4.68], .07, 10)
    with at(3.05, -2.7, 0): box('granite', [0, 0, .2], [.3, .3, .2], .03); solid(-.35, -.35, .35, .35); anchor('cat', 0, 0, .4)

def tree(x, y, z=0., s=1.):
    """Potted kumquat hung with red envelopes."""
    r = np.random.default_rng(int(abs(x) * 7 + abs(y) * 13))
    with at(x, y, z, s_=s):
        lathe('paint', [(.2, 0), (.24, .03), (.34, .3), (.37, .42), (.41, .44), (.41, .5), (.35, .5), (.34, .44), (0, .43)], 24, '#dfe6ec'); lathe('gold', [(.345, .26), (.355, .28), (.36, .32), (.35, .34)], 24); [ball('paint', [.3 * cos(a), .3 * sin(a), .2], [.05, .05, .06], 8, '#1c4f93') for a in np.arange(0, 6.2, .52)]
        tube('wood', [[0, 0, .4], [.02, .01, .7], [-.01, 0, 1.]], [.035, .03, .02], 7); solid(-.42, -.42, .42, .42)
        for k in range(330):
            v = r.normal(size=3); v /= np.linalg.norm(v); q = r.uniform(.62, 1.) ** .6; p = v * q * [.46, .46, .52 - .1 * v[2]] + [0, 0, 1.12]; n = v + r.normal(size=3) * .55 + [0, 0, .35]; n /= np.linalg.norm(n); u = np.cross(n, r.normal(size=3)); u /= np.linalg.norm(u); w = np.cross(n, u); l = r.uniform(.05, .08)
            P = np.array([p - u * l, p + w * l * .42 + n * .008, p + u * l, p - w * l * .42 + n * .008]); g = r.uniform(.6, 1.2); add('leaf', P, np.broadcast_to(n * .6 + v * .4, (4, 3)), [[0, .5], [.5, 1], [1, .5], [.5, 0]], [[0, 2, 1], [0, 3, 2]], np.array(col('#3f7a2c')) * g)
        for k in range(46): v = r.normal(size=3); v /= np.linalg.norm(v); ball('orange', v * [.45, .45, .5] + [0, 0, 1.1], .037, 7, np.array(col('#ff8a12')) * r.uniform(.8, 1.1), 4)
        for k in range(9): a = k * .7; b = r.uniform(-.25, .3); quad('signs', [.47 * cos(a) + .035 * sin(a), .47 * sin(a) - .035 * cos(a), 1.02 + b], np.array([-sin(a), cos(a), 0]) * .07, [0, 0, .1], .2, rect('envelope', 3))

def furnace(x, y):
    with at(x, y, 0, rz=-90):                                          # mouth towards the yard
        box('granite', [0, 0, .12], [.95, .95, .12], .04, .3); solid(-.95, -.95, .95, .95); g = .62; a0, a1 = -pi / 2 + g, 1.5 * pi - g
        lathe('bronze', [(.72, .24), (.76, .3), (.7, .4), (.78, .62), (.8, .72)], 40); lathe('bronze', [(.8, .72), (.82, .95), (.81, 1.15), (.78, 1.36)], 34, a0=a0, a1=a1); lathe('bronze', [(.78, 1.36), (.7, 1.5), (.56, 1.6), (.6, 1.66), (.78, 1.7), (.8, 1.76), (.42, 1.92), (.36, 2.1)], 40)
        lathe('ash', [(.72, 1.36), (.72, .74)], 30, '#1c1310', a0=a0, a1=a1); disc('ember', [0, 0, .8], .72, 24, rings=5); disc('ash', [0, 0, 1.4], .74, 20, -1, '#1a1210')
        for s in (1, -1): p = [sin(g) * s * .82, -cos(g) * .82]; tube('gold', [[p[0], p[1], .7], [p[0], p[1], 1.38]], .035, 8)
        for z in (.7, 1.38): t = np.linspace(-pi / 2 - g, -pi / 2 + g, 12); tube('gold', np.stack([.82 * cos(t), .82 * sin(t), 0 * t + z], 1), .035, 8)
        for z in (.45, 1.5): lathe('gold', [(.745 if z < 1 else .705, z), (.775 if z < 1 else .725, z + .03), (.755 if z < 1 else .69, z + .06)], 40)
        for k in range(12): a = k * pi / 6; ball('gold', [.79 * cos(a), .79 * sin(a), 1.73], .045, 8)
        with at(0, 0, 2.16): roof(.78, .78, .1, .1, .62, .28, .12, sp=.17, beasts=0, over=.3, thick=.06, raft=False); lathe_at('gold', 0, 0, .6, [(.1, 0), (.12, .05), (.05, .1), (.1, .2), (.1, .26), (0, .5)], 12)
        for k in range(4): a = k * pi / 2 + pi / 4; tube('bronze', [[.32 * cos(a), .32 * sin(a), 1.9], [.32 * cos(a), .32 * sin(a), 2.2]], .04, 8)
        anchor('furnace', 0, -.2, .85); light([0, -.5, 1.05], '#ff6a1c', 46, .2)

def coinframe(x, y):
    with at(x, y, 0, rz=90):
        for s in (1, -1): box('lacquer', [s * 1.35, 0, 1.75], [.1, .1, 1.75], .02, .3); box('granite', [s * 1.35, 0, .16], [.24, .24, .16], .03); solid(s * 1.35 - .3, -.3, s * 1.35 + .3, .3)
        beam(-1.7, 1.7, 0, 3.3, .3, .2); beam(-1.25, 1.25, 0, 3.72, .24, .14)
        with at(0, 0, 3.98): roof(2.1, .75, 1.5, .04, .6, .35, .16, sp=.2, beasts=0, over=.4); ridge_small(1.5, .56)
        box('granite', [0, 0, .22], [1.5, .8, .22], .04, .3, skip='+z'); quad('granite', [-1.36, -.66, .34], [2.72, 0, 0], [0, 1.32, 0], .3, None, '#566a66')
        for a, b, c, d in ((0, .73, 1.5, .07), (0, -.73, 1.5, .07), (1.43, 0, .07, .8), (-1.43, 0, .07, .8)): box('granite', [a, b, .47], [c, d, .05], .02, .4)
        r = np.random.default_rng(4); solid(-1.5, -.8, 1.5, .8)
        for k in range(90): lathe_at('gold', r.uniform(-1.28, 1.28), r.uniform(-.58, .58), .345 + r.uniform(0, .02), [(.035, 0), (.035, .006), (.012, .006)], 9)
        anchor('coin', 0, 0, 2.05); light([0, -.9, 2.9], '#ffd08a', 14, .1)

def seafront():
    quad('pavers', [-46, -38, -.005], [92, 0, 0], [0, 22.95, 0], .8)
    for s in (1, -1): quad('pavers', [min(s * 13.1, s * 46), -15.05, -.005], [32.9, 0, 0], [0, 34, 0], 1.6)
    box('stucco', [0, -38, .25], [46, .22, .3], .05, 1.4, '#e8c8b8'); solid(-46, -38.5, 46, -37.4); solid(-46, -40, -25, 20); solid(25, -40, 46, 20)
    x, y = np.meshgrid(np.linspace(-110, 110, 56), np.linspace(-38, -72, 16), indexing='ij'); surf('sand', np.stack([x, y, -.35 - .055 * (-38 - y) + .1 * sin(x * .7 + y * .4) * sin(y * .9)], -1), None, flip=True)
    for x in (-21, -12.5, -4.8, 4.8, 12.5, 21):
        with at(x, -34.6, 0): lathe('stucco', [(.2, 0), (.2, .3), (.09, .4), (.06, 3.6), (.12, 3.7), (.12, 3.76)], 12, '#5fb8b0'); ball('bulb', [0, 0, 3.98], .24, 16); light([0, 0, 3.98], '#ffb6d0', 60, .24); solid(-.25, -.25, .25, .25)
    hotels = ((-22.5, -7, 8.2, 7.5, 11.5, '#eba3ad', '#ff4f9a', 'hotel1'), (22.5, -7, 8.2, 7.5, 14.5, '#9fd8d2', '#39e6ff', 'hotel2'), (-22, 11, 7.6, 8, 19, '#efdcb4', '#ff8a3a', 'fa'), (22, 11, 7.6, 8, 17, '#c9b2e0', '#b85cff', 'eight'), (-39, -4, 7, 9, 15, '#f3c9a0', '#39e6ff', 'tea'), (39, -4, 7, 9, 12, '#f1b7c4', '#ff4f9a', 'caishen'))
    for cx, cy, a, b, h, tint, neon, sg in hotels:
        for u, v, o in (([1, 0, 0], [0, 0, 1], [-a, -b, 0]), ([0, 1, 0], [0, 0, 1], [a, -b, 0]), ([-1, 0, 0], [0, 0, 1], [a, b, 0]), ([0, -1, 0], [0, 0, 1], [-a, b, 0])):
            L = 2 * a if u[0] else 2 * b; n = max(2, round(L / 3.1)); m = round((h - 3.4) / 3.1); quad('facade', np.array(o) + [cx, cy, 3.4], np.array(u) * float(L), [0, 0, h - 3.4], 1.6, (0, .125 * (cx % 3 // 1), n / 8, .125 * (cx % 3 // 1) + m / 8), tint); quad('stucco', np.array(o) + [cx, cy, 0], np.array(u) * float(L), [0, 0, 3.4], 1.2, None, np.array(col(tint)) * .55)
        quad('stucco', [cx - a, cy - b, h], [2 * a, 0, 0], [0, 2 * b, 0], 3, None, tint); box('stucco', [cx, cy, h + .3], [a + .15, b + .15, .35], .08, 2., '#f4ece2')
        for k in range(1, int((h - 3.4) / 3.1) + 1): z = 3.4 + (k - 1) * 3.1; box('stucco', [cx, cy, z], [a + .5, b + .5, .09], .05, 1.6, '#f7efe4'); q = .54; tube('neon', [[cx - a - q, cy - b - q, z + .02], [cx + a + q, cy - b - q, z + .02], [cx + a + q, cy + b + q, z + .02], [cx - a - q, cy + b + q, z + .02], [cx - a - q, cy - b - q, z + .02]], .035, 5, neon, False) if k % 2 else None
        s = -np.sign(cx); box('stucco', [cx + s * (a - 1.2), cy - b - .5, h / 2 + 1.6], [.22, .75, h / 2 + 1.6], .1, 1.6, '#fff6ec'); [tube('neon', [[cx + s * (a - 1.2) + q, cy - b - 1.28, 2.5], [cx + s * (a - 1.2) + q, cy - b - 1.28, h + 3.1]], .03, 5, neon, False) for q in (-.12, .12)]
        r_ = SIGNS[sg]; w = min(5.6, 2.4 * r_[2] / r_[3]) if r_[2] > r_[3] * .8 else 1.9; hh = w * r_[3] / r_[2]
        with at(cx + s * (a - 5.2 if w > 3 else -1.6 + a - 2), cy - b - .72, min(h + 1.3, 3.4 + 5.2) if w <= 3 else h + 1.35): sign(sg, w, hh, .1, glow=True)
        LIGHTS.append(('area2', np.array([cx, cy - b - 1.2, 5.]), col(neon), 300, (2 * a, 6.), np.array([cx, cy - b - 9, 0.]))); LIGHTS.append(('area2', np.array([cx + s * (a + 1.2), cy, 6.]), col(neon), 420, (2 * b, 6.), np.array([0, cy, 2.])))
    r = np.random.default_rng(21); tints = ['#d9c2b8', '#b9c6d2', '#e3cfae', '#c6b6cf', '#a9bcc6', '#e0b2a6']
    for k in range(74):                                                # downtown behind and along the bay
        a = r.uniform(-1.95, 1.95); d = r.uniform(70, 260); x, y = d * sin(a) * 1.35, d * cos(a) - 6
        if abs(x) < 50 and y < 40 or y < -34 and abs(x) < 118: continue
        w, dd = r.uniform(6, 13, 2); h = r.uniform(16, 44) + 62 * max(0, 1 - abs(a) * .9) * r.random() + (28 if d > 170 else 0); t = np.array(col(tints[k % 6])) * r.uniform(.6, 1.)
        for u, L, o in (([1, 0, 0], w, [-w, -dd, 0]), ([0, 1, 0], dd, [w, -dd, 0]), ([-1, 0, 0], w, [w, dd, 0]), ([0, -1, 0], dd, [-w, dd, 0])): i0 = r.integers(8) / 8; quad('city', np.array(o) + [x, y, -2], np.array(u) * 2. * L, [0, 0, h], 9, (i0, i0, i0 + round(2 * L / 3.4) / 8, i0 + round(h / 3.4) / 8), t)
        quad('city', [x - w, y - dd, h - 2], [2 * w, 0, 0], [0, 2 * dd, 0], 9, (.01, .01, .012, .012), t)
        if h > 60: box('city', [x, y, h], [w * .55, dd * .55, 3], 0, 9, t, uv=(.01, .01, .012, .012)); tube('stucco', [[x, y, h], [x, y, h + 16]], [.4, .1], 5, '#8a8a92'); ANCHOR.setdefault('beacon', []).append([round(float(v), 1) for v in (x, y, h + 16)])

def props():
    """Loose objects: exported unbaked, each around its own origin."""
    P = {}
    def take(name, f): 
        keep = dict(G); G.clear(); f(); P[name] = {g: merged(g) for g in G}; G.clear(); G.update(keep)
    def from_np(n, parts): return lambda: [sculpt(g, load(n), p, c, k) for p, g, c, k in parts]
    take('ingot', from_np('ingot', [('gold', 'gold', (1, 1, 1), .5)])); take('moonblock', from_np('moonblock', [('red', 'lacquer', '#ff9a8a', 3.)])); take('pig', from_np('pig', [('skin', 'glaze', '#a8451a', 2.)])); take('pineapple', from_np('pineapple', [('fruit', 'glaze', '#d8952a', 3.), ('leaf', 'leaf', '#4b7f35', 1.)])); take('woodfish', from_np('woodfish', [('wood', 'lacquer', '#d8683a', 2.)]))
    take('cat_body', from_np('cat', [('body', 'fur', (1, 1, 1), 1.)])); take('cat_head', from_np('cat', [('head', 'fur', (1, 1, 1), 1.), ('eyes', 'glaze', '#b9d24a', 1.), ('nose', 'hair', '#0c0808', 1.)])); take('cat_tail', from_np('cat', [('tail', 'fur', (1, 1, 1), 1.)]))
    def bell():                                                        # origin at the hanger, mouth 1.65 m below
        prof = [(0, -.3), (.12, -.3), (.28, -.34), (.42, -.46), (.485, -.7), (.51, -1.), (.53, -1.25), (.575, -1.45), (.64, -1.62), (.64, -1.66), (.58, -1.66), (.5, -1.3), (.45, -.7), (.3, -.45), (0, -.42)]; lathe('bronze', prof[::-1], 48)
        for z, r in ((-.62, .478), (-1.02, .52), (-1.38, .563)): lathe('gold', [(r - .01, z - .02), (r + .012, z - .012), (r + .012, z + .012), (r - .01, z + .02)], 48)
        for a in np.arange(0, 6.28, pi / 2): [ball('bronze', [(.47 + .02 * j) * cos(a + .22 * i), (.47 + .02 * j) * sin(a + .22 * i), -.68 - .1 * j], .024, 8) for i in (-1.5, -.5, .5, 1.5) for j in range(3)]
        with at(0, -.535, -1.2, rx=86): lathe('gold', [(.135, .0), (.13, .015), (.09, .02), (.06, .035), (0, .03)], 24)      # strike boss
        t = np.linspace(0, pi, 14); tube('bronze', np.stack([.15 * cos(t), 0 * t, -.3 + .28 * sin(t)], 1), .042, 10)
    def lathe_y(g, y):
        with at(0, y, 0, rx=-90): lathe(g, [(.084, 0), (.092, .01), (.092, .05), (.084, .06)], 16)
    take('bell', bell); take('log', lambda: (tube('wood', [[0, -.75, 0], [0, .75, 0]], .085, 14, '#c98a5a'), lathe_y('gold', -.75), lathe_y('gold', .6), lathe_y('gold', -.35)))
    def drum():
        with at(rx=90): 
            z = np.linspace(-.42, .42, 9); lathe('lacquer', [(.62 + .1 * cos(q / .42 * pi / 2), q) for q in z], 40)
            for s in (1, -1): [ball('gold', [.665 * cos(a), .665 * sin(a), s * .34], .026, 8) for a in np.arange(0, 6.28, 2 * pi / 32)]
            x, y, w, h = SIGNS['drum']; uv = ((x + 6) / 2048, 1 - (y + h - 6) / 2048, (w - 12) / 2048, (h - 12) / 2048)
            disc('signs', [0, 0, .425], .62, 36, 1, uv=uv); disc('signs', [0, 0, -.425], .62, 36, -1, uv=uv); [lathe('wood', [(.6, s * .4), (.645, s * .41), (.645, s * .432), (.6, s * .435)][::s], 40) for s in (1, -1)]
    take('drum', drum)
    def bigcoin():                                                     # 1.5 m bronze cash coin with a square hole
        t = np.linspace(0, 2 * pi, 97); sq = lambda h: h / np.maximum(np.abs(cos(t)), np.abs(sin(t)))
        for s in (1, -1):
            rows = [(sq(.2), .05), (sq(.2), .06), (sq(.245), .06), (sq(.25), .035), (0 * t + .64, .035), (0 * t + .65, .06), (0 * t + .74, .06), (0 * t + .755, .045), (0 * t + .755, 0.)]; P = np.stack([np.stack([r * cos(t), 0 * t - s * y, r * sin(t)], -1) for r, y in rows]); surf('gold', P, None, '#f0c878', s < 0)
        P = np.stack([np.stack([sq(.2) * cos(t), 0 * t + y, sq(.2) * sin(t)], -1) for y in (-.05, .05)]); surf('gold', P, None, '#d9a850')
    take('coinring', bigcoin)
    def minibell(): lathe('gold', [(.0, .02), (.03, .02), (.055, -.02), (.062, -.08), (.085, -.125), (.078, -.13), (.05, -.07), (0, -.02)][::-1], 20); tube('gold', [[0, 0, .02], [0, 0, .2]], .006, 5); ball('bronze', [0, 0, -.12], .022, 8)
    take('minibell', minibell); take('cash', lambda: lathe('gold', [(.0095, -.0015), (.0175, -.0018), (.0185, 0), (.0175, .0018), (.0095, .0015), (.0095, -.0015)], 20, uvs=.2)); take('tubecup', lambda: (lathe('bamboo', [(0, 0), (.052, 0), (.054, .01), (.054, .2), (.05, .205), (.046, .2), (.046, .02), (0, .02)], 24, '#a86a2c'), lathe('gold', [(.0545, .03), (.0565, .035), (.0565, .05), (.0545, .055)], 24), lathe('gold', [(.0545, .15), (.0565, .155), (.0565, .17), (.0545, .175)], 24)))
    def orange(): a = np.linspace(-pi / 2, pi / 2, 14); lathe('orange', [(max(0, .042 * cos(t)), .038 * sin(t) - .004 * np.exp(-((t - pi / 2) / .2) ** 2) - (.003 * np.exp(-((t + pi / 2) / .2) ** 2) * -1)) for t in a], 20, '#ff8a12', sharp=180); lathe_at('leaf', 0, 0, .033, [(.009, 0), (.006, .004), (0, .005)], 6, '#4a5a24')
    take('orange', orange); take('dish', lambda: lathe('gold', [(0, 0), (.09, 0), (.1, .01), (.06, .03), (.06, .07), (.15, .1), (.2, .125), (.198, .132), (.14, .108), (0, .1)], 32))
    def peach(): a = np.linspace(-pi / 2, pi / 2, 16); lathe('glaze', [(max(0, .05 * cos(t) * (1 - .1 * sin(t))), .048 * sin(t) + .016 * np.exp(-((t - pi / 2) / .3) ** 2)) for t in a], 22, '#ffb7b0', sharp=180); [tube('leaf', [[0, 0, -.045], [.05 * cos(k), .05 * sin(k), -.03], [.072 * cos(k), .072 * sin(k), .0]], [.004, .014, .002], 4, '#4e7a3a') for k in (0, 2.1, 4.2)]
    take('peach', peach)
    take('wine', lambda: (lathe('paint', [(0, 0), (.06, 0), (.066, .02), (.066, .16), (.05, .2), (.025, .23), (.022, .3)], 20, '#f2ede2'), lathe('brocade', [(.024, .29), (.034, .3), (.03, .34), (0, .35)], 12), lathe('gold', [(.0665, .06), (.068, .07), (.068, .12), (.0665, .13)], 20)))
    take('milktea', lambda: (lathe('glaze', [(0, 0), (.03, 0), (.04, .11), (0, .11)], 18, '#c99a6a'), lathe('paint', [(.041, .108), (.043, .112), (.041, .118), (0, .122)], 18, '#f7f2ea'), tube('paint', [[0, 0, .05], [.012, 0, .18]], .0055, 6, '#ff5fa8'), [ball('hair', [.022 * cos(k * 1.9) * (k % 3) / 2, .022 * sin(k * 1.9) * (k % 3) / 2, .008 + .006 * (k % 4)], .006, 6) for k in range(14)]))
    def trunk():
        n = 34; t = np.linspace(0, 1, n); p = np.stack([1.1 * t ** 1.8, 0 * t, 8.4 * t], 1); r = (.2 - .085 * t + .11 * np.exp(-t * 16)) * (1 + .06 * (np.arange(n) % 2)); tube('trunk', p, r, 10, '#9c8468')
        c = p[-1]; [tube('trunk', [c, c + [.3 * cos(a), .3 * sin(a), -.32], c + [.42 * cos(a), .42 * sin(a), -.75]], [.05, .04, .01], 4, '#8a6a3c') for a in np.arange(0, 6.2, .7)]; ball('trunk', c + [0, 0, .1], [.17, .17, .28], 10, '#7d8a4a')
    def fronds():
        r = np.random.default_rng(6); c = np.array([1.1, 0, 8.55])
        for k in range(23):
            a = k * 2.39996; e = 1.25 - 1.75 * (k / 22) ** 1.1; L = r.uniform(2.5, 3.1); s = np.linspace(0, 1, 9); dr = np.stack([cos(a) * (cos(e) * s * L), sin(a) * (cos(e) * s * L), sin(e) * s * L - (1.05 + .5 * cos(e)) * s ** 2.1 * L * .5], 1); rib = c + dr; tube('palm', rib, np.linspace(.028, .006, 9), 3, '#93a04e', False)
            d = np.gradient(rib, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; side = np.array([-sin(a), cos(a), 0])
            for j in range(30):
                q = .1 + .9 * j / 29; i = q * 8; i0 = min(7, int(i)); w = i - i0; p = rib[i0] * (1 - w) + rib[i0 + 1] * w; dd = d[i0]; l = .78 * sin(pi * (.12 + .84 * q)) ** .7 + .12; up = np.cross(dd, side)
                for sg in (1, -1):
                    o = side * sg * .82 + dd * (.5 + .3 * q); o /= np.linalg.norm(o); tip = p + o * l - np.array([0, 0, .3 * l * r.uniform(.7, 1.5)]); m = p + o * l * .5 + [0, 0, .02]; wv = dd * .034; g = r.uniform(.65, 1.15); nn = up * .8 + side * sg * .35; nn = nn / np.linalg.norm(nn); nn = nn if nn[2] > 0 else -nn
                    add('palm', [p - wv * .6, p + wv * .6, m + wv, m - wv, tip], np.broadcast_to(nn, (5, 3)), [[0, 0], [1, 0], [1, .5], [0, .5], [.5, 1]], [[0, 1, 2], [0, 2, 3], [3, 2, 4]], np.array(col('#5f8a34')) * g * (1 - .25 * (k / 22)))
    take('palm', lambda: (trunk(), fronds())); return P

PALMS = [(-11.6, -13.4, 0, 1.), (11.6, -13.2, 40, .92), (-11.7, 1.4, 100, 1.12), (11.7, 1.2, 200, 1.05)] + [(x + (3 * (k % 2) - 1.5), -29.8 - 1.5 * (k % 3), 57 * k, .9 + .07 * (k % 4)) for k, x in enumerate(range(-42, 46, 7)) if abs(x + (3 * (k % 2) - 1.5)) > 4] + [(-16, -19.4, 10, 1.1), (15.4, -19, 70, 1.05), (-30, -20, 140, 1.2), (30, -20, 220, 1.15), (-17, 24, 30, 1.3), (16, 23, 30, 1.25), (-5, 24, 80, 1.35), (6, 25, 160, 1.4)]
def build():
    hall(); interior(); 
    with at(0, -15, 0): gate()
    courtyard(); seafront(); ANCHOR['palms'] = [list(p) for p in PALMS]
    return {g: merged(g) for g in G}
if __name__ == '__main__':
    import time; t = time.time(); B = build(); P = props(); tot = 0
    for g, m in sorted(B.items(), key=lambda q: -len(q[1][0])): print(f'{g:14s} {len(m[0]):7d} v {len(m[4]):7d} t'); tot += len(m[0])
    print('total', tot, 'props', {k: sum(len(m[0]) for m in p.values()) for k, p in P.items()}, f'lights {len(LIGHTS)} {time.time() - t:.1f}s')
