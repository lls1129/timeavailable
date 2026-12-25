"""Subset the display fonts to the characters the game prints. CAISHEN_FONTS = folder with unpacked @fontsource packages."""
import os, re, sys, glob, io
from fontTools import subset
from fontTools.ttLib import TTFont
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '../../public/caishen'); F = os.environ['CAISHEN_FONTS']
text = ''.join(open(p, encoding='utf8').read() for p in glob.glob(WEB + '/js/*.js') + glob.glob(WEB + '/index.html')); han = sorted({c for c in text if '\u3400' <= c <= '\u9fff'} | set('，。：！？、·—…「」0123456789'))
def files(pat): return sorted(glob.glob(os.path.join(F, pat), recursive=True))
def cut(srcs, chars, out):
    need, parts = set(map(ord, chars)), []
    for s in srcs:
        t = TTFont(s); have = need & set(t.getBestCmap()); need -= have
        if not have: continue
        o = subset.Options(); o.flavor = None; o.layout_features = ['kern', 'liga', 'tnum', 'vert']; o.notdef_outline = True; q = subset.Subsetter(o); q.populate(unicodes=have); q.subset(t); b = io.BytesIO(); t.flavor = None; t.save(b); p = f'/tmp/_f{len(parts)}.ttf'; open(p, 'wb').write(b.getvalue()); parts.append(p)
    if len(parts) > 1: from fontTools.merge import Merger; t = Merger().merge(parts)
    else: t = TTFont(parts[0])
    t.flavor = 'woff2'; t.save(os.path.join(WEB, 'fonts', out)); [os.remove(p) for p in parts]; print(out, os.path.getsize(os.path.join(WEB, 'fonts', out)) // 1024, 'KB, missing:', ''.join(map(chr, sorted(need))))
cut(files('fm/**/*400-normal.woff2'), han, 'brush.woff2')
lat = ''.join(chr(c) for c in range(32, 127)) + '¥·×—’“”←→↑↓'
cut(files('f_barlow-condensed/**/*latin-600-normal.woff2'), lat, 'cond-600.woff2'); cut(files('f_barlow-condensed/**/*latin-800-italic.woff2'), lat, 'cond-800i.woff2')
