"""«جاوب أو بادل» icons in the Kufi letter style (the style chosen from docs/brand/concepts).

Every icon is built from the two letters of the game, drawn as square-Kufi bars:
  ج «جيم»  - the gold jeem: head bar, diagonal back to the elbow, open bowl; its square dot sits in the bowl.
  ب «بيبو» - the cyan baa: a tray with both ends raised; its square dot sits under it.
The letters' square dots are the game's points, so the dots carry the story of each icon (kept, swapped, lost, won).

Each icon is written twice into apps/web/src/brand/icons/:
  <name>.svg       - the full drawing (ink keyline, cream halo, one flat shade, the face): 40 px and up.
  <name>-mini.svg  - for buttons and chips (16-32 px): thicker bars, a rim drawn outside the fill, no face.
Run: python3 scripts/brand/kufi_icons.py   (needs shapely)
"""
import os, sys
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely import affinity

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from letters import d_of, simplify, INK, CREAM  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'apps', 'web', 'src', 'brand', 'icons')
COL = {'gold': ('#F7C948', '#D99A1E'), 'cyan': ('#38BDF8', '#1C8FD0'), 'green': ('#2FD08F', '#1E9E6B'),
       'red': ('#F25C78', '#C23A57'), 'violet': ('#A879F2', '#7B4FCB'), 'pink': ('#F472B6', '#C94690'), 'cream': (CREAM, '#E9D9AE'),
       'orange': ('#FF8A3D', '#D9621A'), 'blue': ('#4AA3E8', '#2B78B8'), 'silver': ('#D5DCE8', '#A6B0C2'),
       'bronze': ('#E0965A', '#B26A33'), 'night': ('#3B356E', '#262150')}

# The letters as bar skeletons (100 x 100 box).
JIM = [(22, 35), (22, 24), (76, 24), (30, 52), (22, 60), (22, 80), (30, 86), (80, 86)]
JIM_DOT = (56, 66)
BA = [(84, 34), (84, 56), (16, 56), (16, 40)]
BA_DOT = (50, 76)


def bars(pts, w):
    return LineString(pts).buffer(w / 2, cap_style='round', join_style='round', quad_segs=8)


def sq(cx, cy, r=5.2):
    return box(cx - r, cy - r, cx + r, cy + r).buffer(1.6, quad_segs=4)


def poly(pts):
    return Polygon(pts).buffer(1.4, join_style='round', quad_segs=4)


def move(g, dx=0, dy=0, s=1.0, rot=0.0, origin=(50, 50)):
    if s != 1.0:
        g = affinity.scale(g, s, s, origin=origin)
    if rot:
        g = affinity.rotate(g, rot, origin=origin)
    return affinity.translate(g, dx, dy)


# ---------- faces (full size only) ----------
def eye(x, y, look=(1, 0), w=8, h=9):
    """A square eye: white box, ink pupil pushed toward where it looks."""
    px = x + w / 2 - 1.8 + look[0] * 1.6
    py = y + h / 2 - 2.5 + look[1] * 1.4
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="1.5" fill="#fff" stroke="{INK}" stroke-width="2.2"/>'
            f'<rect x="{px:.1f}" y="{py:.1f}" width="3.6" height="5" fill="{INK}"/>')


def happy(x, y, w=8):
    return f'<path d="M{x} {y + 4} L{x + w / 2} {y} L{x + w} {y + 4}" fill="none" stroke="{INK}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'


def shut(x, y, w=8):
    return f'<path d="M{x} {y} H{x + w}" stroke="{INK}" stroke-width="2.8" stroke-linecap="round"/>'


def xeye(x, y, s=7):
    return f'<path d="M{x} {y} L{x + s} {y + s} M{x + s} {y} L{x} {y + s}" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>'


def spiral(x, y):
    """A square spiral eye: dizzy."""
    return (f'<rect x="{x}" y="{y}" width="9" height="9" rx="1.5" fill="#fff" stroke="{INK}" stroke-width="2.2"/>'
            f'<path d="M{x + 4.5} {y + 4.5} h2 v-2.2 h-4.2 v4.4 h5.6" fill="none" stroke="{INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>')


def mouth(d, w=2.4):
    return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'


# ---------- one icon ----------
class Icon:
    def __init__(self, title):
        self.title, self.solids, self.faces, self.marks = title, [], [], []

    def add(self, full, mini, col, shade=True):
        """A solid part: its full-size and button-size geometry (mini may be None to drop it from the button form)."""
        self.solids.append((full, mini, col, shade))
        return self

    def face(self, *s):
        self.faces += s
        return self

    def write(self, name):
        os.makedirs(OUT, exist_ok=True)
        head = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 112 112" role="img" aria-label="{self.title}"><title>{self.title}</title>'
        full = [f'<path d="{d_of(simplify(g))}" fill="none" stroke="{CREAM}" stroke-width="9.2" stroke-linejoin="round"/>' for g, _, _, _ in self.solids]
        for g, _, col, sh in self.solids:
            fill, dark = COL[col]
            full.append(f'<path d="{d_of(simplify(g))}" fill="{fill}" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>')
            if sh:
                s = g.difference(affinity.translate(g, 0, -3.2))
                if not s.is_empty:
                    full.append(f'<path d="{d_of(simplify(s))}" fill="{dark}"/>')
        full += self.faces
        open(os.path.join(OUT, name + '.svg'), 'w').write(head + ''.join(full) + '</svg>\n')
        mini = [f'<path d="{d_of(simplify(m))}" fill="{COL[col][0]}" stroke="{INK}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/>'
                for _, m, col, _ in self.solids if m is not None]
        open(os.path.join(OUT, name + '-mini.svg'), 'w').write(head.replace('-6 -6 112 112', '-4 -4 108 108') + ''.join(mini) + '</svg>\n')


def jim(**t):
    return move(bars(JIM, 14), **t), move(bars(JIM, 17), **t)


def ba(**t):
    return move(bars(BA, 14), **t), move(bars(BA, 17), **t)


