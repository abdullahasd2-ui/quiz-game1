"""Letter concepts for «جاوب أو بادل»: three styles of the letter ج and three of the letter ب, each turned into a character.

Every letter is drawn from a hand-placed skeleton (points in a 100×100 box, following the proportions of
the isolated naskh letters) with a pen width at every point. A stroke is the union of the round pen at every
point, so the letter keeps the calligraphic thick-and-thin of the real letter. No font outline is copied.

Styles:
  naskh  - calligraphic contrast, the letter as written by a pen; the character lives in the letter's head.
  kufi   - the same letters built from straight thick bars with round corners; strongest at small sizes.
  bubble - the naskh skeleton inflated to one even width; soft and toy-like, with big eyes.

Each concept is written twice: the full character (for 48 px and up) and a "mini" form for buttons (16-32 px):
the letter and its dot only, thicker, with no face, so the letter stays readable when small.
Run: python3 scripts/brand/letters.py  -> docs/brand/concepts/*.svg
"""
import math, os
from shapely.geometry import Point, MultiPoint, LineString
from shapely.ops import unary_union

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'docs', 'brand', 'concepts')
INK = '#120F2B'
CREAM = '#FFF6DD'
GOLD, GOLD_D = '#F7C948', '#D99A1E'
CYAN, CYAN_D = '#38BDF8', '#1C8FD0'
PINK = '#FF8FA3'


def catmull(pts, n=14):
    """Smooth curve through (x, y, w) points."""
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(3)))
    out.append(pts[-1])
    return out


def pen(pts, smooth=True):
    """Union of the round pen along a skeleton of (x, y, width) points."""
    s = catmull(pts) if smooth else dense(pts)
    discs = [Point(x, y).buffer(w / 2, quad_segs=16) for x, y, w in s]
    return unary_union([MultiPoint([]).union(discs[i]).union(discs[i + 1]).convex_hull for i in range(len(discs) - 1)])


def dense(pts, step=1.0):
    out = []
    for a, b in zip(pts, pts[1:]):
        n = max(1, int(math.dist(a[:2], b[:2]) / step))
        out += [tuple(a[j] + (b[j] - a[j]) * k / n for j in range(3)) for k in range(n)]
    return out + [pts[-1]]


