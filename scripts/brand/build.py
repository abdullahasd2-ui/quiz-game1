"""Builds «حروف بادل»: an original colour font (COLR v0 + CPAL) from glyphs_def.py, one SVG per glyph for review,
and the glyph list for the docs. Run: python3 scripts/brand/build.py  (needs fonttools, brotli, skia-pathops)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.colorLib.builder import buildCOLR, buildCPAL
from geometry import SPLIT, I, U, move, rrect, poly
import glyphs_def as D

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
OUT_FONT = os.path.join(ROOT, 'apps/web/src/brand/badel-glyphs.woff2')
OUT_SVG = os.path.join(ROOT, 'apps/web/src/brand/glyphs')
OUT_JSON = os.path.join(ROOT, 'apps/web/src/brand/glyphs.json')

# Private-use glyphs of the brand itself.
D.G['E000'] = lambda: D.mascot('happy')          # «بدّول»
D.G['E001'] = lambda: [D.P(rrect(8, 8, 84, 84, 26), 'gold'), D.P(I(rrect(8, 8, 84, 84, 26), move(poly([(100, 0), (100, 100), (0, 100)]), 6, 6)), 'cyan', False), D.P(D.swap_arrows(52, 52, 20, 8), 'white', False)]  # the split tile

def hexrgba(c):
    if isinstance(c, tuple):
        return c
    c = c.lstrip('#')
    return (int(c[0:2], 16) / 255, int(c[2:4], 16) / 255, int(c[4:6], 16) / 255, 1.0)

def lighter(rgba, k=0.38):
    r, g, b, a = rgba
    return (r + (1 - r) * k, g + (1 - g) * k, b + (1 - b) * k, a)

palette, pidx = [], {}
def colour(rgba):
    key = tuple(round(x, 4) for x in rgba)
    if key not in pidx:
        pidx[key] = len(palette)
        palette.append(key)
    return pidx[key]

SC = 10.6
def to_font(pen):
    return TransformPen(pen, (SC, 0, 0, -SC, -30, 925))

glyph_order, cmap, glyphs, colr, svgs, metrics = ['.notdef', 'space'], {}, {}, {}, {}, {}
def tt(path):
    pen = TTGlyphPen(None)
    path.draw(to_font(Cu2QuPen(pen, 1.0, reverse_direction=True)))
    return pen.glyph()

empty = TTGlyphPen(None).glyph()
glyphs['.notdef'] = empty
glyphs['space'] = empty
metrics['.notdef'] = (1000, 0)
metrics['space'] = (300, 0)
cmap[0x20] = 'space'
for zw in (0xFE0F, 0x200D):
    n = f'uni{zw:04X}'
    glyph_order.append(n); glyphs[n] = empty; metrics[n] = (0, 0); cmap[zw] = n

listing = []
for key, fn in D.G.items():
    cp = int(key, 16)
    name = f'u{key}'
    parts = fn()
    layers = []
    shadow = move(U(*[p[0] for p in parts]), 2.6, 3.2)
    stack = [(shadow, hexrgba(D.PALETTE['ink']))]
    for path, col, hl in parts:
        rgba = hexrgba(D.PALETTE[col])
        stack.append((path, rgba))
        if hl:
            stack.append((I(path, SPLIT), lighter(rgba)))
    svg = []
    for i, (path, rgba) in enumerate(stack):
        ln = f'{name}.l{i}'
        glyph_order.append(ln); glyphs[ln] = tt(path); metrics[ln] = (1000, 0)
        layers.append((ln, colour(rgba)))
        sp = SVGPathPen(None)
        path.draw(sp)
        r, g, b, a = rgba
        svg.append(f'<path d="{sp.getCommands()}" fill="rgb({round(r*255)},{round(g*255)},{round(b*255)})" fill-opacity="{a}"/>')
    base = U(*[p for p, _ in stack])
    glyph_order.append(name); glyphs[name] = tt(base); metrics[name] = (1000, 0)
    cmap[cp] = name
    colr[name] = layers
    with open(os.path.join(OUT_SVG, f'{key}.svg'), 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 108" width="216" height="216">{"".join(svg)}</svg>\n')
    listing.append({'codepoint': key, 'char': chr(cp), 'svg': f'apps/web/src/brand/glyphs/{key}.svg', 'layers': len(stack)})

fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(glyph_order)
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({g: metrics[g] for g in glyph_order})
fb.setupHorizontalHeader(ascent=900, descent=-220)
fb.setupNameTable({'familyName': 'Badel Glyphs', 'styleName': 'Regular', 'psName': 'BadelGlyphs-Regular', 'version': 'Version 1.0', 'copyright': 'Jawab Badel. Original glyphs drawn for the game.'})
fb.setupOS2(sTypoAscender=900, sTypoDescender=-220, usWinAscent=900, usWinDescent=220)
fb.setupPost()
fb.font['COLR'] = buildCOLR(colr, version=0)
fb.font['CPAL'] = buildCPAL([palette])
fb.font.flavor = 'woff2'
fb.save(OUT_FONT)
json.dump(listing, open(OUT_JSON, 'w'), ensure_ascii=False, indent=1)
# unicode-range for the CSS
ranges = ','.join(f'U+{int(x["codepoint"],16):04X}' for x in listing) + ',U+FE0F,U+200D'
print('glyphs', len(listing), 'palette', len(palette), 'bytes', os.path.getsize(OUT_FONT))
print(ranges)
