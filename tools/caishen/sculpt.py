"""Every carved figure in the temple. sculpt(name) -> {part: (vertices, triangles)}; front faces -Y."""
import numpy as np
from sdf import Part, rot, mesh, merge

sin, cos, pi = np.sin, np.cos, np.pi
def ss(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
def ring(p, c, a, b, r, n=48, R=None, k=.008, a0=0, a1=2 * pi):
    t = np.linspace(a0, a1, n + 1); q = np.stack([a * cos(t), b * sin(t), 0 * t], 1)
    if R is not None: q = q @ R.T
    return p.chain(list(q + np.array(c)), [r, r], k)
def curl(p, c, s, r, R=None, turns=1.6, flip=1, k=.006):       # a cloud scroll in the XZ plane
    t = np.linspace(0, turns * 2 * pi, int(18 * turns)); q = s * (1 - .72 * t / t[-1])
    P = np.stack([flip * q * cos(t), 0 * t, q * sin(t)], 1)
    return p.chain(list((P @ R.T if R is not None else P) + np.array(c)), [r, r * .7], k)
def scrollwork(x, y, z, f, a): return a * (np.abs(sin(x * f + 1.7 * sin(z * f * .7)) * sin(z * f + 1.7 * sin(x * f * .8 + y * f * .5))) - .4)

def caishen():
    robe, trim, skin, hair, dark, eye = (Part() for _ in range(6))
    # --- body under the robe
    robe.ell([0, .14, .74], [.46, .42, .3]).ell([0, -.01, 1.03], [.49, .41, .42], k=.12).ell([0, .07, 1.4], [.45, .31, .35], k=.12)
    i = len(robe.p)
    robe.ell([.37, .08, 1.5], [.19, .2, .17], k=.1).cap([.2, .1, .74], [.43, -.5, .71], .27, .215, k=.1).cap([.43, -.5, .7], [.41, -.55, .13], .205, .2, k=.08)
    robe.cap([.42, .06, 1.47], [.68, -.08, 1.12], .165, .175, k=.08).cap([.68, -.08, 1.12], [.44, -.44, 1.14], .17, .15, k=.06)
    robe.ell([.6, -.3, .93], [.1, .27, .3], rot(0, -12, -24), k=.09).ell([.52, -.42, .8], [.075, .17, .2], rot(0, -10, -30), k=.07)
    robe.mirror(i)
    robe.ell([0, -.5, .46], [.36, .17, .42], k=.09).box([0, -.42, .16], [.5, .2, .12], .08, k=.1)
    def folds(x, y, z):
        low = ss(z, .78, .5); d = low * .013 * sin(x * 34 + 3 * sin(z * 5) + 2.2 * sin(x * 9))
        sl = ss(np.abs(x), .46, .58) * ss(z, 1.16, 1.0) * ss(z, .55, .7); d += sl * .012 * sin((y * 1.2 + z * .5) * 46 + 2 * sin(z * 9))
        ch = ss(z, 1.2, 1.36) * ss(np.abs(x), .1, .3); d += ch * .008 * sin((z * 1.0 - np.abs(x) * 1.3) * 44)
        bl = ss(z, .8, .98) * ss(z, 1.3, 1.1); return d + bl * .006 * sin(z * 52 + 9 * x * x)
    robe.disp = folds
    # --- gilt: belt, collar, cuffs, hems, mandarin square, court beads, crown
    ring(trim, [0, -.01, .97], .505, .43, .042); trim.ell([0, -.44, .97], [.1, .03, .075], k=.01)
    for a in (-60, -35, 35, 60): t = np.radians(a - 90); trim.box([.52 * cos(t), .445 * sin(t) - .01, .97], [.052, .02, .05], .012, rot(0, 0, a))
    ring(trim, [0, .03, 1.68], .235, .2, .036, R=rot(14)); ring(trim, [0, .04, 1.62], .34, .265, .03, R=rot(12)); ring(trim, [0, .05, 1.555], .43, .315, .022, R=rot(10))
    for a in range(0, 360, 30): t = np.radians(a + 15); trim.ell([.40 * cos(t), .05 + .3 * sin(t), 1.56 + .05 * sin(t)], [.07, .06, .055], k=.03)
    trim.cyl([0, -.345, 1.29], .175, .02, .012, rot(82), .01); ring(trim, [0, -.372, 1.293], .15, .15, .014, R=rot(82))
    for a in range(5): t = a * 2 * pi / 5 + pi / 2; curl(trim, [.082 * cos(t), -.382 - .012 * sin(t), 1.293 + .082 * sin(t)], .046, .011, flip=1 if a % 2 else -1)
    trim.ell([0, -.385, 1.295], [.03, .02, .03], k=.006)
    i = len(trim.p)
    ring(trim, [.445, -.47, 1.135], .158, .158, .026, 28, rot(0, 0, 38) @ rot(90) @ rot(0, 0, 0)); ring(trim, [.505, -.545, .8], .13, .19, .018, 30, rot(0, 0, -30) @ rot(0, 90))
    trim.mirror(i)
    for x in np.linspace(-.52, .52, 40): trim.ell([x, -.6 - .055 * cos(x * 6.2) + .02 * sin(x * 34), .075], [.024, .05, .035], k=.02)
    trim.box([0, -.655, .48], [.085, .028, .37], .02, k=.02); curl(trim, [0, -.69, .62], .05, .012); curl(trim, [0, -.69, .46], .05, .012, flip=-1); curl(trim, [0, -.685, .3], .05, .012)
    for t in np.linspace(-1, 1, 44): x = .27 * sin(t * pi / 2 * .98) * (1.02 - .1 * abs(t)); zz = 1.03 + .57 * abs(t) ** 1.7; yy = -.425 + .19 * max(0, (zz - 1.12)) / .5; trim.ell([x, yy, zz], .0245, k=.002)
    ring(trim, [0, -.01, 2.145], .222, .235, .024); ring(trim, [0, .01, 2.235], .218, .222, .012)
    trim.ell([0, -.225, 2.27], [.105, .035, .12], rot(-8), .02).ell([0, -.255, 2.28], [.032, .025, .032], k=.004)
    for a in range(-4, 5): t = np.radians(a * 20 + 90); trim.ell([.125 * cos(t), -.222 + .02 * sin(t), 2.27 + .145 * sin(t)], [.026, .018, .036], rot(0, 90 - np.degrees(t)), .01)
    i = len(trim.p)
    curl(trim, [.12, -.19, 2.2], .045, .012); curl(trim, [.54, .03, 2.27], .062, .013, turns=2); trim.cap([.2, .04, 2.2], [.36, .03, 2.235], .013)
    ring(trim, [.49, .03, 2.262], .17, .012, .012, 40, rot(0, -8) @ np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1.]]) )
    trim.mirror(i); trim.cap([0, .05, 2.52], [0, .05, 2.62], .035, .012).ell([0, .05, 2.565], .04, k=.01)
    # right hand: ruyi sceptre; left hand: ingot
    trim.chain([[-.37, -.62, .92], [-.42, -.66, 1.12], [-.47, -.62, 1.35], [-.5, -.55, 1.55], [-.52, -.5, 1.72]], [.022, .024, .026], .01)
    trim.ell([-.53, -.5, 1.79], [.12, .04, .075], rot(-14), .02); curl(trim, [-.605, -.53, 1.79], .045, .014, rot(-14)); curl(trim, [-.455, -.53, 1.79], .045, .014, rot(-14), flip=-1); trim.ell([-.53, -.535, 1.83], [.035, .02, .035], k=.01)
    for q in _ingot([.33, -.63, 1.255], .19, rot(0, 0, -14)): trim._add(*q)
    trim.disp = lambda x, y, z: -scrollwork(x, y, z, 70, .0035) * ((np.abs(z - .97) < .06) | (z > 2.18) | (z < .12))
    # --- head
    skin.ell([0, -.02, 1.99], [.192, .212, .235]).ell([0, -.075, 1.865], [.158, .158, .13], k=.07).cap([0, .02, 1.6], [0, 0, 1.8], .12, k=.05)
    skin.ell([0, -.17, 1.8], [.062, .05, .045], k=.04)
    i = len(skin.p)
    skin.ell([.092, -.172, 1.925], [.066, .058, .055], k=.05).ell([.079, -.205, 2.052], [.056, .024, .026], rot(0, 6), k=.02).ell([.079, -.208, 1.998], [.05, .018, .014], rot(0, 6), k=.018)
    skin.chain([[.024, -.226, 2.074], [.07, -.226, 2.084], [.13, -.195, 2.06]], [.014, .02, .014], .03)
    skin.ell([.196, .015, 1.985], [.022, .05, .078], rot(8, 0, -14), .02).ell([.204, -.012, 1.895], [.024, .03, .05], k=.02).ell([.202, -.002, 1.985], [.012, .028, .05], k=.012, op=1)
    skin.ell([.028, -.262, 1.968], [.023, .024, .018], k=.014)
    skin.mirror(i)
    skin.cap([0, -.222, 2.07], [0, -.272, 1.978], .017, .029, k=.03).ell([0, -.236, 1.905], [.05, .02, .011], k=.014).ell([0, -.23, 1.883], [.042, .02, .013], k=.012).chain([[-.066, -.212, 1.918], [-.034, -.232, 1.899], [0, -.24, 1.895], [.034, -.232, 1.899], [.066, -.212, 1.918]], [.005, .005], .008, 1)
    skin.ell([0, -.208, 2.135], [.016, .012, .022], k=.01)
    for sx in (1, -1):                                              # fists: knuckles round the sceptre, a cupped palm under the ingot
        if sx < 0:
            skin.ell([-.41, -.585, 1.145], [.062, .062, .072], k=.03)
            for j in range(4): z = 1.095 + j * .034; skin.cap([-.475, -.62, z + .01], [-.4, -.69, z - .004], .0205, .019, k=.008).cap([-.4, -.69, z - .004], [-.36, -.645, z - .004], .019, .017, k=.008)
            skin.cap([-.385, -.57, 1.21], [-.41, -.675, 1.235], .023, .019, k=.015)
        else:
            skin.ell([.355, -.6, 1.13], [.09, .1, .038], k=.03)
            for j in range(4): x = .275 + j * .043; skin.cap([x, -.66, 1.135], [x - .008, -.745, 1.155], .021, .019, k=.01).cap([x - .008, -.745, 1.155], [x - .01, -.76, 1.195], .019, .016, k=.01)
            skin.cap([.43, -.58, 1.14], [.45, -.655, 1.185], .025, .02, k=.015)
    # --- beard, brows
    i = len(hair.p)
    hair.chain([[.01, -.272, 1.932], [.05, -.262, 1.918], [.1, -.236, 1.87], [.128, -.235, 1.79], [.14, -.27, 1.68], [.132, -.315, 1.56], [.15, -.345, 1.46]], [.013, .021, .015, .004], .01)
    hair.chain([[.176, -.07, 1.95], [.17, -.115, 1.85], [.19, -.18, 1.72], [.215, -.25, 1.58], [.205, -.31, 1.46], [.225, -.33, 1.36]], [.022, .036, .034, .006], .02)
    hair.chain([[.03, -.25, 2.076], [.066, -.25, 2.098], [.116, -.224, 2.09], [.168, -.168, 2.044]], [.008, .013, .004], .006)
    hair.mirror(i)
    for x, l, w in ((0, 0, .055), (.05, .05, .045), (-.05, .05, .045), (.085, .13, .034), (-.085, .13, .034)):
        hair.chain([[x * .55, -.215, 1.835], [x * .9, -.262, 1.74], [x * 1.15 + .008, -.33, 1.6], [x * 1.3 - .012, -.385, 1.45 + l * .4], [x * 1.5 + .01, -.41, 1.3 + l], [x * 1.35, -.42, 1.17 + l]], [w * .75, w, w * .8, w * .45, .004], .022)
    hair.disp = lambda x, y, z: .0028 * sin((x + .012 * sin(z * 24)) * 330) + .0016 * sin((x * .7 + y * .4) * 640 + z * 20)
    eye.ell([.083, -.203, 2.022], [.042, .024, .022], rot(0, 6)).ell([-.083, -.203, 2.022], [.042, .024, .022], rot(0, -6))
    # --- hat of black gauze, boots, irises
    dark.cyl([0, .0, 2.2], .212, .075, .03).ell([0, .055, 2.37], [.185, .165, .175], k=.05).ell([.49, .03, 2.262], [.17, .011, .07], rot(0, -8), .01).ell([-.49, .03, 2.262], [.17, .011, .07], rot(0, 8), .01)
    for sx in (1, -1): dark.cap([sx * .36, -.6, .085], [sx * .4, -.86, .075], .095, .085, k=.03).ell([sx * .4, -.92, .1], [.08, .07, .08], k=.04).ell([sx * .0855, -.219, 2.02], [.0205, .0095, .021], k=.004)
    return dict(robe=mesh(robe, .0125), gold=mesh(trim, .0062), skin=mesh(skin, .0058), hair=mesh(hair, .0058), eye=mesh(eye, .006), dark=mesh(dark, .0062))