def d_of(geom):
    polys = getattr(geom, 'geoms', [geom])
    parts = []
    for p in polys:
        for ring in [p.exterior, *p.interiors]:
            c = list(ring.coords)
            parts.append('M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in c[:-1]) + 'Z')
    return ' '.join(parts)


def simplify(g):
    return g.simplify(0.12, preserve_topology=True)


# ---------- the letters (skeletons) ----------
# ج, naskh: hook into the head bar (thick at its right end), the diagonal back to the elbow, the big bowl
# down the left and round to a flick at the bottom right. The dot sits in the bowl under the head.
JIM_NASKH = [
    [(20, 30, 4), (27, 22, 5), (38, 17, 6.5), (52, 16, 8), (66, 17, 10), (78, 20, 12)],
    [(80, 22, 11), (66, 31, 12), (50, 40, 11), (34, 50, 9.5), (26, 58, 9)],
    [(26, 58, 9), (20, 70, 10.5), (24, 82, 9), (38, 89, 6.5), (58, 89, 4.5), (74, 86, 3.5), (84, 82, 3)],
]
JIM_NASKH_DOT = (55, 64)
# ب, naskh: a small tooth at the right, the long flat belly, and the left end swept up.
BA_NASKH = [[(85, 36, 3.5), (86, 44, 5), (82, 52, 8), (68, 57, 10.5), (48, 58, 11), (28, 56, 10.5), (17, 49, 9.5), (14, 40, 8), (15, 33, 6)]]
BA_NASKH_DOT = (50, 76)

# Kufi: straight bars, one width.
JIM_KUFI = [[(22, 24, 0), (76, 24, 0), (30, 52, 0), (22, 60, 0), (22, 80, 0), (30, 86, 0), (80, 86, 0)]]
BA_KUFI = [[(84, 34, 0), (84, 56, 0), (16, 56, 0), (16, 40, 0)]]

# Bubble: the naskh skeleton, one fat width.
JIM_BUBBLE = [[(x, y, 15) for x, y, _ in seg] for seg in JIM_NASKH]
BA_BUBBLE = [[(x, y, 15) for x, y, _ in BA_NASKH[0]]]


def body(segs, kind, w=14):
    if kind == 'kufi':
        return unary_union([LineString([p[:2] for p in s]).buffer(w / 2, cap_style='round', join_style='round', quad_segs=8) for s in segs])
    return unary_union([pen(s) for s in segs])


# ---------- drawing ----------
def svg(name, parts, title, vb='0 0 100 100'):
    os.makedirs(OUT, exist_ok=True)
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{title}"><title>{title}</title>{"".join(parts)}</svg>\n'
    open(os.path.join(OUT, name + '.svg'), 'w').write(s)


def shape(g, fill, ink_w=3.2, halo=3.0):
    """A filled shape with an ink keyline and a cream halo outside it, readable on dark and light grounds."""
    d = d_of(simplify(g))
    return (f'<path d="{d}" fill="none" stroke="{CREAM}" stroke-width="{ink_w + 2 * halo:.1f}" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{ink_w}" stroke-linejoin="round"/>')


def shade(g, col, dx=0, dy=3.2):
    """One flat shade on the underside of the letter (the shape minus itself moved up): the only depth cue."""
    from shapely import affinity
    s = g.difference(affinity.translate(g, dx, -dy))
    return f'<path d="{d_of(simplify(s))}" fill="{col}"/>' if not s.is_empty else ''


def eye(cx, cy, r, look=(0.0, 0.0), lid=None):
    o = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#fff" stroke="{INK}" stroke-width="2.4"/>',
         f'<circle cx="{cx + look[0] * r * 0.38:.2f}" cy="{cy + look[1] * r * 0.38:.2f}" r="{r * 0.55:.2f}" fill="{INK}"/>',
         f'<circle cx="{cx + look[0] * r * 0.38 - r * 0.2:.2f}" cy="{cy + look[1] * r * 0.38 - r * 0.22:.2f}" r="{r * 0.18:.2f}" fill="#fff"/>']
    if lid:  # a flat upper lid gives the eye an attitude
        o.append(f'<path d="M{cx - r - 1} {cy - r * lid} H{cx + r + 1}" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>')
    return o


def dot(cx, cy, r, kind='round'):
    if kind == 'diamond':  # the calligrapher's dot: a square on its corner, the mark of a qalam
        g = Point(cx, cy).buffer(r, quad_segs=1)
    elif kind == 'square':
        from shapely.geometry import box
        g = box(cx - r, cy - r, cx + r, cy + r).buffer(1.6, quad_segs=4)
    else:
        g = Point(cx, cy).buffer(r, quad_segs=24)
    return g


def letter(segs, kind, col, col_d, dot_at, dot_r, dot_kind, extra=(), mini=False):
    if mini:  # buttons: the strokes and the dot grow so they stay at least ~2 px wide at 16 px
        grow = {'naskh': lambda w: max(10, w * 1.6), 'bubble': lambda w: 19, 'kufi': lambda w: 0}[kind]
        segs = [[(x, y, grow(w)) for x, y, w in seg] for seg in segs]
        dot_r *= 1.0 if kind == 'kufi' else 1.35
    g = body(segs, kind, 17 if mini else 14)
    dg = dot(*dot_at, dot_r, kind=dot_kind)
    if mini:  # buttons: a solid letter with its rim drawn outside it (paint-order), no halo, no face
        return [f'<path d="{d_of(simplify(x))}" fill="{col}" stroke="{INK}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/>' for x in (g, dg)]
    return [shape(g, col), shade(g, col_d), *extra, shape(dg, col)]


# ---------- the six concepts ----------
CONCEPTS = {}

# A. naskh
CONCEPTS['jim-naskh'] = ('ج نسخ: «جيم» الطائر', dict(segs=JIM_NASKH, kind='naskh', col=GOLD, col_d=GOLD_D, dot_at=JIM_NASKH_DOT, dot_r=6.5, dot_kind='diamond'),
                         lambda: [*eye(62, 20, 5.2, (0.6, 0.1), lid=0.35),
                                  f'<path d="M83 18 L92 21 L83 25" fill="{GOLD}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'])
