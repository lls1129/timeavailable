"""Bakes every tiling material and the painted signs. Run: CAISHEN_FONTS=... python textures.py"""
import sys
from texlib import *
only = set(sys.argv[1:])
def want(n): return not only or n in only

def paving():
    n = 2048; r = rng(3)                                              # one tile = 4.8 m
    rows = [0]; 
    while rows[-1] < n: rows.append(rows[-1] + int(r.integers(210, 300)))
    rows = np.array(rows[:-1] + [n]) if n - rows[-2] < 330 else np.array(rows); rows[-1] = n
    ident = np.zeros((n, n)); edge = np.full((n, n), 99.)
    wob = (pink(n, 1.5, 4, 90, 5) - .5) * 16; wob2 = (pink(n, 1.5, 4, 90, 6) - .5) * 16
    y, x = np.mgrid[0:n, 0:n].astype(float); yy = (y + wob); xx = (x + wob2) % n; k = 1
    for a, b in zip(rows[:-1], rows[1:]):
        m = (yy >= a) & (yy < b) if a else (yy < b) | (yy >= n)
        if b == n: m = (yy >= a) & (yy < n)
        cuts = [r.integers(0, 200)]
        while cuts[-1] < n + cuts[0] - 260: cuts.append(cuts[-1] + int(r.integers(330, 640)))
        cuts[-1] = n + cuts[0]
        ye = np.minimum(np.abs(yy - a), np.abs(yy - b))
        for c, e in zip(cuts[:-1], cuts[1:]):
            xs = (xx - c) % n; mm = m & (xs < e - c)
            ident[mm] = k; k += 1
            edge[mm] = np.minimum(ye, np.minimum(xs, e - c - xs))[mm]
    rv = r.random((k, 4)); idt = ident.astype(int)
    joint = 1 - smooth(edge, 4, 11); lip = smooth(edge, 6, 34)
    macro = pink(n, 2.2, 2, 40, 7); grain = pink(n, .6, 60, None, 8); mid = pink(n, 1.4, 12, 300, 9)
    pits = smooth(pink(n, .5, 90, 420, 10), .66, .8)
    crk1, crk2, _ = voronoi(n, 5, 11); w = (pink(n, 1.6, 3, None, 12) - .5) * 260
    crack = 1 - smooth(warp(crk2 - crk1, w, np.roll(w, 700, 0)), .0, .012); crack *= smooth(pink(n, 2, 2, 8, 13), .55, .65)
    tone = rv[idt, 0]; warmth = rv[idt, 1]
    col = lerp(hexc('#7d7872'), hexc('#a69c8f'), tone); col = lerp(col, hexc('#8d8078'), warmth * .5)
    col = col * (.72 + .56 * mid + .5 * (grain - .5) + .35 * (macro - .5))[..., None]
    col = lerp(col, hexc('#4b463f'), pits * .7); col = lerp(col, hexc('#2a2622'), crack * .85)
    dirt = (1 - lip) * .75 + smooth(macro, .52, .75) * .35
    col = lerp(col, col * hexc('#8a7a64')[None, None] , np.clip(dirt, 0, 1))
    moss = joint * smooth(pink(n, 1.6, 6, 80, 14), .45, .6)
    col = lerp(col, hexc('#3a342c'), joint * .9); col = lerp(col, hexc('#4d5a2c'), moss * .75)
    h = .55 + rv[idt, 2] * .12 + (rv[idt, 3] - .5) * .1 * (x / n) + lip * .22 + (mid - .5) * .22 + (grain - .5) * .1 - pits * .1 - crack * .2
    h = h * (1 - joint) + .18 * joint
    ro = np.clip(.62 + (grain - .5) * .4 + pits * .15 + joint * .25 - lip * .08, 0, 1)
    material('paving', col, h, ro, 20, 74)

def granite():
    n = 1024                                                            # 2 m
    a = pink(n, .3, 80, None, 21); b = pink(n, .5, 50, 300, 22); m = pink(n, 2., 2, 60, 23); st = pink((n, n), 1.8, 1, 90, 24, (1, 6))
    col = lerp(hexc('#8f8a84'), hexc('#b7b0a6'), np.clip(m * 1.5 - .25, 0, 1))
    col = lerp(col, hexc('#4c4844'), smooth(a, .62, .74) * .7); col = lerp(col, hexc('#d8cfc4'), smooth(b, .62, .75) * .5)
    stain = smooth(st, .5, .72); col = lerp(col, col * hexc('#80705c'), stain * .7)
    col = lerp(col, hexc('#5d6640'), smooth(pink(n, 1.8, 3, 60, 25), .62, .78) * .3)
    chis = pink((n, n), .9, 20, 400, 26, (.35, 1.6))
    h = .5 + (m - .5) * .5 + (chis - .5) * .5 + (a - .5) * .35
    material('granite', col, h, .66 + (b - .5) * .3 + stain * .1, 8)