def _ingot(c, s, R=np.eye(3)):
    p = Part(); c = np.array(c, float); q = lambda x, y, z: c + R @ (np.array([x, y, z]) * s)
    for t0, t1 in zip(np.linspace(-1, 1, 13)[:-1], np.linspace(-1, 1, 13)[1:]):
        f = lambda t: q(.86 * t, 0, -.16 + .46 * abs(t) ** 2.2); g = lambda t: s * (.34 - .17 * abs(t) ** 1.5); p.cap(f(t0), f(t1), g(t0), g(t1), k=.1 * s)
    p.ell(q(0, 0, .13), [s * .46, s * .36, s * .3], R, k=.05 * s)
    return [(int(a[0]), a[4:7], a[7:16].reshape(3, 3).T, a[16:22], a[2], int(a[1]), a[3]) for a in p.p]

def ingot():
    p = Part()
    for q in _ingot([0, 0, .5], 1.): p._add(*q)
    p.box([0, 0, .0], [1, .5, .08], .02, k=.05, op=1)
    return dict(gold=mesh(p, .034))

def lion():
    p = Part()                                                       # guardian lion, 1.35 m, right paw on an embroidered ball
    p.ell([0, .22, .42], [.34, .38, .4]).ell([0, -.06, .66], [.3, .29, .36], k=.14).ell([0, -.15, .82], [.27, .23, .27], k=.1)
    i = len(p.p); p.ell([.25, .16, .26], [.15, .27, .25], k=.07).cap([.27, .0, .08], [.27, -.18, .07], .095, .09, k=.05); p.mirror(i)
    for x in (.19, .24, .29, .34): p.ell([x - .03, -.27, .055], [.034, .055, .05], k=.02); p.ell([-x + .03, -.27, .055], [.034, .055, .05], k=.02)
    p.cap([.18, -.2, .7], [.19, -.34, .12], .12, .09, k=.06).cap([-.18, -.2, .7], [-.23, -.4, .36], .12, .09, k=.06).ell([-.24, -.46, .2], .165, k=.012)
    for x in (.13, .18, .23, .28): p.ell([x, -.45, .06], [.032, .06, .055], k=.02); p.ell([x - .44, -.5, .35], [.03, .06, .045], rot(35), k=.015)
    p.ell([0, -.17, 1.13], [.26, .25, .24], k=.08).ell([0, -.35, 1.08], [.2, .16, .1], k=.06).ell([0, -.3, .92], [.17, .17, .06], k=.04).ell([0, -.4, .995], [.15, .13, .045], k=.02, op=1).ell([0, -.36, .965], [.09, .13, .025], k=.02)
    p.ell([0, -.5, 1.13], [.085, .05, .055], k=.03)
    i = len(p.p); p.ell([.045, -.52, 1.115], .032, k=.02).ell([.105, -.37, 1.22], [.052, .045, .048], k=.015).ell([.108, -.385, 1.222], .034, k=.004).cap([.05, -.36, 1.275], [.19, -.3, 1.3], .035, .025, k=.02).ell([.25, -.14, 1.24], [.05, .08, .065], rot(0, 30), k=.02).ell([.13, -.45, 1.04], [.06, .06, .045], k=.03).cap([.1, -.47, 1.0], [.1, -.475, .955], .018, .006, k=.006); p.mirror(i)
    g = (1 + 5 ** .5) / 2
    for n in range(150):                                            # snail curls of the mane
        z = 1 - 2 * (n + .5) / 150; a = 2 * pi * n / g; r = (1 - z * z) ** .5; v = np.array([r * cos(a), r * sin(a), z])
        if v[1] < -.42 and v[2] > -.75 or v[1] < -.15 and abs(v[0]) < .75 and v[2] > -.6: continue
        c = np.array([0, -.11, 1.08]) + v * [.29, .27, .3]; p.ell(c, .058, k=.012).tor(c + v * .035, .028, .011, _look(v), .006)
    for t in np.linspace(0, 1, 7): p.ell([.26 * sin((t - .5) * 2.4), -.38 + .09 * abs(t - .5), .76 - .05 * cos((t - .5) * 3)], .036, k=.01)
    p.ell([0, -.42, .67], [.06, .05, .065], k=.01); p.chain([[0, .56, .4], [.05, .68, .6], [0, .7, .82], [-.06, .6, .95]], [.07, .09, .1, .03], .04)
    p.disp = lambda x, y, z: .004 * sin(x * 60 + 3 * sin(z * 18)) * ss(z, .2, .5) * ss(z, .95, .8) + (.006 * np.abs(sin(x * 34 + z * 10) * sin(z * 34 - y * 9)) * (((x + .24) ** 2 + (y + .46) ** 2 + (z - .2) ** 2) < .035))
    return dict(stone=mesh(p, .0135))

