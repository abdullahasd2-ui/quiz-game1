"""«ج و ب»: the game's original icon set. Every icon is built from the two letters of the game's name — «ج» (جاوب)
and «ب» (بادل) — and from their dots («نقاط», which are also the game's points). One print style for all: inked
outlines (#120F2B, round joins) over flat colour, with a colour «plate» printed slightly off-register underneath in
the opposite colour (gold under cyan, cyan under gold) — the swap, in ink.
Run: python3 scripts/brand/icons.py  → apps/web/src/brand/icons/<name>.svg"""
import os

OUT = os.path.join(os.path.dirname(__file__), '../../apps/web/src/brand/icons')
INK = '#120F2B'
C = {'gold': '#F7C948', 'cyan': '#38BDF8', 'cream': '#FFF3D1', 'green': '#2FD08F', 'red': '#F25C78', 'violet': '#A879F2', 'white': '#FFFFFF', 'ink': INK, 'night': '#231F45'}
OPP = {'gold': 'cyan', 'cyan': 'gold', 'green': 'violet', 'red': 'cyan', 'violet': 'gold', 'cream': 'cyan', 'white': 'gold'}

# Letter forms (drawn for this set, on a 96 grid).
JIM_BOWL = 'M70 30 H40 C24 30 16 44 21 58 C27 74 52 80 74 70'          # ج: top stroke then the bowl, open to the left
JIM_BODY = 'M74 30 H40 C22 30 13 46 19 61 C26 79 55 84 78 71 L71 58 C56 66 39 63 35 54 C31 45 37 42 44 42 H74 Z'
BA_BODY = 'M14 38 C14 66 82 66 82 38 L70 38 C70 52 26 52 26 38 Z'       # ب: the boat


def body(d, col, plate=True):
    """A filled shape with ink outline, and its off-register plate."""
    return ('plate', d, col) if plate else ('fill', d, col)


def svg(name, parts, title):
    """parts: list of ('shape', svg_element_with_{fill}, colour, plate?) built by the helpers below."""
    plates, main = [], []
    for kind, el, col, plate in parts:
        if plate:
            plates.append(el.replace('{F}', C[OPP.get(col, 'cyan')]).replace('{S}', 'none').replace('{W}', '0'))
        if kind == 'shape':
            main.append(el.replace('{F}', C[col]).replace('{S}', INK).replace('{W}', '3.5'))
        elif kind == 'line':
            main.append(el.replace('{F}', 'none').replace('{S}', C[col]).replace('{W}', el.split('data-w="')[1].split('"')[0] if 'data-w' in el else '6'))
    halo = []
    for kind, el, col, plate in parts:
        w = float(el.split('data-w="')[1].split('"')[0]) if 'data-w' in el else 3.5
        halo.append(el.replace('{F}', C['cream']).replace('{S}', C['cream']).replace('{W}', str(w + 5)).replace('data-w', 'data-h'))
    s = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 104 104" width="96" height="96" role="img" aria-label="{title}">'
         f'<title>{title}</title>'
         f'<g transform="translate(-3.5 3.5)" opacity="0.95">{"".join(plates)}</g>'
         f'<g stroke-linejoin="round" stroke-linecap="round" opacity="0.92">{"".join(halo)}</g>'
         f'<g stroke-linejoin="round" stroke-linecap="round">{"".join(main)}</g></svg>\n')
    open(os.path.join(OUT, f'{name}.svg'), 'w').write(s)
    return s


def path(d, col, plate=True):
    return ('shape', f'<path d="{d}" fill="{{F}}" stroke="{{S}}" stroke-width="{{W}}"/>', col, plate)


