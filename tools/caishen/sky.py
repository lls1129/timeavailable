"""Ray-marched cloudscapes over the bay: a Vice-coloured sunset and the same clouds at night.
Writes sky_dusk.jpg / sky_night.jpg (equirect strip, elevation -6..90 deg) and sky.npz (linear, for the light bake)."""
import os, sys, numpy as np, numba as nb
from texlib import save, pink
W, H = (int(a) for a in os.environ.get('SKY', '4096x1092').split('x')); EL0, EL1 = np.radians(-6), np.radians(90)
SUN_AZ, SUN_EL = np.radians(-28), np.radians(12)                         # azimuth from -Y (out to sea) towards -X; matches temple.py
WORK = os.environ.get('CAISHEN_WORK', '/tmp/caishen')

def noise3(n, beta, lo, hi, seed):
    f = np.fft.fftfreq(n) * n; k = np.sqrt(f[:, None, None] ** 2 + f[None, :, None] ** 2 + np.fft.rfftfreq(n)[None, None] ** 2 * n * n); k[0, 0, 0] = 1
    a = k ** (-beta / 2 - 1); a[k < lo] = 0; a *= np.exp(-(k / hi) ** 2); r = np.random.default_rng(seed)
    v = np.fft.irfftn(a * np.exp(2j * np.pi * r.random(k.shape)), s=(n,) * 3, axes=(0, 1, 2)); return np.clip(v / v.std() / 5 + .5, 0, 1).astype(np.float32)

@nb.njit(fastmath=True)
def tri(a, x, y, z):
    n = a.shape[0]; x = (x % 1.) * n; y = (y % 1.) * n; z = (z % 1.) * n; i, j, k = int(x), int(y), int(z); u, v, w = x - i, y - j, z - k
    i %= n; j %= n; k %= n; I, J, K = (i + 1) % n, (j + 1) % n, (k + 1) % n
    return (((a[i, j, k] * (1 - w) + a[i, j, K] * w) * (1 - v) + (a[i, J, k] * (1 - w) + a[i, J, K] * w) * v) * (1 - u) + ((a[I, j, k] * (1 - w) + a[I, j, K] * w) * (1 - v) + (a[I, J, k] * (1 - w) + a[I, J, K] * w) * v) * u)

Z0, Z1 = 1500., 2900.
@nb.njit(fastmath=True)
def dens(A, B, x, y, z, fine):
    h = (z - Z0) / (Z1 - Z0)
    if h < 0 or h > 1: return 0.
    prof = min(h * 7, 1.) * (1 - h) ** .7
    c = tri(A, x / 15000, y / 15000, z / 9000.) * .75 + tri(B, x / 6100 + .3, y / 6100, z / 6100.) * .45 - .1
    d = c - (1 - prof * .46)+ .0
    d = c * (.55 + .45 * prof) - .455
    if d <= 0: return 0.
    if fine: d -= (1 - tri(B, x / 1700, y / 1700, z / 1500.)) * .075 + (1 - tri(B, x / 560, y / 560, z / 500.)) * .035
    return max(0., d) * 5.

@nb.njit(parallel=True, fastmath=True)
def march(A, B, C, W, H, e0, e1, sd):
    out = np.zeros((H, W, 5), np.float32)                                # transmittance, sun light, ambient height, mean distance, cirrus
    for j in nb.prange(H):
        el = e1 + (e0 - e1) * (j + .5) / H; se, ce = np.sin(el), np.cos(el)
        for i in range(W):
            az = 2 * np.pi * (i + .5) / W; dx, dy = np.sin(az) * ce, np.cos(az) * ce
            T, L, Am, D, wt = 1., 0., 0., 0., 1e-5
            if se > .012:
                t0, t1 = Z0 / se, min(Z1 / se, 60000.); n = 46; st = (t1 - t0) / n; t = t0 + st * ((i * 7 + j * 13) % 16) / 16
                if t0 < 60000:
                    for _ in range(n):
                        x, y, z = dx * t, dy * t, se * t; d = dens(A, B, x, y, z, True)
                        if d > .002:
                            od = 0.; s = 90.
                            for m in range(6): od += dens(A, B, x + sd[0] * s, y + sd[1] * s, z + sd[2] * s, m < 2) * s * .9; s *= 1.75
                            a = 1 - np.exp(-d * min(st, 420.) * .012); w = T * a
                            L += w * (np.exp(-od * .0042) + .28 * np.exp(-od * .0011)) ; Am += w * (z - Z0) / (Z1 - Z0); D += w * t; wt += w; T *= 1 - a
                            if T < .01: break
                        t += st
                q = 7500 / max(se, .02); cx, cy = dx * q / 42000, dy * q / 42000
                ci = tri(C, cx * .35 + .2, cy * 1.5, .5) * .6 + tri(C, cx * 1.4, cy * 5., .2) * .4; out[j, i, 4] = max(0., min(1., (ci - .47) * 3.4)) * min(1., max(0., (se - .03) * 5))
            out[j, i, 0] = T; out[j, i, 1] = L / wt; out[j, i, 2] = Am / wt; out[j, i, 3] = D / wt
    return out