def _look(v):
    v = v / np.linalg.norm(v); u = np.array([0, 0, 1.]) if abs(v[2]) < .9 else np.array([1., 0, 0]); a = np.cross(u, v); a /= np.linalg.norm(a)
    return np.stack([a, np.cross(v, a), v], 1)

def _dragon_head(p, o, R, s):
    q = lambda *v: np.array(o) + R @ (np.array(v, float) * s); C = lambda a, b, ra, rb, k=.03: p.cap(q(*a), q(*b), ra * s, rb * s, k * s); E = lambda c, r, k=.03: p.ell(q(*c), np.array(r) * s, R, k * s)
    E([0, 0, .02], [.2, .24, .19]); C([0, -.12, .05], [0, -.44, .02], .15, .105, .08); E([0, -.52, .06], [.11, .07, .08], .05)
    C([0, -.05, -.12], [0, -.4, -.17], .1, .065, .04); C([0, -.12, -.05], [0, -.42, -.08], .03, .02, .02)
    for x in (1, -1):
        E([x * .06, -.565, .09], [.045, .045, .045], .02); E([x * .125, -.17, .15], [.07, .075, .065], .02); E([x * .14, -.2, .16], [.04] * 3, .003); C([x * .05, -.16, .22], [x * .2, -.05, .27], .04, .02)
        p.chain([q(x * .1, .02, .2), q(x * .17, .2, .36), q(x * .2, .42, .42), q(x * .15, .58, .54)], [.05 * s, .035 * s, .012 * s], .02 * s); C([x * .185, .3, .39], [x * .29, .36, .52], .025, .01)
        p.chain([q(x * .1, -.55, .06), q(x * .24, -.68, .1), q(x * .36, -.6, .24), q(x * .44, -.68, .36)], [.02 * s, .012 * s, .005 * s], .01 * s)
        for k in range(5): a = -.9 + k * .42; p.chain([q(x * .14, .05, .02 + a * .1), q(x * .28, .2, a * .28), q(x * .36, .34, a * .45 + .05), q(x * .34, .5, a * .5 + .12)], [.05 * s, .04 * s, .008 * s], .02 * s)
        for k in range(4): C([x * .07, -.24 - k * .08, -.05], [x * .07, -.24 - k * .08, -.115], .017, .004, .004)
        C([x * .07, -.46, -.05], [x * .075, -.47, -.15], .02, .005, .004)
    for k in range(4): p.chain([q(0, -.3 + k * .05, -.2), q(.03 * (k - 1.5), -.33 + k * .06, -.34), q(.05 * (k - 1.5), -.26 + k * .07, -.46)], [.03 * s, .006 * s], .02 * s)