def dot(x, y, r=5.2, **t):
    return move(sq(x, y, r), **t), move(sq(x, y, r), **t)


def same(g):
    return g, g


ICONS = {}

# 1 جيم: the jeem character. Square eyes on its head bar, an antenna with a cyan tip.
ICONS['jim'] = (Icon('جيم').add(*jim(), 'gold').add(*dot(*JIM_DOT), 'gold')
                .add(bars([(66, 17), (70, 6)], 3.6), None, 'cream', False).add(sq(71, 4, 3.4), None, 'cyan', False)
                .face(eye(34, 19.5), eye(48, 19.5)))

# 2 بيبو: the baa character. A tray with eyes; its dot is the one wheel it rolls on.
ICONS['bibo'] = (Icon('بيبو').add(*ba(), 'cyan').add(*dot(*BA_DOT), 'cyan')
                 .face(eye(32, 51.5, (0, 0)), eye(46, 51.5, (0, 0))))

# 3 جاوب: the dot is pushed home into the jeem's bowl; the jeem looks down at it.
arrow = unary_union([bars([(94, 66), (74, 66)], 7), bars([(81, 58), (73, 66), (81, 74)], 7)])
ICONS['answer'] = (Icon('جاوب').add(*jim(), 'gold').add(*dot(*JIM_DOT, 6.4), 'gold').add(*same(arrow), 'cream', False)
                   .face(eye(34, 19.5, (0.4, 1)), eye(48, 19.5, (0.4, 1))))

# 4 بادل: the two letters' dots trade places, each riding its own square arrow.
a1 = unary_union([bars([(32, 26), (74, 26), (74, 44)], 7), bars([(66, 38), (74, 47), (82, 38)], 7)])
a2 = unary_union([bars([(68, 74), (26, 74), (26, 56)], 7), bars([(18, 62), (26, 53), (34, 62)], 7)])
ICONS['swap'] = (Icon('بادل').add(*same(a1), 'gold').add(*same(a2), 'cyan')
                 .add(*dot(22, 26, 9), 'gold').add(*dot(78, 74, 9), 'cyan'))

# 5 صح: a green jeem with its dot home, happy eyes, and a square-cut tick in the bowl's mouth.
tick = bars([(66, 64), (74, 72), (90, 52)], 8)
tick_mini = bars([(64, 62), (73, 72), (92, 50)], 12)  # the tick is the meaning: bigger in buttons
ICONS['correct'] = (Icon('جواب صح').add(*jim(), 'green').add(*dot(48, 66), 'green').add(tick, tick_mini, 'cream', False)
                    .face(happy(34, 22), happy(48, 22)))

# 6 غلط: a red jeem, crossed eyes, its dot fallen out of the bowl onto the floor.
ICONS['wrong'] = (Icon('جواب غلط').add(*jim(), 'red').add(*dot(90, 92, 5.2, rot=25, origin=(90, 92)), 'red')
                  .add(*same(bars([(62, 92), (72, 92)], 3.6)), 'cream', False)
                  .face(xeye(35, 20.5), xeye(49, 20.5)))

# 7 الفوز: the baa tray lifts a stack of three points like a cup; rays above.
rays = unary_union([bars([(50, 6), (50, 1)], 3.6), bars([(30, 12), (27, 8)], 3.6), bars([(70, 12), (73, 8)], 3.6)])
ICONS['win'] = (Icon('الفوز').add(*ba(), 'cyan').add(*dot(*BA_DOT), 'cyan')
                .add(*dot(40, 40, 7.5), 'gold').add(*dot(60, 40, 7.5), 'gold').add(*dot(50, 22, 7.5), 'gold')
                .add(*same(rays), 'gold', False).face(happy(32, 55), happy(46, 55)))

# 8 الخسارة: the mirror of the win: the baa tray tips over, eyes shut, and its stack of points slides off the low end.
ICONS['loss'] = (Icon('الخسارة').add(*ba(rot=14, dy=6), 'violet').add(*dot(*BA_DOT, rot=14, dy=6), 'violet')
                 .add(*dot(58, 30, 7, rot=14, origin=(58, 30)), 'gold').add(*dot(88, 74, 7, rot=40, origin=(88, 74)), 'gold')
                 .add(*same(unary_union([bars([(40, 24), (46, 22)], 3.6), bars([(80, 58), (84, 54)], 3.6)])), 'cream', False)
                 .face(f'<g transform="translate(0 6) rotate(14 50 50)">{shut(32, 57)}{shut(46, 57)}{mouth("M40 66 L44 63.5 L48 66")}</g>'))

# 9 التحدي: a small jeem and a small baa face each other, a square-cut spark between them.
bolt = poly([(56, 4), (40, 30), (50, 30), (42, 50), (62, 22), (52, 22), (60, 4)])
ICONS['challenge'] = (Icon('التحدي').add(*jim(s=0.5, dx=-24, dy=20), 'gold').add(*dot(56, 66, 5, s=0.5, dx=-24, dy=20), 'gold')
                      .add(*ba(s=0.5, dx=24, dy=18), 'cyan').add(*dot(50, 76, 5, s=0.5, dx=24, dy=18), 'cyan')
                      .add(*same(bolt), 'gold')
                      .face(f'<g transform="translate(-24 20) translate(50 50) scale(0.5) translate(-50 -50)">{eye(34, 19.5)}{eye(48, 19.5)}</g>',
                            f'<g transform="translate(24 18) translate(50 50) scale(0.5) translate(-50 -50)">{eye(32, 51.5, (-1, 0))}{eye(46, 51.5, (-1, 0))}</g>'))

# 10 الوقت: an hourglass of Kufi bars; cyan points wait above, gold points piled below.
frame = unary_union([bars([(22, 12), (78, 12)], 8), bars([(22, 88), (78, 88)], 8),
                     bars([(30, 12), (50, 48), (30, 88)], 6.5), bars([(70, 12), (50, 48), (70, 88)], 6.5)])