def circ(cx, cy, r, col, plate=True):
    return ('shape', f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{{F}}" stroke="{{S}}" stroke-width="{{W}}"/>', col, plate)


def ell(cx, cy, rx, ry, col, plate=False, rot=0):
    return ('shape', f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({rot} {cx} {cy})" fill="{{F}}" stroke="{{S}}" stroke-width="{{W}}"/>', col, plate)


def stroke(d, col, w=6):
    return ('line', f'<path d="{d}" fill="none" stroke="{{S}}" stroke-width="{w}" data-w="{w}"/>', col, False)


def ink(d, w=4):
    return ('line', f'<path d="{d}" fill="none" stroke="{{S}}" stroke-width="{w}" data-w="{w}"/>', 'ink', False)


def eye(cx, cy, r=7, look=(1.5, 1.5)):
    return [circ(cx, cy, r, 'white', False), ('shape', f'<circle cx="{cx + look[0]}" cy="{cy + look[1]}" r="{r * 0.48}" fill="{INK}"/>', 'ink', False)]


ICONS = {}

# 1 «جيم»: the ج creature, the «جاوب» character. Its dot is its one big eye.
ICONS['jim'] = ('جيم: شخصية «جاوب»', [path(JIM_BODY, 'gold'), *eye(52, 52, 9), ink('M60 24 L66 14', 4), circ(67, 12, 3.5, 'cyan', False)])

# 2 «بيبو»: the ب creature, the «بادل» character, balancing its dot under it.
ICONS['bibo'] = ('بيبو: شخصية «بادل»', [path(BA_BODY, 'cyan'), *eye(38, 44, 5.5, (1, 1.5)), *eye(58, 44, 5.5, (1, 1.5)), ink('M42 55 Q48 59 54 55', 3.5), circ(48, 78, 8, 'gold'), ink('M34 72 Q48 64 62 72', 3)])

# 3 جاوب (answer): the dot dropped into ج's bowl — you commit to your own answer.
ICONS['answer'] = ('جاوب', [path(JIM_BODY, 'gold'), circ(52, 52, 9, 'night', False), ink('M52 20 V34', 4), ('shape', '<path d="M46 30 L52 38 L58 30" fill="none" stroke="{S}" stroke-width="4"/>', 'ink', False)])

# 4 بادل (swap): the ب boat and the ج hook trading dots along two curved paths.
ICONS['swap'] = ('بادل', [path('M10 56 C10 76 50 76 50 56 L42 56 C42 66 18 66 18 56 Z', 'cyan'), path('M86 24 H66 C56 24 50 32 54 42 C57 50 70 52 84 46 L80 38 C72 41 63 40 62 35 C61 31 64 31 68 31 H86 Z', 'gold'),
                          circ(30, 84, 5.5, 'gold', False), circ(68, 36, 5.5, 'cyan', False), stroke('M34 46 C40 22 56 16 64 20', 'night', 4), stroke('M70 50 C66 72 48 82 38 80', 'night', 4),
                          ('shape', '<path d="M58 14 L66 20 L57 24" fill="none" stroke="{S}" stroke-width="4"/>', 'ink', False), ('shape', '<path d="M45 76 L37 80 L44 86" fill="none" stroke="{S}" stroke-width="4"/>', 'ink', False)])

# 5 صح (correct): the dot settled snug in the bowl, the bowl glows green, a small «تم» spark.
ICONS['correct'] = ('صح', [path(JIM_BODY, 'green'), circ(52, 52, 9, 'gold'), stroke('M20 20 L26 26 M14 34 H22 M30 12 V20', 'gold', 4)])

# 6 غلط (wrong): the bowl cracked, the dot rolled out and lies below it.
ICONS['wrong'] = ('غلط', [path(JIM_BODY, 'red'), ink('M30 64 L38 58 L34 52 L42 46', 3.5), circ(80, 84, 7, 'night', False), stroke('M58 76 C64 82 70 84 74 84', 'night', 3)])

# 7 الفوز (win): the three letter-dots stacked into a crown (like ث), raised over ج's bowl.
ICONS['win'] = ('الفوز', [path('M16 50 C16 78 80 78 80 50 L68 50 C68 64 28 64 28 50 Z', 'gold'), circ(48, 22, 8, 'cyan'), circ(34, 38, 8, 'cyan'), circ(62, 38, 8, 'cyan'),
                          stroke('M14 16 L20 22 M82 16 L76 22 M48 4 V8', 'gold', 4)])

# 8 الخسارة (loss): the bowl tipped on its side, empty, its dot gone dim.
ICONS['loss'] = ('الخسارة', [('shape', f'<g transform="rotate(90 48 48)"><path d="{JIM_BODY}" fill="{{F}}" stroke="{{S}}" stroke-width="{{W}}"/></g>', 'violet', True),
                             ink('M42 50 Q48 46 54 50', 4), ink('M44 64 Q48 60 52 64', 3.5), circ(84, 86, 6, 'cream', False), ink('M62 86 H72 M66 80 H74', 3)])

# 9 التحدي (challenge): ج and ب face to face, a spark between their dots.
JIM_S = 'M44 30 H24 C12 30 6 42 10 54 C14 68 32 72 46 64 L41 55 C32 60 22 57 20 51 C18 45 22 41 28 41 H44 Z'
ICONS['challenge'] = ('التحدي', [path(JIM_S, 'gold'), *eye(30, 50, 6, (2, 0)), path('M52 46 C52 70 92 70 92 46 L82 46 C82 60 62 60 62 46 Z', 'cyan'), *eye(66, 52, 4.5, (-1.5, 0)), *eye(78, 52, 4.5, (-1.5, 0)),
                                 circ(72, 82, 5.5, 'gold'), path('M50 10 L56 24 L48 26 L54 40 L42 24 L50 22 Z', 'gold', False)])

# 10 الوقت (time): two ب bowls, one upside-down on the other — an hourglass — with a dot falling through.
ICONS['time'] = ('الوقت', [path('M22 12 H74 C74 36 56 40 50 48 C44 40 22 36 22 12 Z', 'cyan'), path('M22 84 H74 C74 60 56 56 50 48 C44 56 22 60 22 84 Z', 'gold'),
                           circ(48, 74, 6, 'night', False), circ(50, 56, 3, 'night', False)])

# 11 النقاط (points): letter dots — diamond-cut like a calligrapher's pen nib — stacked like coins.
nib = lambda cx, cy, col: path(f'M{cx} {cy - 11} L{cx + 11} {cy} L{cx} {cy + 11} L{cx - 11} {cy} Z', col)
ICONS['points'] = ('النقاط', [nib(30, 66, 'gold'), nib(54, 66, 'cyan'), nib(42, 44, 'gold'), nib(66, 44, 'gold'), nib(54, 22, 'cyan')])

# 12 انزرف (got swapped): ج whose eye-dot was swapped away — a dizzy spiral where the dot was, the dot flying off.
ICONS['swapped'] = ('انزرف', [path(JIM_BODY, 'gold'), stroke('M52 52 m-7 0 a7 7 0 1 1 7 7 a4 4 0 1 1 -4 -4', 'night', 3.5), circ(84, 14, 6, 'night', False),
                              stroke('M66 30 Q74 18 78 18', 'night', 3)])

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, (title, parts) in ICONS.items():
        svg(name, parts, title)
    print(len(ICONS), 'icons ->', os.path.relpath(OUT))