def _dragon_body(p, path, rs, up, fin=.09, every=2, k=.02):
    p.chain(path, rs, k); n = len(path)
    for i in range(3, n - 2, every):
        t = path[i + 1] - path[i - 1]; t = t / np.linalg.norm(t); r = np.interp(i / (n - 1), np.linspace(0, 1, len(rs)), rs); u = up(path[i]); p.cap(path[i] + u * r * .8, path[i] + u * (r + fin * r / max(rs)) + t * .05, r * .32, .004, .012)

def _claw(p, a, b, out, s):
    a, b, out = map(np.array, (a, b, out)); m = (a + b) / 2 + out * s * .5; p.chain([a, m, b], [.055 * s * 2, .036 * s * 2], .02)
    d = (b - m) / np.linalg.norm(b - m); side = np.cross(d, out)
    for k in (-1, 0, 1, 2.6): e = b + (d * .1 + side * k * .06) * s * 2; p.chain([b, e + out * .03 * s, e + d * .05 * s - out * .06 * s], [.022 * s * 2, .02 * s * 2, .004], .01)

def column_dragon():
    p = Part(); R = .335; h0, h1, T = .45, 3.35, 2.25                 # climbs a .25 m column
    t = np.linspace(0, 1, 120); a = -pi / 2 - T * 2 * pi * (1 - t); rr = R + .03 * sin(t * 40); z = h0 + (h1 - h0) * t + .06 * sin(t * 34)
    path = np.stack([rr * cos(a), rr * sin(a), z], 1); up = lambda q: np.array([q[0], q[1], 0]) / np.hypot(q[0], q[1])
    top = path[-1]; path = np.concatenate([path, [top + [.05, -.09, .07], top + [.06, -.2, .1]]])
    _dragon_body(p, path, [.018, .06, .09, .098, .098, .09, .082], up, .085)
    _dragon_head(p, path[-1] + [0, -.08, .02], rot(12, 0, 8), .62)
    for i, s in ((36, 1), (52, -1), (86, 1), (100, -1)): c = path[i]; o = up(c); tg = np.array([-o[1], o[0], 0]); _claw(p, c + o * .04, c + tg * .2 * s + o * .06 + [0, 0, .2 * s], o, .5)
    p.chain([path[0], path[0] + [.05, -.02, -.1], path[0] + [.0, -.06, -.22]], [.03, .035, .004], .02); p.chain([path[0], path[0] + [-.04, -.05, -.12], path[0] + [-.12, -.07, -.18]], [.03, .03, .004], .02)
    def scales(x, y, z):
        r = np.hypot(x, y); return -.0045 * np.abs(sin((np.arctan2(y, x) * .33 + z * .15) * 95) * sin(z * 95)) * ss(r, .3, .36)
    p.disp = scales
    return dict(gold=mesh(p, .0105))