CONCEPTS['ba-naskh'] = ('ب نسخ: «بيبو» القارب', dict(segs=BA_NASKH, kind='naskh', col=CYAN, col_d=CYAN_D, dot_at=BA_NASKH_DOT, dot_r=6.5, dot_kind='diamond'),
                        lambda: [*eye(36, 52, 4.6, (-0.5, 0.1)), *eye(50, 53, 4.6, (-0.5, 0.1)),
                                 f'<path d="M50 65 V69" stroke="{INK}" stroke-width="2.2" stroke-linecap="round"/>'])

# B. kufi
CONCEPTS['jim-kufi'] = ('ج كوفي: «جيم» الآلي', dict(segs=JIM_KUFI, kind='kufi', col=GOLD, col_d=GOLD_D, dot_at=(56, 66), dot_r=5.2, dot_kind='square'),
                        lambda: [f'<rect x="34" y="19.5" width="8" height="9" rx="1.5" fill="#fff" stroke="{INK}" stroke-width="2.2"/><rect x="37.5" y="21.5" width="3.6" height="5" fill="{INK}"/>',
                                 f'<rect x="48" y="19.5" width="8" height="9" rx="1.5" fill="#fff" stroke="{INK}" stroke-width="2.2"/><rect x="51.5" y="21.5" width="3.6" height="5" fill="{INK}"/>',
                                 f'<path d="M22 17 V8" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/><circle cx="22" cy="7" r="3" fill="{CYAN}" stroke="{INK}" stroke-width="2"/>'])
CONCEPTS['ba-kufi'] = ('ب كوفي: «بيبو» العربة', dict(segs=BA_KUFI, kind='kufi', col=CYAN, col_d=CYAN_D, dot_at=(50, 76), dot_r=5.2, dot_kind='square'),
                       lambda: [f'<rect x="32" y="51.5" width="8" height="9" rx="1.5" fill="#fff" stroke="{INK}" stroke-width="2.2"/><rect x="33.5" y="53.5" width="3.6" height="5" fill="{INK}"/>',
                                f'<rect x="46" y="51.5" width="8" height="9" rx="1.5" fill="#fff" stroke="{INK}" stroke-width="2.2"/><rect x="47.5" y="53.5" width="3.6" height="5" fill="{INK}"/>'])

# C. bubble
CONCEPTS['jim-bubble'] = ('ج منفوخ: «جيم» الدبدوب', dict(segs=JIM_BUBBLE, kind='bubble', col=GOLD, col_d=GOLD_D, dot_at=(57, 64), dot_r=7.5, dot_kind='round'),
                          lambda: [*eye(46, 18, 5.5, (0.3, 0.2)), *eye(62, 19, 5.5, (0.3, 0.2)),
                                   f'<ellipse cx="72" cy="25" rx="3.4" ry="2" fill="{PINK}"/>',
                                   f'<path d="M50 27 Q55 31 60 27" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>'])
CONCEPTS['ba-bubble'] = ('ب منفوخ: «بيبو» الدبدوب', dict(segs=BA_BUBBLE, kind='bubble', col=CYAN, col_d=CYAN_D, dot_at=(50, 78), dot_r=7.5, dot_kind='round'),
                         lambda: [*eye(38, 52, 5.5, (0, 0.3)), *eye(56, 53, 5.5, (0, 0.3)),
                                  f'<ellipse cx="29" cy="57" rx="3.4" ry="2" fill="{PINK}"/>', f'<ellipse cx="66" cy="58" rx="3.4" ry="2" fill="{PINK}"/>',
                                  f'<path d="M43 60 Q47 64 51 60" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>'])

if __name__ == '__main__':
    for name, (title, kw, face) in CONCEPTS.items():
        svg(name, letter(extra=face(), **kw), title)
        svg(name + '-mini', letter(mini=True, **kw), title)
    print(len(CONCEPTS) * 2, 'concept files ->', os.path.relpath(OUT))