def sstep(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)

def compose():
    A = noise3(96, 2.1, 1, 12, 1); B = noise3(96, 1.9, 2, 40, 2); C = noise3(96, 1.8, 1, 48, 3)
    az = 2 * np.pi * (np.arange(W) + .5) / W; el = EL1 + (EL0 - EL1) * (np.arange(H) + .5) / H
    # image azimuth 0 = -Y (sea), increasing towards +X
    D = np.stack([np.cos(el)[:, None] * np.sin(az), -np.cos(el)[:, None] * np.cos(az), np.sin(el)[:, None] * np.ones(W)], -1)
    sun = np.array([np.sin(SUN_AZ) * np.cos(SUN_EL), -np.cos(SUN_AZ) * np.cos(SUN_EL), np.sin(SUN_EL)])
    m = march(A, B, C, W, H, EL0, EL1, np.array([sun[0], -sun[1], sun[2]])); T, L, Am, dist, ci = (m[..., k] for k in range(5))
    mu = np.clip(D @ sun, -1, 1); up = np.clip(D[..., 2], 0, 1); side = mu * .5 + .5; c = lambda *v: np.array(v, float); mix = lambda a, b, t: a + (b - a) * t[..., None]
    # --- sunset
    zen, mid = c(.10, .16, .42), mix(c(.42, .25, .50), c(.80, .34, .40), side ** 1.5); hor = mix(c(.62, .32, .46), c(1.9, .74, .26), side ** 2.2)
    s = mix(hor, mid, sstep(up, .0, .26)); s = mix(s, np.broadcast_to(zen, s.shape), sstep(up, .1, .85))
    s += np.exp((mu - 1) * 9)[..., None] * c(1.1, .42, .12) + np.exp((mu - 1) * 90)[..., None] * c(2.6, 1.2, .4)
    s += (np.exp(-((up - .13) / .09) ** 2) * (1 - side) ** 1.5)[..., None] * c(.32, .1, .16)
    s0 = s.copy(); s = mix(s, mix(c(.95, .42, .5), c(2.4, 1.05, .52), side ** 3), ci * .55)
    ph = .55 + 1.1 * side ** 6 + 2.2 * np.exp((mu - 1) * 14); lit = c(2.35, .92, .5)[None, None] * (L * ph)[..., None]; amb = mix(c(.24, .15, .3), c(.36, .3, .52), Am * 1.3)
    cl = lit + amb + (np.exp(-Am * 5) * side ** 2)[..., None] * c(.35, .1, .1); haze = np.clip(1 - np.exp(-dist / 26000), 0, 1); cl = mix(cl, s0, haze)
    dusk = mix(cl, s, T)
    # --- night: indigo dome, magenta city glow under the same clouds
    town = .5 + .5 * -D[..., 1] * -1; g = np.exp(-up * 6.5)
    n = mix(c(.055, .075, .19), c(.012, .018, .06), sstep(up, 0, .7)) + g[..., None] * mix(c(.06, .035, .09), c(.24, .075, .155), town)
    r = np.random.default_rng(5); st = np.zeros((H, W)); k = 3600; v = r.normal(size=(k, 3)); v[:, 2] = abs(v[:, 2]); v /= np.linalg.norm(v, axis=1)[:, None]
    jj = ((EL1 - np.arcsin(v[:, 2])) / (EL1 - EL0) * H).astype(int).clip(0, H - 1); ii = ((np.arctan2(v[:, 0], -v[:, 1]) / (2 * np.pi)) % 1 * W).astype(int); st[jj, ii] = r.random(k) ** 5 * 2.4 + .08
    n += (st * sstep(up, .05, .4) * (1 - ci))[..., None] * c(1, .96, .9)
    nc = (np.exp(-Am * 3.2) * (.25 + .9 * np.exp(-up * 2.6)))[..., None] * mix(c(.12, .07, .17), c(.36, .14, .27), town) + (L * .12)[..., None] * c(.3, .4, .7) + c(.012, .014, .035)
    nc = mix(nc, n, np.clip(haze * 1.1, 0, 1)); night = mix(nc, n, T)
    return dusk, night, sun

if __name__ == '__main__':
    dusk, night, sun = compose(); os.makedirs(WORK, exist_ok=True)
    enc = lambda x, k: np.clip(x / k, 0, 1) ** (1 / 2.2)                  # decoded at run time with the same scale
    save('sky_dusk', enc(dusk, 3.), 82); save('sky_night', enc(night, .6), 82); np.savez(os.path.join(WORK, 'sky.npz'), dusk=dusk[::4, ::4].astype(np.float32), night=night[::4, ::4].astype(np.float32), sun=sun)