def ridge_dragon():
    p = Part(); t = np.linspace(0, 1, 60)                           # runs along +X towards the pearl; 2.2 m long
    path = np.stack([-1.1 + 1.95 * t, 0 * t, .28 + .17 * sin(t * 2 * pi * 1.6 + .6) + .2 * t], 1)
    _dragon_body(p, path, [.02, .07, .1, .11, .1, .09], lambda q: np.array([0, 0, 1.]), .12, 1)
    _dragon_head(p, path[-1] + [.06, 0, .05], rot(0, 0, 90) @ rot(8), .85)
    for i, s in ((16, 1), (28, -1), (44, 1), (48, -1)): c = path[i]; _claw(p, c, c + [.12, -.14 * s, -.22], [0, -s, 0], .6)
    p.chain([path[0], path[0] + [-.14, 0, .14], path[0] + [-.18, 0, .34]], [.035, .05, .006], .02); p.chain([path[0], path[0] + [-.2, 0, .02], path[0] + [-.34, 0, .12]], [.035, .045, .006], .02)
    return dict(gold=mesh(p, .018))

def cat():
    b, h, t, e, n = (Part() for _ in range(5))                        # seated ginger cat, 34 cm
    b.ell([0, .05, .1], [.092, .125, .1]).ell([0, -.025, .155], [.07, .075, .095], k=.05).ell([0, -.045, .21], [.05, .05, .05], k=.04)
    i = len(b.p); b.ell([.062, .04, .062], [.045, .085, .06], k=.03).ell([.07, -.055, .02], [.024, .04, .02], k=.015).cap([.03, -.07, .15], [.032, -.095, .025], .026, .018, k=.02).ell([.033, -.112, .016], [.02, .028, .016], k=.01); b.mirror(i)
    h.ell([0, 0, 0], [.066, .06, .056]).ell([0, -.05, -.017], [.03, .02, .02], k=.02)
    i = len(h.p); h.ell([.016, -.063, -.016], [.018, .014, .014], k=.008).ell([.035, -.025, -.012], [.034, .035, .03], k=.03).cap([.036, .006, .035], [.05, .012, .078], .026, .005, k=.015).cap([.037, -.012, .045], [.048, -.004, .07], .012, .003, k=.006, op=1); h.mirror(i)
    t.chain([[0, 0, 0], [.07, .0, -.005], [.13, -.05, -.008], [.14, -.12, -.008], [.105, -.17, -.004]], [.02, .021, .021, .018], .02)
    for x in (1, -1): e.ell([x * .028, -.0485, .01], [.0165, .0125, .0165], k=.002); n.ell([x * .029, -.0585, .01], [.0055, .0042, .0125], k=.001)
    n.ell([0, -.0785, -.005], [.0085, .006, .0055], k=.001)
    return dict(body=mesh(b, .0052), head=mesh(h, .0036), tail=mesh(t, .005), eyes=mesh(e, .0022), nose=mesh(n, .0016))

