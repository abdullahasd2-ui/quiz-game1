"""Shape toolkit for «حروف بادل» (the game's glyph font): geometric primitives on a 100×100 grid (y down),
boolean operations (skia-pathops), and the house style: every part gets the diagonal «split cut» highlight
(the lighter top-left half, from the game's split tile) and the whole glyph an ink drop-shadow, like a sticker."""
import math
import pathops

OP = pathops.PathOp


def _path(draw):
    p = pathops.Path()
    pen = p.getPen()
    draw(pen)
    return p


def poly(pts):
    def d(pen):
        pen.moveTo(pts[0])
        for q in pts[1:]:
            pen.lineTo(q)
        pen.closePath()
    p = _path(d)
    return simplify(p)


def ellipse(cx, cy, rx, ry=None):
    ry = rx if ry is None else ry
    k = 0.5522847498

    def d(pen):
        pen.moveTo((cx + rx, cy))
        pen.curveTo((cx + rx, cy + ry * k), (cx + rx * k, cy + ry), (cx, cy + ry))
        pen.curveTo((cx - rx * k, cy + ry), (cx - rx, cy + ry * k), (cx - rx, cy))
        pen.curveTo((cx - rx, cy - ry * k), (cx - rx * k, cy - ry), (cx, cy - ry))
        pen.curveTo((cx + rx * k, cy - ry), (cx + rx, cy - ry * k), (cx + rx, cy))
        pen.closePath()
    return simplify(_path(d))


def circle(cx, cy, r):
    return ellipse(cx, cy, r, r)


def rrect(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    k = 0.5522847498 * r

    def d(pen):
        pen.moveTo((x + r, y))
        pen.lineTo((x + w - r, y))
        pen.curveTo((x + w - r + k, y), (x + w, y + r - k), (x + w, y + r))
        pen.lineTo((x + w, y + h - r))
        pen.curveTo((x + w, y + h - r + k), (x + w - r + k, y + h), (x + w - r, y + h))
        pen.lineTo((x + r, y + h))
        pen.curveTo((x + r - k, y + h), (x, y + h - r + k), (x, y + h - r))
        pen.lineTo((x, y + r))
        pen.curveTo((x, y + r - k), (x + r - k, y), (x + r, y))
        pen.closePath()
    return simplify(_path(d))


def line(x1, y1, x2, y2, w, cap=True):
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L * w / 2, dx / L * w / 2
    p = poly([(x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x1 - nx, y1 - ny)])
    if cap:
        p = U(p, circle(x1, y1, w / 2), circle(x2, y2, w / 2))
    return p


def polyline(pts, w):
    return U(*[line(*a, *b, w) for a, b in zip(pts, pts[1:])])


def arc(cx, cy, r, a0, a1, w, cap=True, n=48):
    """A stroked arc; angles in degrees, 0 = right, clockwise on screen (y down)."""
    ang = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    outer = [(cx + math.cos(a) * (r + w / 2), cy + math.sin(a) * (r + w / 2)) for a in ang]
    inner = [(cx + math.cos(a) * (r - w / 2), cy + math.sin(a) * (r - w / 2)) for a in reversed(ang)]
    p = poly(outer + inner)
    if cap:
        for a in (ang[0], ang[-1]):
            p = U(p, circle(cx + math.cos(a) * r, cy + math.sin(a) * r, w / 2))
    return p


def ring(cx, cy, r, w):
    return D(circle(cx, cy, r + w / 2), circle(cx, cy, r - w / 2))


def arrowhead(x, y, ang, size):
    """A filled triangle pointing along `ang` (degrees, y down) with its tip at (x, y)."""
    a = math.radians(ang)
    bx, by = x - math.cos(a) * size, y - math.sin(a) * size
    px, py = -math.sin(a) * size * 0.62, math.cos(a) * size * 0.62
    return poly([(x, y), (bx + px, by + py), (bx - px, by - py)])


def star(cx, cy, ro, ri, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        r = ro if i % 2 == 0 else ri
        a = math.radians(rot + i * 180 / n)
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return poly(pts)


def regular(cx, cy, r, n, rot=-90):
    return poly([(cx + math.cos(math.radians(rot + i * 360 / n)) * r, cy + math.sin(math.radians(rot + i * 360 / n)) * r) for i in range(n)])


def simplify(p):
    out = pathops.Path()
    pathops.op(p, pathops.Path(), OP.UNION, fix_winding=True, keep_starting_points=False, clockwise=False).draw(out.getPen())
    return out


def U(*ps):
    acc = pathops.Path()
    for p in ps:
        acc = pathops.op(acc, p, OP.UNION)
    return acc


def D(a, *bs):
    for b in bs:
        a = pathops.op(a, b, OP.DIFFERENCE)
    return a


def I(a, b):
    return pathops.op(a, b, OP.INTERSECTION)


def move(p, dx, dy):
    from fontTools.pens.transformPen import TransformPen
    out = pathops.Path()
    p.draw(TransformPen(out.getPen(), (1, 0, 0, 1, dx, dy)))
    return out


def rotate(p, deg, cx=50, cy=50):
    from fontTools.pens.transformPen import TransformPen
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    out = pathops.Path()
    p.draw(TransformPen(out.getPen(), (c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy)))
    return out


def scale(p, sx, sy=None, cx=50, cy=50):
    from fontTools.pens.transformPen import TransformPen
    sy = sx if sy is None else sy
    out = pathops.Path()
    p.draw(TransformPen(out.getPen(), (sx, 0, 0, sy, cx - sx * cx, cy - sy * cy)))
    return out


def mirror(p, cx=50):
    from fontTools.pens.transformPen import TransformPen
    out = pathops.Path()
    p.draw(TransformPen(out.getPen(), (-1, 0, 0, 1, 2 * cx, 0)))
    return simplify(out)


# The «split cut»: the half of the grid above this diagonal is drawn a shade lighter.
SPLIT = poly([(-20, -20), (112, -20), (-20, 112)])
