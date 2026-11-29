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
       'red': ('#F25C78', '#C23A57'), 'violet': ('#A879F2', '#7B4FCB'), 'pink': ('#F472B6', '#C94690'), 'cream': (CREAM, '#E9D9AE')}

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

if __name__ == '__main__':
    for f in os.listdir(OUT) if os.path.isdir(OUT) else []:
        if f.endswith('.svg'):
            os.remove(os.path.join(OUT, f))
    for name, icon in ICONS.items():
        icon.write(name)
    print(len(ICONS), 'icons (+ button forms) ->', os.path.relpath(OUT))