def pig():
    p = Part()                                                       # crackling-skinned roast pig on its belly, .85 m
    p.ell([0, .05, .13], [.15, .3, .125]).ell([0, -.13, .14], [.135, .17, .12], k=.08).ell([0, -.33, .15], [.1, .12, .1], k=.05).cap([0, -.38, .13], [0, -.485, .12], .062, .048, k=.04)
    i = len(p.p); p.cap([.09, -.12, .07], [.2, -.26, .035], .055, .028, k=.04).cap([.1, .22, .08], [.2, .37, .035], .07, .028, k=.04).ell([.085, -.27, .24], [.03, .05, .06], rot(-35, 25), k=.015).ell([.022, -.5, .125], .011, k=.005, op=1).ell([.055, -.4, .185], .013, k=.006); p.mirror(i)
    p.chain([[0, .34, .17], [.03, .38, .2], [0, .4, .22], [-.02, .37, .235]], [.012, .008], .01)
    p.disp = lambda x, y, z: .0025 * sin(x * 110) * sin(y * 110) * ss(z, .12, .2)
    return dict(skin=mesh(p, .0085))

def pineapple():
    p = Part(); p.ell([0, 0, .11], [.07, .07, .105])
    def eyes(x, y, z): a = np.arctan2(y, x); return .0075 * (1 - np.abs(sin(a * 4 + z * 55) * sin(a * 4 - z * 55)) ** .5)
    p.disp = eyes; l = Part()
    for k in range(26): a = k * 2.4; f = k / 26; r = .02 * (1 - f) + .004; o = .055 * (1 - f) + .012; l.chain([[r * cos(a), r * sin(a), .2], [(r + o * .5) * cos(a), (r + o * .5) * sin(a), .25 + .05 * f], [(r + o * 1.25) * cos(a), (r + o * 1.25) * sin(a), .285 + .09 * f]], [.0085, .008, .0015], .003)
    return dict(fruit=mesh(p, .0048), leaf=mesh(l, .0042))

def moonblock():
    p = Part(); a = np.linspace(-1.15, 1.15, 15)                       # divination block: crescent, one round face, one flat
    p.chain([[.075 * sin(q), .075 * (1 - cos(q)) - .02, 0] for q in a], [.008, .022, .029, .022, .008], .01); p.box([0, 0, -.05], [.2, .2, .05], .002, k=.004, op=1)
    return dict(red=mesh(p, .0032))

def woodfish():
    p = Part(); p.ell([0, 0, .11], [.14, .15, .11]).box([0, -.1, .085], [.16, .08, .009], .004, k=.008, op=1).ell([0, .13, .13], [.05, .06, .04], k=.03)
    p.disp = lambda x, y, z: scrollwork(x, y, z, 48, .0025)
    return dict(wood=mesh(p, .0065))

ALL = dict(caishen=caishen, ingot=ingot, lion=lion, column_dragon=column_dragon, ridge_dragon=ridge_dragon, cat=cat, pig=pig, pineapple=pineapple, moonblock=moonblock, woodfish=woodfish)