def plaster():
    n = 1024                                                            # 3 m, vermilion temple wall
    m = pink(n, 2.1, 1, 80, 31); f = pink(n, 1., 40, None, 32); drip = pink((n, n), 1.7, 1, 120, 33, (.6, 9))
    col = lerp(hexc('#8e2417'), hexc('#b23a22'), np.clip(m * 1.8 - .4, 0, 1)) * (.86 + .28 * f)[..., None]
    col = lerp(col, hexc('#4a1a14'), smooth(drip, .52, .74) * .55); col = lerp(col, hexc('#c98d72'), smooth(pink(n, 1.6, 4, 90, 34), .68, .85) * .22)
    chip = smooth(pink(n, 1.5, 5, 220, 35), .8, .82); col = lerp(col, hexc('#b8a48c') * 1, chip * .85)
    e1, e2, _ = voronoi(n, 6, 36); w = (pink(n, 1.6, 3, None, 37) - .5) * 120
    cr = (1 - smooth(warp(e2 - e1, w, np.roll(w, 300, 1)), 0, .012)) * smooth(m, .5, .6); col = lerp(col, hexc('#33100c'), cr * .7)
    h = .6 + (m - .5) * .5 + (f - .5) * .25 - chip * .3 - cr * .2
    material('plaster', col, h, .72 + (f - .5) * .2 + chip * .15, 8)

def lacquer():
    n = 1024                                                            # 1.5 m, polished red lacquer
    m = pink(n, 2., 1, 60, 41); f = pink((n, n), 1., 10, None, 42, (.25, 3)); s = pink((n, n), .2, 60, None, 43, (.08, 2))
    col = lerp(hexc('#7f0f0c'), hexc('#a81a12'), np.clip(m * 1.6 - .3, 0, 1)) * (.93 + .14 * f)[..., None]
    c1, c2, _ = voronoi(n, 34, 44, 1., .45); cr = 1 - smooth(c2 - c1, 0, .05); cr *= smooth(pink(n, 1.8, 2, 30, 45), .52, .68)
    col = lerp(col, hexc('#3a0706'), cr * .5); wear = smooth(pink((n, n), 1.5, 4, 200, 46, (.4, 2)), .72, .8); col = lerp(col, hexc('#5b2a1c'), wear * .6)
    h = .5 + (f - .5) * .25 - cr * .12 - wear * .12 + (m - .5) * .3
    material('lacquer', col, h, .24 + (s - .5) * .25 + cr * .2 + wear * .3 + (m - .5) * .2, 3.2)

def gold():
    n = 1024                                                            # .8 m of gilding: leaf seams, rub-through, dents
    c1, c2, ident = voronoi(n, 9, 51, .5); tone = rng(5).random(ident.max() + 1)[ident]
    m = pink(n, 1.9, 2, 90, 52); f = pink(n, 1., 30, None, 53); dents = pink(n, 1.6, 10, 130, 54)
    seam = 1 - smooth(c2 - c1, 0, .02)
    col = lerp(hexc('#d9992f'), hexc('#ffd06b'), np.clip(m * .9 + tone * .35 - .15, 0, 1)) * (.93 + .14 * f)[..., None]
    col = lerp(col, hexc('#b8741d'), seam * .4)
    rub = smooth(pink(n, 1.5, 4, 260, 55), .79, .86); col = lerp(col, hexc('#8a3a18'), rub * .6)
    grime = smooth(m, .55, .8); col = lerp(col, hexc('#8c5c1e'), grime * .35)
    h = .5 + (dents - .5) * .8 + (f - .5) * .12 - rub * .06 + seam * .04
    material('gold', col, h, .27 + (f - .5) * .22 + rub * .35 + grime * .14, 7)