ICONS['time'] = (Icon('الوقت').add(*same(frame), 'violet').add(*dot(50, 26, 5.5), 'cyan')
                 .add(*dot(50, 58, 3.4), 'gold').add(*dot(42, 76, 5.5), 'gold').add(*dot(58, 76, 5.5), 'gold'))

# 11 النقاط: the letters' square dots stacked into a pyramid of points.
pts = Icon('النقاط')
for (x, y), c in zip([(26, 76), (50, 76), (74, 76), (38, 52), (62, 52), (50, 28)], ['gold', 'cyan', 'gold', 'cyan', 'cyan', 'gold']):
    pts.add(*dot(x, y, 9), c)
ICONS['points'] = pts

# 12 انزرف: the jeem is dizzy - someone swapped its answer away: its dot leaves, now cyan, and the bowl is empty.
ICONS['swapped'] = (Icon('انزرف').add(*jim(), 'gold').add(*dot(88, 40, 6, rot=20, origin=(88, 40)), 'cyan')
                    .add(*same(unary_union([bars([(62, 52), (72, 46)], 3.6), bars([(64, 64), (76, 58)], 3.6)])), 'cream', False)
                    .face(spiral(34, 19.5), spiral(48, 19.5),
                          f'<rect x="49" y="59" width="14" height="14" rx="2" fill="none" stroke="{CREAM}" stroke-width="5"/>',
                          f'<rect x="49" y="59" width="14" height="14" rx="2" fill="none" stroke="{INK}" stroke-width="2.4" stroke-dasharray="3.2 2.6"/>'))

def mirror(g, sx=-1, sy=1):
    return affinity.scale(g, sx, sy, origin=(50, 50))


# 13 اعكس: the jeem written backwards - the letter itself reversed, in the reverse colour.
ICONS['reverse'] = (Icon('اعكس').add(*(mirror(x) for x in jim()), 'violet').add(*(mirror(x) for x in dot(*JIM_DOT)), 'violet')
                    .face(eye(58, 19.5, (-1, 0)), eye(44, 19.5, (-1, 0))))

# 14 اقلب: the baa turned upside down - its dot now on top, in the flip colour.
ICONS['flip'] = (Icon('اقلب').add(*(mirror(x, 1, -1) for x in ba()), 'pink').add(*(mirror(x, 1, -1) for x in dot(*BA_DOT)), 'pink')
                 .face(eye(32, 39.5, (0, 1)), eye(46, 39.5, (0, 1))))

# 15 تعادل: a small jeem and a small baa side by side, an equals sign between them.
eq = unary_union([bars([(44, 44), (54, 44)], 5), bars([(44, 56), (54, 56)], 5)])
ICONS['draw'] = (Icon('تعادل').add(*jim(s=0.5, dx=-26), 'gold').add(*dot(*JIM_DOT, s=0.5, dx=-26), 'gold')
                 .add(*ba(s=0.5, dx=26, dy=-6), 'cyan').add(*dot(*BA_DOT, s=0.5, dx=26, dy=-6), 'cyan').add(*same(eq), 'cream', False)
                 .face(f'<g transform="translate(-26 0) translate(50 50) scale(0.5) translate(-50 -50)">{happy(34, 22)}{happy(48, 22)}</g>',
                       f'<g transform="translate(26 -6) translate(50 50) scale(0.5) translate(-50 -50)">{happy(32, 55)}{happy(46, 55)}</g>'))

# 16 خبّي: a box with its lid lifted; a point peeks out from inside.
ICONS['hide'] = (Icon('خبّي').add(*dot(50, 38, 8), 'cyan').add(*same(box(18, 50, 82, 90).buffer(2, quad_segs=4)), 'gold')
                 .add(*same(move(box(12, 30, 88, 40).buffer(2, quad_segs=4), rot=-12, origin=(18, 40))), 'gold')
                 .face(eye(38, 62, (0, -1)), eye(54, 62, (0, -1))))


# 17 صندوق: a closed box of «خبّي أو اكشف» (what's inside is still hidden).
ICONS['box'] = (Icon('صندوق').add(*same(box(18, 40, 82, 88).buffer(2, quad_segs=4)), 'gold')
                .add(*same(box(12, 28, 88, 40).buffer(2, quad_segs=4)), 'gold')
                .add(*same(box(44, 26, 56, 52).buffer(1.5, quad_segs=4)), 'cream', False))

# 18 صندوق فاضي: an opened box with nothing inside.
ICONS['box-open'] = (Icon('صندوق فاضي').add(*same(box(18, 50, 82, 90).buffer(2, quad_segs=4)), 'violet')
                     .add(*same(move(box(12, 30, 88, 40).buffer(2, quad_segs=4), rot=-12, origin=(18, 40))), 'violet')
                     .add(*same(box(30, 50, 70, 58)), 'cream', False))


# ---------- the interface set: every other symbol the game shows, in the same Kufi language ----------
def rbox(x0, y0, x1, y1, r=3):
    return box(x0 + r, y0 + r, x1 - r, y1 - r).buffer(r, quad_segs=4)


def ring(x0, y0, x1, y1, w):
    return rbox(x0, y0, x1, y1).difference(rbox(x0 + w, y0 + w, x1 - w, y1 - w, 1.5))


def simple(title, *parts, face=()):
    """An icon from (geometry, colour[, shade]) parts; the same geometry serves the button form."""
    ic = Icon(title)
    for part in parts:
        g, col, *sh = part
        ic.add(g, g, col, sh[0] if sh else True)
    return ic.face(*face)


# 🔥 دبل: a flame cut from Kufi steps, a gold point burning at its heart.
flame = poly([(50, 4), (66, 26), (60, 30), (78, 44), (80, 70), (68, 90), (32, 90), (20, 70), (22, 46), (34, 56), (38, 30)])
ICONS['streak'] = simple('دبل', (flame, 'orange'), (sq(50, 70, 9), 'gold'))
# ⚡ أسرع: the spark of the challenge, alone.
ICONS['bolt'] = simple('سرعة', (poly([(60, 4), (30, 52), (48, 52), (38, 96), (72, 40), (54, 40), (66, 4)]), 'gold'))
# 👥 اللاعبون: two square-headed players, gold and cyan.
def person(cx, top, col, s=1.0):
    head = sq(cx, top + 10 * s, 9 * s)
    body = rbox(cx - 15 * s, top + 24 * s, cx + 15 * s, top + 50 * s, 6 * s)
    return (head, col), (body, col)
