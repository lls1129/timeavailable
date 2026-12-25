"""Small tileable-texture toolkit (numpy). Everything wraps, so textures repeat without seams."""
import os, glob, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFile
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates

ImageFile.MAXBLOCK = 1 << 24
OUT = os.environ.get('CAISHEN_OUT', os.path.join(os.path.dirname(__file__), '../../public/caishen/assets'))
FONTS = os.environ.get('CAISHEN_FONTS', '')          # folder holding unpacked @fontsource packages


def rng(seed): return np.random.default_rng(seed)

def norm(a, lo=0., hi=1.):
    a = a - a.min(); a = a / (a.max() + 1e-9)
    return lo + a * (hi - lo)

def pink(n, beta=1.8, lo=1, hi=None, seed=0, aspect=(1, 1)):
    """Spectral noise in 0..1. aspect (small, large) stretches it along V. beta = roughness of the spectrum, lo/hi = cycles per tile kept."""
    h, w = (n, n) if np.isscalar(n) else n
    fy = np.fft.fftfreq(h)[:, None] * h; fx = np.fft.rfftfreq(w)[None] * w
    f = np.hypot(fx * aspect[0], fy * aspect[1]); f[0, 0] = 1
    amp = f ** (-beta / 2 - .5); amp[f < lo] = 0
    if hi: amp *= np.exp(-(f / hi) ** 2)
    r = rng(seed); ph = r.random(f.shape) * 2 * np.pi
    a = np.fft.irfft2(amp * np.exp(1j * ph) * r.rayleigh(1, f.shape), s=(h, w))
    a = (a - a.mean()) / (a.std() + 1e-9)
    return np.clip(a / 5 + .5, 0, 1)

def voronoi(n, cells, seed=0, jitter=1., aspect=1.):
    r = rng(seed); g = int(cells); gy = max(1, int(cells * aspect))
    px, py = np.meshgrid((np.arange(g) + .5) / g, (np.arange(gy) + .5) / gy)
    p = np.stack([px.ravel() + (r.random(g * gy) - .5) * jitter / g, py.ravel() + (r.random(g * gy) - .5) * jitter / gy], 1) % 1
    t = cKDTree(p, boxsize=1.0)
    c = (np.arange(n) + .5) / n; x, y = np.meshgrid(c, c)
    d, i = t.query(np.stack([x.ravel(), y.ravel()], 1), k=2)
    return d[:, 0].reshape(n, n) * g, d[:, 1].reshape(n, n) * g, i[:, 0].reshape(n, n)

def blur(a, s): return gaussian_filter(a, s if a.ndim == 2 else (s, s, 0), mode='wrap')

def warp(a, dx, dy):
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(float)
    c = [y + dy, x + dx]
    if a.ndim == 2: return map_coordinates(a, c, order=1, mode='wrap')
    return np.stack([map_coordinates(a[..., k], c, order=1, mode='wrap') for k in range(a.shape[2])], -1)

def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)

def lerp(a, b, t):
    a = np.asarray(a, float); b = np.asarray(b, float)
    if np.ndim(t) == 2: t = t[..., None]
    return a + (b - a) * t

def hexc(s):                                         # sRGB hex -> 0..1 sRGB triple
    s = s.lstrip('#'); return np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)])

def normals(height, strength):
    """height in 0..1, strength = height range measured in texels."""
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * .5 * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * .5 * strength
    l = 1 / np.sqrt(dx * dx + dy * dy + 1)
    return -dx * l, dy * l                            # +Y up in texture space

def save(name, rgb, q=84, ext='jpg'):
    a = np.clip(np.asarray(rgb) * 255 + .5, 0, 255).astype(np.uint8)
    p = os.path.join(OUT, f'{name}.{ext}')
    im = Image.fromarray(a)
    if ext == 'jpg': im.save(p, quality=q, subsampling=0 if name.endswith('_n') else 2, optimize=True, progressive=True)
    else: im.save(p, quality=q, method=6)
    return p

def material(name, albedo, height, rough, strength=4., q=80, nq=74, nsize=1024):
    """<name>_a = colour, <name>_n = normal.xy in RG and roughness in B."""
    nx, ny = normals(blur(height, .8), strength); r = np.clip(rough * np.ones_like(height), 0, 1)
    k = max(1, albedo.shape[0] // nsize); box = lambda a: a.reshape(a.shape[0] // k, k, a.shape[1] // k, k).mean((1, 3))
    save(name + '_a', albedo, q)
    save(name + '_n', np.stack([box(nx) * .5 + .5, box(ny) * .5 + .5, box(blur(r, .7))], -1), nq)
    print(f'{name:12s}', *(f"{os.path.getsize(os.path.join(OUT, name + s)) // 1024}K" for s in ('_a.jpg', '_n.jpg')), albedo.shape[:2])

# ---------- calligraphy ----------
_slices = {}
def _font(pkg, ch, size):
    """@fontsource ships CJK fonts in slices; find the slice that has the glyph."""
    from fontTools.ttLib import TTFont
    if pkg not in _slices:
        m = {}; tmp = os.path.join(FONTS, '_ttf', pkg); os.makedirs(tmp, exist_ok=True); idx = os.path.join(tmp, 'index.json')
        if os.path.exists(idx): _slices[pkg] = {int(k): v for k, v in json.load(open(idx)).items()}; return _font(pkg, ch, size)
        for f in sorted(glob.glob(os.path.join(FONTS, pkg, 'package/files/*normal*.woff2'))):
            t = os.path.join(tmp, os.path.basename(f)[:-6] + '.ttf')
            tt = TTFont(f)
            if not os.path.exists(t): tt.flavor = None; tt.save(t)
            for c in tt.getBestCmap(): m.setdefault(c, t)
        json.dump(m, open(idx, 'w')); _slices[pkg] = m
    return ImageFont.truetype(_slices[pkg][ord(ch)], size)

def text_mask(w, h, items, pkg='f_yuji-boku'):
    """items: (char, cx, cy, size). Returns 0..1 coverage, glyph boxes centred on (cx, cy)."""
    im = Image.new('L', (w * 2, h * 2)); d = ImageDraw.Draw(im)
    for ch, cx, cy, s in items:
        f = _font(pkg, ch, int(s * 2)); b = d.textbbox((0, 0), ch, font=f)
        d.text((cx * 2 - (b[0] + b[2]) / 2, cy * 2 - (b[1] + b[3]) / 2), ch, 255, font=f)
    return np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255