def tile():
    n = 512                                                             # neutral glaze, tinted per material; 1 m
    m = pink(n, 1.8, 1, 60, 61); f = pink(n, .9, 30, None, 62); drip = pink((n, n), 1.6, 1, 90, 63, (.7, 5))
    col = np.ones((n, n, 3)) * (.62 + .5 * m + .16 * (f - .5))[..., None]
    col = lerp(col, hexc('#5a5140'), smooth(drip, .56, .76) * .55); col = lerp(col, hexc('#77804a'), smooth(pink(n, 1.7, 3, 80, 64), .66, .8) * .4)
    cz1, cz2, _ = voronoi(n, 30, 65); cz = 1 - smooth(cz2 - cz1, 0, .05); col = lerp(col, col * .7, cz * .4)
    material('tile', col, .5 + (m - .5) * .5 + (f - .5) * .15 - cz * .05, .24 + smooth(drip, .5, .8) * .4 + (f - .5) * .15, 4)

def wood():
    n = 1024                                                            # 1.5 m, dark rosewood; grain runs along V
    w = (pink(n, 2.2, 1, 12, 71) - .5) * 160; gx = np.mgrid[0:n, 0:n][1] / n
    base = pink((n, n), 1.5, 4, None, 72, (.05, 1)); base = warp(base, w, 0 * w); pores = pink((n, n), .4, 60, None, 73, (.05, 1.6))
    ring = .5 + .5 * np.sin(2 * np.pi * (gx * 14 + warp(pink(n, 2.2, 1, 9, 74), w * .2, 0 * w) * 9))
    t = np.clip(base * .8 + ring * .35 - .1, 0, 1)
    col = lerp(hexc('#2b120a'), hexc('#6d3418'), t); col = lerp(col, hexc('#160805'), smooth(pores, .6, .75) * .6)
    material('wood', col, .5 + (base - .5) * .5 - smooth(pores, .6, .75) * .2, .36 + (pores - .5) * .3 + (1 - t) * .08, 4)

def bronze():
    n = 1024                                                            # 1.2 m, dark bronze with verdigris in the recesses
    m = pink(n, 1.9, 2, 90, 81); f = pink(n, .9, 40, None, 82); drip = pink((n, n), 1.6, 2, 150, 83, (.6, 6)); p = smooth(pink(n, .7, 60, 300, 84), .64, .76)
    col = lerp(hexc('#5b4024'), hexc('#a0753c'), np.clip(m * 1.7 - .35, 0, 1)) * (.88 + .24 * f)[..., None]
    pat = np.clip(smooth(drip, .56, .8) * .7 + smooth(pink(n, 1.6, 3, 120, 85), .68, .8) * .6 + p * .15, 0, 1)
    col = lerp(col, lerp(hexc('#355a4e'), hexc('#6b9b86'), f), pat * .62); col = lerp(col, hexc('#1f150d'), p * .5)
    material('bronze', col, .5 + (m - .5) * .4 + (f - .5) * .2 - p * .2 + pat * .08, .36 + pat * .36 + (f - .5) * .2, 6)