ICONS['players'] = simple('اللاعبون', *person(34, 22, 'cyan', 0.95), *person(66, 16, 'gold'))
# 🙋 فردي: one player, arm raised.
ICONS['solo'] = simple('فردي', *person(46, 26, 'gold'), (bars([(66, 56), (78, 34), (80, 14)], 9), 'gold'))
# 🎙️ الستريمر: a microphone of square bars.
ICONS['mic'] = simple('الستريمر', (rbox(36, 6, 64, 58, 12), 'violet'), (bars([(26, 46), (26, 60), (50, 74), (74, 60), (74, 46)], 6), 'cream', False),
                      (bars([(50, 74), (50, 90)], 7), 'cream', False), (bars([(34, 92), (66, 92)], 7), 'cream', False))
# ✍️ اكتب: a reed pen over a line of writing.
ICONS['write'] = simple('اكتب', (poly([(70, 8), (88, 26), (40, 74), (20, 80), (26, 60)]), 'cyan'), (bars([(14, 92), (86, 92)], 6), 'gold', False))
# 📖 طريقة اللعب: an open book, ج on one page and ب on the other.
ICONS['guide'] = simple('طريقة اللعب', (poly([(50, 24), (50, 88), (8, 80), (8, 16)]), 'gold'), (poly([(50, 24), (50, 88), (92, 80), (92, 16)]), 'cyan'),
                        (move(bars([(22, 24), (76, 24), (30, 52), (22, 60), (22, 80), (30, 86), (80, 86)], 16), s=0.32, dx=-21, dy=2), 'cream', False),
                        (move(bars([(84, 34), (84, 56), (16, 56), (16, 40)], 16), s=0.34, dx=21, dy=2), 'cream', False))
# 🎯 الهدف: a square target, a gold point in the middle.
ICONS['target'] = simple('الهدف', (ring(8, 8, 92, 92, 12), 'red'), (ring(28, 28, 72, 72, 10), 'cream', False), (sq(50, 50, 9), 'gold'))
# 🔒 / 🔓 القرار: a padlock.
ICONS['lock'] = simple('مقفل', (bars([(32, 46), (32, 22), (68, 22), (68, 46)], 9), 'cream', False), (rbox(18, 44, 82, 92, 6), 'gold'), (sq(50, 66, 6), 'night', False))
ICONS['unlock'] = simple('مفتوح', (bars([(32, 46), (32, 22), (68, 22), (68, 30)], 9), 'cream', False), (rbox(18, 44, 82, 92, 6), 'green'), (sq(50, 66, 6), 'night', False))
# 👑 الرئيس: a crown whose points end in square dots.
ICONS['crown'] = simple('الرئيس', (poly([(10, 34), (30, 56), (50, 26), (70, 56), (90, 34), (84, 84), (16, 84)]), 'gold'),
                        (sq(10, 28, 6), 'cyan'), (sq(50, 18, 6), 'cyan'), (sq(90, 28, 6), 'cyan'))
# 🎮 اللعبة: a controller; its buttons are the two letters' dots.
ICONS['game'] = simple('اللعبة', (rbox(6, 28, 94, 80, 18), 'violet'), (bars([(24, 54), (40, 54)], 7), 'cream', False), (bars([(32, 46), (32, 62)], 7), 'cream', False),
                       (sq(64, 48, 5.5), 'gold'), (sq(76, 60, 5.5), 'cyan'))
# 🔗 الرابط: two square links.
ICONS['link'] = simple('الرابط', (move(ring(4, 30, 60, 70, 10), rot=-30), 'cyan'), (move(ring(40, 30, 96, 70, 10), rot=-30), 'gold'))
# ⛓️ السلسلة: three links in a row.
ICONS['chain'] = simple('السلسلة', (ring(2, 34, 40, 66, 9), 'orange'), (ring(31, 34, 69, 66, 9), 'gold'), (ring(60, 34, 98, 66, 9), 'orange'))
# 📺 / 🖥️ الشاشة: a screen with a gold point on it.
ICONS['tv'] = simple('الشاشة', (ring(6, 12, 94, 74, 9), 'cyan'), (rbox(15, 21, 85, 65, 2), 'night', False), (sq(50, 43, 7), 'gold'),
                     (bars([(36, 90), (64, 90)], 7), 'cyan'), (bars([(50, 74), (50, 88)], 7), 'cyan'))
# 📱 الجوال
ICONS['phone'] = simple('الجوال', (rbox(26, 4, 74, 96, 10), 'cyan'), (rbox(33, 14, 67, 80, 2), 'night', False), (sq(50, 88, 3.6), 'night', False), (sq(50, 46, 7), 'gold'))
# 🗂️ الفئات: three cards fanned out.
ICONS['cats'] = simple('الفئات', (move(rbox(16, 18, 70, 86, 6), rot=14), 'violet'), (move(rbox(22, 14, 76, 82, 6), rot=4), 'cyan'), (rbox(30, 12, 84, 80, 6), 'gold'),
                       (bars([(42, 30), (72, 30)], 6), 'cream', False), (bars([(42, 44), (64, 44)], 6), 'cream', False))
# 💡 تلميح: a square bulb.
ICONS['hint'] = simple('تلميح', (rbox(22, 4, 78, 64, 20), 'gold'), (bars([(36, 74), (64, 74)], 8), 'cream', False), (bars([(40, 88), (60, 88)], 8), 'cream', False),
                       (bars([(42, 30), (50, 40), (58, 30)], 5), 'orange', False))
# 🗳️ التصويت: a ballot going into a box.
ICONS['vote'] = simple('التصويت', (rbox(30, 6, 70, 50, 4), 'cream', False), (bars([(40, 28), (48, 36), (60, 20)], 5), 'green', False), (rbox(10, 46, 90, 94, 6), 'violet'),
                       (bars([(26, 56), (74, 56)], 5), 'night', False))
# 🎬 الفيديو: a clapperboard.
clap = unary_union([rbox(8, 40, 92, 92, 6)])
ICONS['video'] = simple('الفيديو', (clap, 'violet'), (move(rbox(8, 18, 92, 36, 3), rot=-10, origin=(8, 36)), 'cream'),
                        (move(unary_union([bars([(28, 20), (22, 34)], 5), bars([(48, 20), (42, 34)], 5), bars([(68, 20), (62, 34)], 5)]), rot=-10, origin=(8, 36)), 'night', False),
                        (poly([(42, 56), (62, 66), (42, 76)]), 'gold'))
# 🔁 مرة ثانية / العدد: the swap arrows closing a loop.
ICONS['again'] = simple('مرة ثانية', (unary_union([bars([(20, 60), (20, 26), (76, 26)], 9), bars([(66, 14), (78, 26), (66, 38)], 9)]), 'gold'),
                        (unary_union([bars([(80, 40), (80, 74), (24, 74)], 9), bars([(34, 62), (22, 74), (34, 86)], 9)]), 'cyan'))
# ⭐ ★ مميز: a star.
def star(cx, cy, r1, r2, n=5, rot=-90):
    import math
    return poly([(cx + (r1 if i % 2 == 0 else r2) * math.cos(math.radians(rot + i * 180 / n)), cy + (r1 if i % 2 == 0 else r2) * math.sin(math.radians(rot + i * 180 / n))) for i in range(2 * n)])
ICONS['star'] = simple('مميز', (star(50, 54, 46, 20), 'gold'))
# ✨ لمعة
ICONS['sparkle'] = simple('لمعة', (star(40, 56, 36, 10, 4), 'gold'), (star(78, 22, 16, 5, 4), 'cyan'))
# 🚀 ابدأ: a play triangle in a square.
ICONS['start'] = simple('ابدأ', (rbox(6, 6, 94, 94, 16), 'green'), (poly([(38, 26), (74, 50), (38, 74)]), 'cream', False))
# 🏁 النهاية: a chequered flag of square dots.
fl = [rbox(30, 10, 90, 58, 2)]
ICONS['finish'] = simple('النهاية', (bars([(20, 8), (20, 94)], 8), 'cream'), (fl[0], 'cream'),
                         *[(box(30 + 15 * i, 10 + 16 * j, 45 + 15 * i, 26 + 16 * j), 'night', False) for i in range(4) for j in range(3) if (i + j) % 2 == 0])
# 📊 📈 الإحصائيات: three bars rising.
ICONS['stats'] = simple('الإحصائيات', (rbox(8, 56, 32, 92, 3), 'violet'), (rbox(38, 34, 62, 92, 3), 'cyan'), (rbox(68, 10, 92, 92, 3), 'gold'))
# 🥇 🥈 🥉 🏅 المراكز: a square medal on a ribbon, one, two or three bars on it.
def medal(title, col, n):
    rib = unary_union([poly([(26, 4), (46, 4), (56, 34), (44, 40)]), poly([(74, 4), (54, 4), (44, 34), (56, 40)])])
    marks = [(bars([(50 + (k - (n - 1) / 2) * 12, 56), (50 + (k - (n - 1) / 2) * 12, 76)], 6), 'night', False) for k in range(n)]
    return simple(title, (rib, 'red'), (rbox(22, 38, 78, 94, 10), col), *marks)
ICONS['first'] = medal('الأول', 'gold', 1)
ICONS['second'] = medal('الثاني', 'silver', 2)
ICONS['third'] = medal('الثالث', 'bronze', 3)
# 📡 🔴 مباشر: a point sending square waves.
ICONS['live'] = simple('مباشر', (sq(50, 60, 9), 'red'), (bars([(30, 44), (30, 36), (70, 36), (70, 44)], 7), 'red', False), (bars([(14, 40), (14, 20), (86, 20), (86, 40)], 7), 'red', False),
                       (bars([(50, 70), (50, 94)], 7), 'cream', False))
# 🚫 📵 ممنوع: a square with a bar through it.
ICONS['none'] = simple('ممنوع', (ring(8, 8, 92, 92, 11), 'red'), (bars([(22, 78), (78, 22)], 11), 'red'))
# 💥 💣 الضربة: a burst.
ICONS['hit'] = simple('الضربة', (star(50, 50, 48, 26, 8, -90), 'orange'), (star(50, 50, 26, 12, 8, -68), 'gold'))
# ❤️ الحياة: a heart from two squares turned on a corner.
heart = unary_union([move(rbox(14, 22, 54, 62, 8), rot=45, origin=(34, 42)), move(rbox(46, 22, 86, 62, 8), rot=-45, origin=(66, 42)), poly([(16, 52), (84, 52), (50, 88)])])
ICONS['heart'] = simple('الحياة', (heart, 'red'))
# 🏰 القلعة: battlements.
ICONS['castle'] = simple('القلعة', (unary_union([rbox(12, 36, 88, 94, 3), *[box(12 + 18 * i, 20, 24 + 18 * i, 40) for i in range(5)]]), 'violet'),
                         (rbox(40, 62, 60, 94, 3), 'night', False), (sq(50, 50, 5), 'gold'))