def floor():
    n = 1024; k = 2                                                     # 1.2 m: 2x2 oiled dark brick tiles, polished by feet
    y, x = np.mgrid[0:n, 0:n]; s = n // k; ex = np.minimum(x % s, s - x % s); ey = np.minimum(y % s, s - y % s); e = np.minimum(ex, ey).astype(float)
    ident = (x // s) + k * (y // s); tone = np.array([.35, .7, .55, .2])[ident]
    m = pink(n, 2., 2, 90, 91); f = pink(n, .9, 40, None, 92); j = 1 - smooth(e, 1.5, 4.5); bev = smooth(e, 3, 14)
    scr = smooth(pink((n, n), .4, 50, None, 93, (.08, 1)), .66, .78) * .5 + smooth(pink((n, n), .4, 50, None, 94, (1, .08)), .68, .8) * .5
    col = lerp(hexc('#3b3029'), hexc('#5e4c3e'), np.clip(tone * .6 + m * .7 - .15, 0, 1)) * (.88 + .24 * f)[..., None]
    col = lerp(col, hexc('#120d0a'), j * .85); col = lerp(col, col * 1.25, scr * .4)
    material('floor', col, .5 + bev * .15 + tone * .06 - j * .4 + (m - .5) * .25, .3 + (f - .5) * .22 + scr * .22 + j * .4 + smooth(m, .5, .8) * .22, 6)

def asphalt():
    n = 1024                                                            # 3 m pink-coral promenade pavers with a herringbone
    y, x = np.mgrid[0:n, 0:n]; u = 64                                  # brick 2u x u
    i, j = x // u, y // u; d = (i - j) % 4
    horiz = d < 2; bx = np.where(horiz, (x - (j * u + 0)) % (4 * u), x % u); by = np.where(horiz, y % u, (y - (i * u - 2 * u + u)) % (4 * u))
    lx = np.where(horiz, np.minimum(bx % (2 * u), 2 * u - bx % (2 * u)), np.minimum(x % u, u - x % u))
    ly = np.where(horiz, np.minimum(y % u, u - y % u), np.minimum(by % (2 * u), 2 * u - by % (2 * u)))
    e = np.minimum(lx, ly).astype(float)
    ident = np.where(horiz, (j % 16) * 64 + ((x - j * u) // (2 * u)) % 8, 2048 + (i % 16) * 64 + ((y - i * u - u) // (2 * u)) % 8); tone = rng(8).random(4096)[ident]
    m = pink(n, 2., 1, 60, 101); f = pink(n, .6, 60, None, 102); jn = 1 - smooth(e, 2, 6)
    col = lerp(hexc('#8d6a5e'), hexc('#b58d7c'), np.clip(tone * .8 + m * .5 - .15, 0, 1)) * (.8 + .4 * f)[..., None]
    col = lerp(col, hexc('#5d5450'), smooth(m, .5, .75) * .45); col = lerp(col, hexc('#2f2825'), jn * .85)
    material('pavers', col, .5 + tone * .06 - jn * .35 + (f - .5) * .3, .7 + (f - .5) * .25, 6)

def sand():
    n = 512; m = pink(n, 1.6, 2, None, 111); f = pink(n, .3, 60, None, 112)
    col = lerp(hexc('#b79a76'), hexc('#dcc29b'), m) * (.88 + .24 * f)[..., None]
    material('sand', col, m * .8 + f * .2, .9, 10)

# ---------- painted timber and cloth ----------
def cloudy(d, cx, cy, s, col, w):
    for a, r0 in ((0, 1.), (.5, .62), (0, .3)): d.arc([cx - r0 * s, cy - r0 * s, cx + r0 * s, cy + r0 * s], 180 + a * 90, 500 + a * 60, fill=col, width=w)

def beam():
    """Painted architrave: gold line-work over blue and green, 3 m x .42 m, mirrored so it repeats."""
    W, H = 2048, 288; S = 2; im = Image.new('RGB', (W * S // 2, H * S), '#0f3f63'); d = ImageDraw.Draw(im); w, h = im.size
    G, L, Bl, Gr, R, K = '#e8b23c', '#ffe08a', '#14558a', '#1c7a5c', '#a3201a', '#0a2233'
    def lozenge(x0, x1, fill, inset=0, tip=70):
        t = inset; p = [(x0 + t, h / 2), (x0 + tip + t * .5, t + 14), (x1 - tip - t * .5, t + 14), (x1 - t, h / 2), (x1 - tip - t * .5, h - t - 14), (x0 + tip + t * .5, h - t - 14)]
        d.polygon(p, fill=fill); d.line(p + [p[0]], fill=G, width=9); q = p; d.line(q + [q[0]], fill=L, width=3)
    for i, x in enumerate(range(-160, w + 200, 116)):                   # chevron bands behind
        d.polygon([(x, 0), (x + 58, 0), (x + 128, h / 2), (x + 58, h), (x, h), (x + 70, h / 2)], fill=(Gr if i % 2 else Bl)); d.line([(x, 0), (x + 70, h / 2), (x, h)], fill=G, width=7); d.line([(x + 58, 0), (x + 128, h / 2), (x + 58, h)], fill=L, width=3)
    lozenge(w * .30, w + (w * .70), Gr); lozenge(w * .33, w + w * .67, Bl, 26); lozenge(w * .36, w + w * .64, R, 52)
    r = rng(4)
    for k in range(9):                                                   # scrolling clouds on the red field
        cx = w * .47 + k * w * .065; cy = h / 2 + (40 if k % 2 else -40); cloudy(d, cx, cy, 46, G, 9); cloudy(d, cx + 40, cy + 14, 28, L, 6)
    d.ellipse([w - 120, h / 2 - 120, w + 120, h / 2 + 120], fill=K, outline=G, width=12); d.ellipse([w - 90, h / 2 - 90, w + 90, h / 2 + 90], outline=L, width=5)
    cx = int(w * .14)
    for rr, c in ((132, K), (120, Gr), (96, L), (88, Bl), (60, G), (50, R), (24, L)): d.ellipse([cx - rr, h / 2 - rr, cx + rr, h / 2 + rr], fill=c)
    for a in range(12): t = a * np.pi / 6; d.line([(cx + 60 * np.cos(t), h / 2 + 60 * np.sin(t)), (cx + 118 * np.cos(t), h / 2 + 118 * np.sin(t))], fill=G, width=6)
    d.rectangle([0, 0, w, 16], fill=G); d.rectangle([0, h - 16, w, h], fill=G); d.rectangle([0, 18, w, 26], fill=K); d.rectangle([0, h - 26, w, h - 18], fill=K)
    half = im.resize((W // 2, H), Image.LANCZOS); full = Image.new('RGB', (W, H)); full.paste(half, (0, 0)); full.paste(half.transpose(Image.FLIP_LEFT_RIGHT), (W // 2, 0))
    a = np.asarray(full, float) / 255; gd = np.clip((a[..., 0] - a[..., 2] - .35) * 3, 0, 1) * smooth(a[..., 1], .45, .6)
    wear = pink((H, W), 1.5, 3, None, 121); f = pink((H, W), .8, 40, None, 122)
    a = a * (.72 + .4 * wear + .16 * (f - .5))[..., None]; chip = smooth(wear, .7, .76); a = lerp(a, hexc('#6b4a35'), chip * .7)
    material('beam', a, blur(gd, 1.2) * .7 + f * .12 - chip * .2, .5 - gd * .22 + chip * .2, 3.)
    return full

def coffer():
    """One painted ceiling coffer (.9 m): gold crane-and-cloud roundel on malachite."""
    n = 512; S = 2; N = n * S; im = Image.new('RGB', (N, N), '#0e4a3b'); d = ImageDraw.Draw(im); c = N / 2; G, L = '#d9a133', '#ffdc85'
    d.rectangle([0, 0, N, N], outline='#7a140f', width=54); d.rectangle([54, 54, N - 54, N - 54], outline=G, width=12); d.rectangle([80, 80, N - 80, N - 80], outline='#1a5f8d', width=22)
    for x in (120, N - 120):
        for y in (120, N - 120): cloudy(d, x, y, 40, G, 9); cloudy(d, x + 14, y + 6, 20, L, 5)
    for rr, f, o in ((372, '#123f66', G), (330, '#0b2c4a', L)): d.ellipse([c - rr, c - rr, c + rr, c + rr], fill=f, outline=o, width=12)
    for k in range(8):
        t = k * np.pi / 4; x, y = c + 210 * np.cos(t), c + 210 * np.sin(t); cloudy(d, x, y, 62, G, 11); cloudy(d, x + 20 * np.cos(t), y + 20 * np.sin(t), 34, L, 6)
        d.polygon([(c + 60 * np.cos(t - .3), c + 60 * np.sin(t - .3)), (c + 150 * np.cos(t), c + 150 * np.sin(t)), (c + 60 * np.cos(t + .3), c + 60 * np.sin(t + .3))], fill='#9c221a', outline=G)
    d.ellipse([c - 64, c - 64, c + 64, c + 64], fill=G, outline=L, width=8); d.ellipse([c - 34, c - 34, c + 34, c + 34], fill='#9c221a')
    a = np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255; gd = np.clip((a[..., 0] - a[..., 2] - .35) * 3, 0, 1) * smooth(a[..., 1], .42, .55)
    w = pink(n, 1.6, 2, None, 131); a = a * (.7 + .5 * w)[..., None]
    material('coffer', a, blur(gd, 1.) * .8 + w * .1, .55 - gd * .25, 3.)

def bracket():
    """Dougong timber faces: left half blue, right half green, each edged in white and gold. Mapped 0..1 per face."""
    im = Image.new('RGB', (512, 256)); d = ImageDraw.Draw(im)
    for x, c, k in ((0, '#164f86', '#0d3259'), (256, '#1b7357', '#0e4634')):
        d.rectangle([x, 0, x + 255, 255], fill='#dba236'); d.rectangle([x + 18, 18, x + 237, 237], fill='#e9e2cf'); d.rectangle([x + 28, 28, x + 227, 227], fill=c); d.rectangle([x + 66, 66, x + 189, 189], fill=k)
    a = np.asarray(im, float) / 255; w = pink((256, 512), 1.5, 2, None, 181); f = pink((256, 512), .8, 30, None, 182); a = a * (.7 + .42 * w + .2 * (f - .5))[..., None]
    a = lerp(a, hexc('#6b4a35'), smooth(w, .7, .76) * .6); material('bracket', a, a[..., 0] * .5 + f * .12, .56, 2.)

def lamps():
    """Wall of little votive lamps: 6x6 gilded niches; emissive in _e."""
    n = 768; c = n // 6; yy, xx = np.mgrid[0:n, 0:n]; lx, ly = (xx % c) / c - .5, (yy % c) / c - .5; r = rng(12); lv = (.55 + .45 * r.random(36))[(xx // c) + 6 * (yy // c)]
    arch = np.maximum(np.abs(lx) - .34, np.where(ly < -.05, np.hypot(lx, ly + .05) - .34, np.abs(ly) - .42)); hole = 1 - smooth(arch, -.01, .015); rim = 1 - smooth(np.abs(arch - .035), .01, .03)
    fig = np.minimum(np.hypot(lx / .8, (ly + .13)) - .085, np.maximum(np.abs(lx) - .1 - .22 * (ly - .0), np.abs(ly - .16) - .2)); fig = (1 - smooth(fig, -.005, .02)) * hole
    m = pink(n, 1.6, 2, None, 191); g = lerp(hexc('#b87a22'), hexc('#ffce66'), m); d = np.hypot(lx, ly - .22); gl = np.exp(-d * 5.2) * lv
    a = lerp(g * .62, g, rim); a = lerp(a, hexc('#5a1b0c') * 1., hole * (1 - fig)); a = lerp(a, g, fig * .9)
    e = hole[..., None] * (lerp(hexc('#ff7a1c'), hexc('#ffd98a'), np.clip(gl * 1.2, 0, 1)) * (gl * (1.1 - .45 * fig))[..., None])
    material('lamps', a, blur((1 - hole) * .5 + fig * .4 + rim * .4, 1.2), .34, 7); save('lamps_e', e, 80)

def brocade():
    """Red silk with a woven gold pattern: longevity roundels over linked coins; 1 m."""
    n = 1024; S = 2; N = n * S; im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); q = N // 8
    for i in range(-1, 9):
        for j in range(-1, 9):
            x, y = i * q + (q // 2 if j % 2 else 0), j * q; d.arc([x - q * .72, y - q * .72, x + q * .72, y + q * .72], 0, 360, fill=90, width=5)
    for i in range(-1, 3):
        for j in range(-1, 3):
            for ox, oy in ((0, 0), (N // 4, N // 4)):
                x, y = i * N // 2 + ox, j * N // 2 + oy; R = 178
                d.ellipse([x - R, y - R, x + R, y + R], fill=0, outline=255, width=12); d.ellipse([x - R + 26, y - R + 26, x + R - 26, y + R - 26], outline=255, width=6)
                for k in range(16): t = k * np.pi / 8; cloudy(d, x + 134 * np.cos(t), y + 134 * np.sin(t), 15, 255, 5)
                for yy, ww in ((-70, 60), (-42, 84), (-14, 60), (14, 84), (42, 60), (70, 84)): d.rectangle([x - ww, y + yy - 6, x + ww, y + yy + 6], fill=255)
                d.rectangle([x - 6, y - 88, x + 6, y + 84], fill=255); d.rectangle([x - 62, y - 42, x - 50, y + 70], fill=255); d.rectangle([x + 50, y - 42, x + 62, y + 70], fill=255)
    g = np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255; yy, xx = np.mgrid[0:n, 0:n]
    weave = .5 + .25 * np.sin(xx * 2 * np.pi / 4) + .25 * np.sin(yy * 2 * np.pi / 4); m = pink(n, 1.8, 1, 60, 141)
    red = lerp(hexc('#7e0c10'), hexc('#a5141a'), m) * (.9 + .2 * weave)[..., None]; gd = lerp(hexc('#c98d2c'), hexc('#f5c75e'), weave)
    material('brocade', lerp(red, gd, g), blur(g, .8) * .5 + weave * .22 + (m - .5) * .4, .62 - .24 * g, 3.4)

def cushion():
    n = 512; im = Image.new('RGB', (1024, 1024), '#c8901f'); d = ImageDraw.Draw(im); c = 512
    for rr, col in ((500, '#8f1411'), (430, '#e2ac3a'), (410, '#8f1411'), (300, '#e2ac3a'), (286, '#6d0d0d')): d.ellipse([c - rr, c - rr, c + rr, c + rr], fill=col)
    for k in range(16):
        t = k * np.pi / 8; p = lambda r0, o: (c + r0 * np.cos(t + o), c + r0 * np.sin(t + o))
        d.polygon([p(300, 0), p(352, -.13), p(404, 0), p(352, .13)], fill='#e2ac3a'); d.polygon([p(90, 0), p(180, -.17), p(270, 0), p(180, .17)], fill='#c9202a', outline='#e2ac3a')
    d.ellipse([c - 84, c - 84, c + 84, c + 84], fill='#e2ac3a')
    a = np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255; yy, xx = np.mgrid[0:n, 0:n]; wv = .5 + .25 * np.sin(xx * np.pi / 2) + .25 * np.sin(yy * np.pi / 2)
    a *= (.8 + .2 * wv + .3 * (pink(n, 1.6, 2, None, 151) - .5))[..., None]
    material('cushion', a, wv * .5 + a[..., 1] * .3, .8, 3)

# ---------- signs ----------
SIGNS = {}                                                              # name -> (x, y, w, h) in a 2048 atlas
def signs():
    N = 2048; col = np.zeros((N, N, 3)); hgt = np.zeros((N, N)); ro = np.ones((N, N)) * .5; met = np.zeros((N, N)); glow = np.zeros((N, N))
    f = pink(N, 1., 30, None, 161); m = pink(N, 1.9, 2, 90, 162); leaf = lerp(hexc('#dd9c2e'), hexc('#ffd878'), np.clip(m * 1.2 - .1, 0, 1)) * (.92 + .16 * f)[..., None]
    def put(name, x, y, w, h, items, ground, frame=26, pkg='f_yuji-boku', ink=None, emit=0.):
        SIGNS[name] = (x, y, w, h); s = np.s_[y:y + h, x:x + w]
        t = text_mask(w, h, items, pkg); yy, xx = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy))
        fr = (e < frame).astype(float) if frame else np.zeros((h, w)); inner = ((e > frame * 1.5) & (e < frame * 1.5 + 5)).astype(float) if frame else fr
        fret = fr * ((((xx + yy) // 9) % 2 == 0) * .5 + .5); g = np.clip(np.maximum(t, np.maximum(fr, inner)), 0, 1)
        base = hexc(ground) * (.8 + .4 * f[s])[..., None]
        c = lerp(base, leaf[s] if ink is None else hexc(ink) * np.ones((h, w, 3)), g if ink is None else t)
        if ink is not None and frame: c = lerp(c, leaf[s], np.maximum(fr, inner))
        col[s] = c; mt = g if ink is None else np.maximum(fr, inner)
        bev = np.clip(gaussian_filter(t, 1.5) + gaussian_filter(t, 5) * .8, 0, 1.6) / 1.6
        hgt[s] = np.maximum(bev, fr * .5 + fret * .3) ; met[s] = mt; ro[s] = .32 - .05 * mt; glow[s] = t * emit
    row = lambda s, w, h, sz, y=None: [(c, w * (i + .5 + .18 * (1 - 2 * i / max(1, len(s) - 1)) * (len(s) > 1) * .6) / len(s), y or h / 2, sz) for i, c in enumerate(s)]
    colm = lambda s, w, h, sz, pad=.03: [(c, w / 2, h * (pad + (1 - 2 * pad) * (i + .5) / len(s)), sz) for i, c in enumerate(s)]
    put('temple', 0, 0, 1024, 400, row('廟神財', 1024, 400, 300), '#0d2f4d', 34)          # read right to left, as on an old plaque
    put('hall', 0, 400, 1024, 330, row('寶進財招', 1024, 330, 220), '#7a0f0d', 28)
    put('gate', 0, 730, 1024, 300, row('通亨運財', 1024, 300, 210), '#0d2f4d', 26)
    for i, s in enumerate(('財源廣進達三江', '生意興隆通四海')): put(f'couplet{i}', 1024 + i * 230, 0, 220, 1360, colm(s, 220, 1360, 176), '#8d120e', 14)
    for i, s in enumerate(('心誠則靈', '有求必應')): put(f'scroll{i}', 1484 + i * 230, 0, 220, 900, colm(s, 220, 900, 176, .06), '#5f0a0b', 14)
    put('fu', 1484, 900, 450, 450, [('福', 225, 225, 350)], '#a9150f', 18)
    put('ingots', 0, 1030, 512, 330, row('金進斗日', 512, 330, 110), '#6f0b0c', 18)
    put('banner', 512, 1030, 512, 330, row('寶進財招', 512, 330, 118), '#b3160f', 16)
    put('fa', 0, 1360, 340, 340, [('發', 170, 170, 270)], '#14060a', 0, ink='#ff5fa8', emit=1.)
    put('eight', 340, 1360, 684, 340, [('8', 122, 170, 250), ('8', 342, 170, 250), ('8', 562, 170, 250)], '#0a0a14', 0, 'f_monoton', ink='#4fe6ff', emit=1.)
    put('caishen', 1024, 1360, 300, 688, colm('財神到', 300, 688, 230), '#12060a', 0, ink='#ffb23e', emit=1.)
    put('hotel1', 1324, 1360, 724, 220, [(c, 62 + i * 100, 110, 96) for i, c in enumerate('OCEAN88')], '#0b0a16', 0, 'f_monoton', ink='#ff6fb7', emit=1.)
    put('hotel2', 1324, 1580, 724, 220, [(c, 62 + i * 100, 110, 96) for i, c in enumerate('FORTUNE')], '#0b0a16', 0, 'f_monoton', ink='#5ff0d8', emit=1.)
    put('tea', 1324, 1800, 724, 248, row('奶茶海鮮', 724, 248, 170), '#0b0a16', 0, 'f_lxgw-wenkai-tc', ink='#ffe45e', emit=1.)
    put('drum', 0, 1700, 340, 340, [('財', 170, 170, 210)], '#d8c49c', 0, ink='#7c1510')
    put('envelope', 340, 1700, 240, 340, [('福', 120, 150, 150)], '#c41a14', 12)
    put('paper', 580, 1700, 440, 340, [('福', 220, 170, 130)], '#caa65a', 0, ink='#a3150f')
    save('signs_a', col, 86); nx, ny = normals(hgt, 7); save('signs_n', np.stack([nx * .5 + .5, ny * .5 + .5, ro], -1), 84)
    save('signs_m', np.stack([met, glow, met * 0], -1), 78)
    import json; json.dump(SIGNS, open(os.path.join(os.path.dirname(__file__), 'signs.json'), 'w')); print('signs', len(SIGNS))

def facade():
    """Stucco hotel facade cell sheet: 8x8 windows; colour + emissive (which rooms are lit)."""
    n = 1024; c = n // 8; r = rng(9); yy, xx = np.mgrid[0:n, 0:n]; lx, ly = xx % c, yy % c
    win = ((lx > 22) & (lx < c - 22) & (ly > 26) & (ly < c - 22)).astype(float); mull = ((np.abs(lx - c / 2) < 2) | (np.abs(ly - c * .42) < 2)) * win
    sill = ((ly >= c - 22) & (ly < c - 16) & (lx > 14) & (lx < c - 14)).astype(float); shade = ((ly > 18) & (ly <= 26) & (lx > 14) & (lx < c - 14)).astype(float)
    ident = (xx // c) + 8 * (yy // c); lit = (r.random(64) < .42)[ident] * 1.; tint = np.array([hexc(['#ffd59a', '#ffc27a', '#ffe7c4', '#ff9ec4', '#9fe9ff'][k]) for k in r.choice(5, 64, p=[.35, .25, .2, .1, .1])])[ident]
    m = pink(n, 2., 1, None, 171); drip = pink((n, n), 1.7, 1, 120, 172, (.6, 8)); wall = np.ones((n, n, 3)) * (.78 + .3 * (m - .5))[..., None]
    wall = lerp(wall, wall * hexc('#8d8078'), smooth(drip, .52, .75) * .6); wall = lerp(wall, [.95] * 3, sill); wall = lerp(wall, [.3] * 3, shade)
    glass = lerp(hexc('#1b2733'), hexc('#48606e'), smooth(ly / c, .2, .9)); col = lerp(wall, glass, win); col = lerp(col, [.85] * 3, mull)
    cur = np.clip((np.abs(lx - c / 2) / (c / 2) - .1) * 1.6, 0, 1) * .5 + .5; em = tint * (win * lit * (1 - mull) * cur * (.6 + .4 * pink(n, 1.8, 8, None, 173)))[..., None]
    save('facade_a', col, 80); save('facade_e', em, 80)

ALL = 'paving granite plaster lacquer gold tile wood bronze floor asphalt sand beam coffer bracket lamps brocade cushion signs facade'.split()
def run(k): globals()[k]()
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as p: p.map(run, [k for k in ALL if want(k)], chunksize=1)