# 🔎 🔍 👀 بحث: a square lens.
ICONS['search'] = simple('بحث', (bars([(60, 60), (90, 90)], 12), 'violet'), (ring(6, 6, 70, 70, 11), 'cyan'))
# 🧪 تجربة: a flask.
ICONS['test'] = simple('تجربة', (poly([(38, 6), (62, 6), (62, 36), (88, 86), (82, 94), (18, 94), (12, 86), (38, 36)]), 'cream'), (poly([(26, 64), (74, 64), (86, 86), (80, 92), (20, 92), (14, 86)]), 'green'))
# 🚪 خروج: a door and an arrow going out of it.
ICONS['exit'] = simple('خروج', (rbox(40, 6, 92, 94, 4), 'violet'), (sq(52, 52, 4), 'gold'), (unary_union([bars([(36, 50), (8, 50)], 8), bars([(20, 38), (8, 50), (20, 62)], 8)]), 'cream', False))
# 🔊 🔇 الصوت
spk = poly([(8, 36), (28, 36), (52, 14), (52, 86), (28, 64), (8, 64)])
ICONS['sound'] = simple('الصوت', (spk, 'cyan'), (bars([(66, 36), (66, 64)], 7), 'cream', False), (bars([(82, 24), (82, 76)], 7), 'cream', False))
ICONS['mute'] = simple('بدون صوت', (spk, 'cyan'), (bars([(64, 34), (92, 66)], 8), 'red', False), (bars([(92, 34), (64, 66)], 8), 'red', False))
# 🏠 الرئيسية
ICONS['home'] = simple('الرئيسية', (poly([(50, 6), (94, 46), (82, 46), (82, 92), (18, 92), (18, 46), (6, 46)]), 'gold'), (rbox(40, 60, 60, 92, 3), 'night', False))
# ⬇️ حفظ
ICONS['download'] = simple('حفظ', (unary_union([bars([(50, 8), (50, 62)], 10), bars([(28, 42), (50, 64), (72, 42)], 10)]), 'cyan'), (bars([(12, 70), (12, 88), (88, 88), (88, 70)], 9), 'gold'))
# 💬 📨 رسالة
ICONS['chat'] = simple('رسالة', (unary_union([rbox(6, 10, 94, 72, 12), poly([(22, 66), (40, 66), (20, 92)])]), 'cyan'), (sq(30, 41, 5), 'night', False), (sq(50, 41, 5), 'night', False), (sq(70, 41, 5), 'night', False))
# 📷 كاميرا
ICONS['camera'] = simple('كاميرا', (rbox(6, 26, 94, 88, 10), 'violet'), (rbox(30, 14, 60, 30, 3), 'violet'), (ring(32, 40, 68, 76, 8), 'cream', False), (sq(50, 58, 6), 'cyan'))
# 🏷️ اسم
ICONS['tag'] = simple('اسم', (poly([(8, 30), (60, 8), (94, 42), (52, 92), (8, 70)]), 'gold'), (sq(30, 50, 7), 'night', False))
# ⛶ 🗗 ملء الشاشة: four corners.
ICONS['fullscreen'] = simple('ملء الشاشة', *[(bars(p, 10), 'cream') for p in ([(8, 34), (8, 8), (34, 8)], [(66, 8), (92, 8), (92, 34)], [(92, 66), (92, 92), (66, 92)], [(34, 92), (8, 92), (8, 66)])])
# ❓ 🤔 سؤال: the Arabic question mark ؟ in Kufi bars, with its square dot.
ICONS['question'] = simple('سؤال', (bars([(30, 22), (40, 10), (66, 10), (74, 22), (74, 34), (66, 44), (50, 50), (50, 66)], 11), 'gold'), (sq(50, 86, 7), 'gold'))  # ؟ opens to the left
# ⚠️ تنبيه
ICONS['warning'] = simple('تنبيه', (poly([(50, 4), (96, 90), (4, 90)]), 'orange'), (bars([(50, 34), (50, 58)], 9), 'night', False), (sq(50, 74, 5), 'night', False))
# 🛠️ 🧰 ⚙️ الإعدادات: a square cog.
cog = unary_union([rbox(20, 20, 80, 80, 8), *[move(rbox(42, 4, 58, 96, 3), rot=a) for a in (0, 45, 90, 135)]])
ICONS['settings'] = simple('الإعدادات', (cog.difference(sq(50, 50, 12)), 'violet'))
# 🎁 أكثر: a gift box.
ICONS['gift'] = simple('أطوار إضافية', (rbox(10, 40, 90, 92, 4), 'pink'), (rbox(4, 26, 96, 44, 4), 'pink'), (rbox(44, 26, 56, 92, 1), 'gold', False),
                       (bars([(50, 26), (34, 10), (26, 20), (50, 26), (66, 10), (74, 20), (50, 26)], 6), 'gold', False))
# 🎉 احتفال
ICONS['party'] = simple('احتفال', (poly([(8, 94), (34, 30), (72, 68)]), 'violet'), (sq(64, 16, 5), 'gold'), (sq(86, 40, 5), 'cyan'), (sq(80, 12, 4), 'pink'), (bars([(48, 30), (60, 8)], 5), 'gold', False))
# 💸 سرقة النقاط: a point flying away with wings.
ICONS['steal'] = simple('سرقة النقاط', (sq(50, 56, 16), 'gold'), (poly([(34, 50), (6, 30), (14, 56), (34, 64)]), 'cream'), (poly([(66, 50), (94, 30), (86, 56), (66, 64)]), 'cream'))
# 🎭 مين فينا: two faces (square masks).
ICONS['faces'] = simple('مين فينا', (rbox(6, 14, 56, 72, 12), 'gold'), (rbox(44, 30, 94, 88, 12), 'cyan'),
                        face=(eye(16, 32), eye(34, 32), eye(54, 48, (-1, 0)), eye(72, 48, (-1, 0))))
# 🦁 / 🐯 الفريقين: جيم in blue for the first team, بيبو in red for the second.
ICONS['team-blue'] = (Icon('الفريق الأول').add(*jim(), 'blue').add(*dot(*JIM_DOT), 'blue').face(eye(34, 19.5), eye(48, 19.5)))
ICONS['team-red'] = (Icon('الفريق الثاني').add(*ba(), 'red').add(*dot(*BA_DOT), 'red').face(eye(32, 51.5, (0, 0)), eye(46, 51.5, (0, 0))))
# ✓ ✕ marks used inside small chips and close buttons.
ICONS['check'] = simple('تم', (bars([(14, 52), (38, 76), (86, 24)], 16), 'green'))
ICONS['close'] = simple('إغلاق', (bars([(20, 20), (80, 80)], 15), 'cream'), (bars([(80, 20), (20, 80)], 15), 'cream'))
# 🕘 الساعة
ICONS['clock'] = simple('الساعة', (rbox(8, 8, 92, 92, 18), 'cyan'), (bars([(50, 24), (50, 52), (68, 52)], 8), 'night', False))
# 🤫 سري / 😅 / 👋 / 🙌 faces of جيم
ICONS['secret'] = (Icon('سري').add(*jim(), 'gold').add(*dot(*JIM_DOT), 'gold').add(*same(bars([(60, 4), (60, 30)], 7)), 'cream', False).face(shut(35, 24), shut(49, 24)))


# ---------- category icons: what a category is about, in the same Kufi language ----------
import math
def circle(cx, cy, r):
    return Point(cx, cy).buffer(r, quad_segs=24)


# ⚽ كورة: a ball of square patches.
ICONS['cat-football'] = simple('كورة', (circle(50, 50, 44), 'cream'), (move(rbox(38, 38, 62, 62, 3), rot=45), 'night', False),
                               *[(move(rbox(44, 2, 56, 14, 2), rot=a), 'night', False) for a in (0, 72, 144, 216, 288)])
# 🌍 🗺️ جغرافيا: a globe with Kufi meridians.
ICONS['cat-globe'] = simple('جغرافيا', (circle(50, 50, 44), 'cyan'), (poly([(28, 22), (52, 18), (58, 36), (40, 48), (30, 40)]), 'green', False),
                            (poly([(56, 56), (78, 52), (80, 70), (62, 84), (54, 72)]), 'green', False), (bars([(8, 50), (92, 50)], 3), 'night', False))
# 🏺 تاريخ: an amphora.
ICONS['cat-history'] = simple('تاريخ', (poly([(38, 6), (62, 6), (60, 18), (78, 34), (74, 70), (60, 90), (40, 90), (26, 70), (22, 34), (40, 18)]), 'bronze'),
                              (bars([(30, 38), (18, 30), (18, 50), (26, 56)], 6), 'bronze'), (bars([(70, 38), (82, 30), (82, 50), (74, 56)], 6), 'bronze'),
                              (bars([(30, 54), (70, 54)], 5), 'night', False))
# 🚗 سيارات
ICONS['cat-car'] = simple('سيارات', (poly([(6, 60), (14, 40), (30, 38), (42, 22), (70, 22), (82, 38), (94, 44), (94, 70), (6, 70)]), 'red'),
                          (rbox(46, 28, 66, 40, 2), 'cyan', False), (sq(28, 72, 10), 'night'), (sq(74, 72, 10), 'night'))
# 🚩 أعلام دول: a flag on a pole.
ICONS['cat-flag'] = simple('أعلام', (bars([(18, 6), (18, 94)], 8), 'cream'), (poly([(22, 10), (90, 10), (74, 30), (90, 50), (22, 50)]), 'green'), (sq(46, 30, 6), 'cream', False))
# 🖼️ 🔍 اكتشف الصورة: a picture frame with hills and a sun dot.
ICONS['cat-picture'] = simple('اكتشف الصورة', (ring(6, 12, 94, 88, 9), 'gold'), (rbox(15, 21, 85, 79, 2), 'cyan', False),
                              (poly([(15, 79), (40, 46), (58, 66), (70, 54), (85, 70), (85, 79)]), 'green', False), (sq(66, 36, 6), 'gold', False))
# 🔎 اكتشف الزوم: a lens with a plus.
ICONS['cat-zoom'] = simple('اكتشف الزوم', (bars([(60, 60), (90, 90)], 12), 'violet'), (ring(6, 6, 70, 70, 11), 'cyan'),
                           (bars([(26, 38), (50, 38)], 7), 'cream', False), (bars([(38, 26), (38, 50)], 7), 'cream', False))
# 👜 براندات: a shopping bag.
ICONS['cat-brand'] = simple('براندات', (rbox(14, 34, 86, 94, 6), 'pink'), (bars([(34, 40), (34, 22), (66, 22), (66, 40)], 7), 'cream', False), (sq(50, 64, 7), 'gold'))
# 🧩 مسيرة لاعب: a football shirt with a square number patch.
ICONS['cat-career'] = simple('مسيرة لاعب', (poly([(32, 8), (44, 14), (56, 14), (68, 8), (94, 26), (84, 44), (74, 38), (74, 92), (26, 92), (26, 38), (16, 44), (6, 26)]), 'blue'),
                             (sq(50, 62, 9), 'cream', False))
# 🕌 إسلاميات: a mosque: dome, door, minaret.
ICONS['cat-mosque'] = simple('إسلاميات', (unary_union([poly([(26, 52), (34, 30), (50, 20), (66, 30), (74, 52)]), rbox(20, 50, 80, 92, 2)]), 'green'),
                             (rbox(84, 24, 94, 92, 2), 'green'), (rbox(42, 66, 58, 92, 6), 'night', False), (sq(50, 12, 4), 'gold'), (sq(89, 16, 3.4), 'gold'))
# 📜 أمثال: a scroll.
ICONS['cat-scroll'] = simple('أمثال', (rbox(16, 18, 84, 82, 3), 'cream'), (rbox(8, 10, 92, 24, 7), 'bronze'), (rbox(8, 76, 92, 90, 7), 'bronze'),
                             *[(bars([(28, y), (72, y)], 4), 'bronze', False) for y in (38, 50, 62)])
# 🔤 حروف: the letters ا ب in Kufi bars.
ICONS['cat-letters'] = simple('حروف', (bars([(76, 14), (76, 80)], 12), 'gold'), (bars([(58, 52), (58, 80), (12, 80), (12, 60)], 12), 'cyan'), (sq(36, 94, 5), 'cyan'))
# 🔬 علوم: an atom of square orbits.
ICONS['cat-science'] = simple('علوم', (move(ring(4, 30, 96, 70, 7), rot=30), 'cyan'), (move(ring(4, 30, 96, 70, 7), rot=-30), 'violet'), (sq(50, 50, 9), 'gold'))
# 🪐 فضاء: a planet with a ring.
ICONS['cat-space'] = simple('فضاء', (circle(50, 50, 30), 'violet'), (move(ring(0, 40, 100, 60, 6), rot=-18), 'gold'), (sq(84, 12, 4), 'cream'), (sq(14, 86, 3), 'cream'))
# 🍔 أكل: a burger in square layers.
ICONS['cat-food'] = simple('أكل', (rbox(10, 14, 90, 40, 14), 'bronze'), (rbox(6, 42, 94, 52, 4), 'green'), (rbox(10, 54, 90, 66, 4), 'red'), (rbox(10, 68, 90, 86, 8), 'bronze'))
# 🐪 حيوانات: a camel.
ICONS['cat-camel'] = simple('حيوانات', (poly([(8, 30), (20, 24), (28, 36), (36, 40), (44, 22), (56, 22), (62, 38), (70, 26), (82, 30), (88, 54), (80, 60), (80, 90), (72, 90), (70, 64),
                                                (40, 64), (38, 90), (30, 90), (28, 56), (18, 46), (14, 36)]), 'bronze'), (sq(14, 28, 2.6), 'night', False))
# 🎵 أغاني: a note.
ICONS['cat-music'] = simple('أغاني', (bars([(36, 74), (36, 16), (82, 8), (82, 64)], 8), 'violet'), (rbox(14, 62, 40, 88, 8), 'violet'), (rbox(60, 52, 86, 78, 8), 'violet'))
# 📚 كتب
ICONS['cat-books'] = simple('كتب', (rbox(8, 20, 30, 92, 3), 'red'), (rbox(32, 10, 54, 92, 3), 'gold'), (move(rbox(58, 18, 80, 94, 3), rot=-12, origin=(80, 94)), 'cyan'))
# 🌴 السعودية والخليج: a palm tree.
ICONS['cat-palm'] = simple('نخلة', (bars([(54, 40), (50, 92)], 9), 'bronze'), (poly([(52, 38), (10, 30), (30, 16)]), 'green'), (poly([(52, 38), (90, 30), (70, 14)]), 'green'),
                           (poly([(52, 38), (30, 62), (22, 44)]), 'green'), (poly([(52, 38), (76, 62), (82, 44)]), 'green'), (sq(46, 44, 4), 'gold'), (sq(58, 46, 4), 'gold'))
# 🔢 رياضيات: plus, minus, times, equals in squares.
ICONS['cat-math'] = simple('رياضيات', (rbox(4, 4, 96, 96, 14), 'cyan'), (bars([(18, 30), (40, 30)], 6), 'night', False), (bars([(29, 19), (29, 41)], 6), 'night', False),
                           (bars([(60, 30), (82, 30)], 6), 'night', False), (bars([(20, 62), (38, 80)], 6), 'night', False), (bars([(38, 62), (20, 80)], 6), 'night', False),
                           (bars([(60, 64), (82, 64)], 6), 'night', False), (bars([(60, 78), (82, 78)], 6), 'night', False))
# 🎨 فن: a palette with paint squares.
ICONS['cat-art'] = simple('فن', (poly([(50, 6), (86, 18), (96, 52), (78, 86), (44, 94), (14, 78), (6, 44), (24, 14)]).difference(sq(66, 70, 8)), 'cream'),
                          (sq(30, 36, 7), 'red'), (sq(52, 24, 7), 'gold'), (sq(74, 40, 7), 'cyan'), (sq(30, 64, 7), 'green'))
# 💻 تقنية: a laptop.
ICONS['cat-tech'] = simple('تقنية', (ring(14, 14, 86, 66, 7), 'violet'), (rbox(21, 21, 79, 59, 2), 'night', False), (rbox(4, 70, 96, 84, 5), 'violet'), (sq(50, 40, 6), 'cyan'))
# ⚕️ صحة: a square cross.
ICONS['cat-health'] = simple('صحة', (unary_union([rbox(34, 6, 66, 94, 6), rbox(6, 34, 94, 66, 6)]), 'red'), (sq(50, 50, 6), 'cream', False))
# 🐾 / 🦅 طيور وحيوانات: a falcon head (the Gulf's bird).
ICONS['cat-falcon'] = simple('صقر', (poly([(10, 60), (30, 24), (60, 12), (86, 22), (94, 40), (74, 44), (80, 56), (60, 60), (52, 90), (30, 90)]), 'bronze'),
                             (poly([(86, 22), (94, 40), (82, 40)]), 'gold'), (sq(64, 30, 4), 'night', False))
# ⭐ مشاهير: a figure under a star.
ICONS['cat-people'] = simple('مشاهير', *person(50, 34, 'gold'), (star(50, 18, 16, 7), 'cyan'))
# 🏀 رياضة: a basketball of square seams.
ICONS['cat-sport'] = simple('رياضة', (circle(50, 50, 44), 'orange'), (bars([(6, 50), (94, 50)], 5), 'night', False), (bars([(50, 6), (50, 94)], 5), 'night', False),
                            (bars([(22, 16), (32, 50), (22, 84)], 5), 'night', False), (bars([(78, 16), (68, 50), (78, 84)], 5), 'night', False))
# 🎬 أفلام ومسلسلات is the existing «video»; 🎮 ألعاب فيديو is «game»; 💡 عامة is «hint».

if __name__ == '__main__':
    for f in os.listdir(OUT) if os.path.isdir(OUT) else []:
        if f.endswith('.svg'):
            os.remove(os.path.join(OUT, f))
    for name, icon in ICONS.items():
        icon.write(name)
    names = os.path.join(OUT, '..', 'names.ts')
    rows = ''.join(f"  '{n}': '{i.title}',\n" for n, i in ICONS.items())
    open(names, 'w').write('// Generated by scripts/brand/kufi_icons.py: every icon in ./icons and its Arabic name.\n'
                           f'export const ICON_TITLES = {{\n{rows}}} as const;\n\nexport type BrandIconName = keyof typeof ICON_TITLES;\n')
    print(len(ICONS), 'icons (+ button forms) ->', os.path.relpath(OUT))
