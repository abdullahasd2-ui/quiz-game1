"""Every glyph of «حروف بادل», drawn from scratch on a 100×100 grid. Each returns parts: (path, colour[, highlight]).
The four action glyphs sit on their own coloured tile (answer green, swap cyan, flip pink, reverse violet); faces are
«بدّول», the game's character: the split tile (gold «جاوب» half, cyan «بادل» half) with eyes."""
from geometry import *

PALETTE = {
    'ink': (0.04, 0.035, 0.12, 0.55),
    'gold': '#F7C948', 'goldD': '#D9962B', 'cyan': '#38BDF8', 'cyanD': '#0E86C7', 'violet': '#A855F7', 'violetD': '#6D28D9',
    'green': '#22C98A', 'greenD': '#0E9F6E', 'red': '#F43F5E', 'redD': '#B91C3F', 'orange': '#FF7A1A', 'pink': '#F472B6',
    'white': '#FFFFFF', 'cream': '#FFF3D1', 'gray': '#A3ABC2', 'grayD': '#6B7390', 'dark': '#231F45', 'night': '#120F2B',
    'blue': '#3498DB', 'brown': '#B9773A', 'teal': '#14B8A6', 'skin': '#FFC98A',
}

TILE = lambda: rrect(8, 8, 84, 84, 24)


def P(path, color, hl=True):
    return (path, color, hl)


def swap_arrows(cx=50, cy=50, r=22, w=9):
    return U(arc(cx, cy, r, 200, 330, w), arrowhead(cx + r * 0.88 + 6, cy - r * 0.3, 70, 13),
             arc(cx, cy, r, 20, 150, w), arrowhead(cx - r * 0.88 - 6, cy + r * 0.3, 250, 13))


def check(cx=50, cy=52, s=1.0, w=11):
    return polyline([(cx - 20 * s, cy), (cx - 6 * s, cy + 14 * s), (cx + 21 * s, cy - 15 * s)], w)


def cross(cx=50, cy=50, s=17, w=11):
    return U(line(cx - s, cy - s, cx + s, cy + s, w), line(cx + s, cy - s, cx - s, cy + s, w))


def mascot(expr='happy', tone=('gold', 'cyan')):
    body = rrect(12, 14, 76, 74, 28)
    half = poly([(100, 20), (100, 100), (20, 100)])
    parts = [P(body, tone[0]), P(I(body, move(half, 4, 4)), tone[1], False)]
    eye = lambda x, y: [P(ellipse(x, y, 8.5, 10), 'white', False), P(circle(x + 1.5, y + 2, 4.5), 'night', False)]
    if expr == 'dizzy':
        parts += [P(cross(36, 44, 6, 4.5), 'night', False), P(cross(64, 44, 6, 4.5), 'night', False), P(ellipse(50, 70, 8, 6), 'night', False)]
    elif expr == 'sweat':
        parts += eye(37, 46) + eye(63, 46) + [P(arc(50, 62, 12, 20, 160, 5), 'night', False), P(ellipse(80, 30, 5, 8), 'cyan', False)]
    elif expr == 'think':
        parts += eye(37, 44) + eye(63, 40) + [P(line(42, 70, 60, 66, 5), 'night', False), P(circle(80, 74, 9), 'skin')]
    elif expr == 'shush':
        parts += eye(37, 44) + eye(63, 44) + [P(rrect(46, 58, 8, 26, 4), 'skin'), P(circle(50, 66, 4), 'night', False)]
    else:
        parts += eye(37, 44) + eye(63, 44) + [P(arc(50, 60, 13, 25, 155, 5.5), 'night', False)]
    return parts


def coin(color, inner, mark=None):
    out = [P(circle(50, 50, 40), color), P(ring(50, 50, 31, 3), inner, False)]
    if mark is not None:
        out.append(P(mark, 'white', False))
    return out


def medal(color, pips):
    rib = U(poly([(30, 6), (44, 6), (54, 40), (40, 40)]), poly([(70, 6), (56, 6), (46, 40), (60, 40)]))
    out = [P(rib, 'red'), P(circle(50, 62, 27), color), P(ring(50, 62, 20, 2.5), 'white', False)]
    xs = {1: [50], 2: [43, 57], 3: [40, 50, 60]}[pips]
    out += [P(circle(x, 62, 4.2), 'white', False) for x in xs]
    return out


def flame():
    outer = U(ellipse(50, 66, 28, 26), poly([(24, 60), (36, 24), (44, 40), (52, 6), (66, 34), (74, 26), (77, 62)]))
    mid = U(ellipse(50, 70, 17, 17), poly([(34, 68), (44, 42), (52, 54), (60, 36), (67, 70)]))
    core = ellipse(50, 76, 8, 10)
    return [P(outer, 'red'), P(mid, 'orange'), P(core, 'gold', False)]


def face_tile(c):
    return [P(TILE(), c)]


G = {}

# ── The four choices ─────────────────────────────────────────────────────
G['1F504'] = lambda: face_tile('cyan') + [P(swap_arrows(), 'white', False)]                      # بادل
G['2705'] = lambda: face_tile('green') + [P(check(), 'white', False)]                             # جاوب / صح
G['21A9'] = lambda: face_tile('violet') + [P(U(arc(52, 50, 17, -90, 90, 10), line(52, 67, 32, 67, 10), line(52, 33, 62, 33, 10), arrowhead(24, 67, 180, 16)), 'white', False)]  # اعكس
G['1F500'] = lambda: face_tile('pink') + [P(U(polyline([(22, 34), (40, 34), (58, 66), (70, 66)], 9), polyline([(22, 66), (40, 66), (58, 34), (70, 34)], 9), arrowhead(82, 34, 0, 14), arrowhead(82, 66, 0, 14)), 'white', False)]  # اقلب
G['1F501'] = lambda: face_tile('gold') + [P(U(arc(50, 50, 21, 200, 340, 9), arrowhead(73, 44, 80, 13), arc(50, 50, 21, 20, 160, 9), arrowhead(27, 56, 260, 13)), 'night', False)]
G['274C'] = lambda: face_tile('red') + [P(cross(), 'white', False)]
G['1F6AB'] = lambda: [P(circle(50, 50, 40), 'red'), P(U(ring(50, 50, 30, 9), rotate(rrect(18, 45, 64, 10, 5), -45)), 'white', False)]

# ── Time, fire, energy ───────────────────────────────────────────────────
G['1F525'] = flame
G['23F1'] = lambda: [P(rrect(43, 6, 14, 10, 4), 'goldD'), P(circle(50, 56, 37), 'gold'), P(circle(50, 56, 28), 'night', False),
                     P(U(line(50, 56, 50, 36, 6), line(50, 56, 64, 64, 6)), 'cyan', False), P(circle(50, 56, 5), 'white', False)]
G['23F3'] = lambda: [P(U(rrect(22, 6, 56, 10, 4), rrect(22, 84, 56, 10, 4)), 'goldD'), P(poly([(28, 16), (72, 16), (54, 50), (72, 84), (28, 84), (46, 50)]), 'cyan'),
                     P(U(poly([(36, 24), (64, 24), (50, 44)]), poly([(50, 62), (66, 80), (34, 80)])), 'gold', False)]
G['23F0'] = lambda: [P(U(circle(26, 22, 11), circle(74, 22, 11)), 'red'), P(circle(50, 55, 36), 'gold'), P(circle(50, 55, 27), 'cream', False),
                     P(U(line(50, 55, 50, 38, 5), line(50, 55, 62, 60, 5)), 'night', False)]
G['1F558'] = lambda: [P(circle(50, 50, 40), 'cyan'), P(circle(50, 50, 31), 'cream', False), P(U(line(50, 50, 50, 28, 6), line(50, 50, 30, 50, 6)), 'night', False)]
G['23F9'] = lambda: [P(rrect(18, 18, 64, 64, 14), 'red')]
G['26A1'] = lambda: [P(poly([(58, 4), (22, 56), (46, 56), (38, 96), (78, 40), (54, 40), (64, 4)]), 'gold')]
G['2604'] = lambda: [P(U(poly([(30, 70), (88, 10), (40, 78)]), poly([(24, 62), (70, 20), (36, 70)])), 'orange'), P(circle(30, 70, 17), 'gold')]
G['1F4A5'] = lambda: [P(star(50, 50, 46, 22, 9), 'orange'), P(star(50, 50, 28, 13, 9, -70), 'gold', False)]
G['2728'] = lambda: [P(star(42, 54, 34, 9, 4), 'gold'), P(star(76, 22, 16, 5, 4), 'cyan'), P(star(80, 76, 11, 4, 4), 'pink')]
G['2B50'] = lambda: [P(star(50, 52, 44, 19), 'gold')]

# ── Honours ──────────────────────────────────────────────────────────────
G['1F3C6'] = lambda: [P(U(arc(26, 34, 13, 90, 270, 6), arc(74, 34, 13, -90, 90, 6)), 'goldD'), P(U(poly([(26, 14), (74, 14), (70, 44), (56, 58), (44, 58), (30, 44)]), rrect(44, 56, 12, 18, 3)), 'gold'),
                      P(rrect(28, 74, 44, 14, 5), 'dark'), P(star(50, 33, 11, 5), 'white', False)]
G['1F451'] = lambda: [P(poly([(10, 28), (32, 52), (50, 18), (68, 52), (90, 28), (82, 80), (18, 80)]), 'gold'), P(U(circle(10, 26, 6), circle(50, 15, 6), circle(90, 26, 6)), 'goldD'),
                      P(circle(50, 62, 7), 'cyan', False), P(U(circle(30, 66, 5), circle(70, 66, 5)), 'pink', False)]
G['1F947'] = lambda: medal('gold', 1)
G['1F948'] = lambda: medal('gray', 2)
G['1F949'] = lambda: medal('brown', 3)
G['1F3C5'] = lambda: medal('gold', 1)
G['1F3AF'] = lambda: [P(circle(46, 54, 38), 'red'), P(circle(46, 54, 27), 'white', False), P(circle(46, 54, 16), 'red', False), P(circle(46, 54, 6), 'white', False),
                      P(U(line(46, 54, 84, 16, 6), poly([(78, 8), (92, 8), (92, 22)])), 'gold', False)]
G['1F3C1'] = lambda: [P(line(20, 10, 20, 94, 6), 'grayD'), P(poly([(22, 12), (86, 12), (86, 56), (22, 56)]), 'white'),
                      P(U(*[rrect(22 + c * 16, 12 + r * 11, 16, 11, 0) for r in range(4) for c in range(4) if (r + c) % 2 == 0]), 'night', False)]
G['1F389'] = lambda: [P(poly([(14, 88), (40, 30), (70, 60)]), 'gold'), P(U(line(48, 24, 56, 8, 5), line(64, 34, 84, 22, 5), line(72, 48, 92, 50, 5)), 'pink', False),
                      P(U(circle(58, 20, 4), circle(84, 36, 4)), 'cyan', False)]
G['1F381'] = lambda: [P(rrect(14, 40, 72, 50, 8), 'red'), P(rrect(10, 28, 80, 16, 6), 'redD'), P(U(rrect(45, 28, 10, 62, 0), ellipse(38, 22, 11, 8), ellipse(62, 22, 11, 8)), 'gold', False)]

# ── Teams, people ────────────────────────────────────────────────────────
G['1F465'] = lambda: [P(U(circle(34, 34, 14), rrect(14, 52, 40, 36, 18)), 'blue'), P(U(circle(66, 34, 14), rrect(46, 52, 40, 36, 18)), 'red')]
G['1F981'] = lambda: [P(U(*[circle(50 + 34 * math.cos(math.radians(a)), 54 + 34 * math.sin(math.radians(a)), 13) for a in range(0, 360, 30)]), 'brown'),
                      P(U(circle(30, 30, 9), circle(70, 30, 9)), 'goldD'), P(circle(50, 56, 29), 'gold'), P(U(circle(40, 50, 4.5), circle(60, 50, 4.5)), 'night', False),
                      P(ellipse(50, 66, 11, 8), 'cream', False), P(poly([(44, 60), (56, 60), (50, 67)]), 'night', False)]
G['1F42F'] = lambda: [P(U(circle(22, 24, 12), circle(78, 24, 12)), 'orange'), P(circle(50, 54, 38), 'orange'),
                      P(U(poly([(50, 16), (44, 30), (56, 30)]), poly([(14, 50), (28, 48), (14, 58)]), poly([(86, 50), (72, 48), (86, 58)])), 'night', False),
                      P(ellipse(50, 70, 18, 13), 'cream', False), P(U(circle(38, 50, 4.5), circle(62, 50, 4.5)), 'night', False), P(poly([(45, 62), (55, 62), (50, 68)]), 'pink', False)]
G['1F64B'] = lambda: mascot('happy') + [P(U(rrect(78, 2, 12, 30, 6)), 'gold')]
G['1F64C'] = lambda: mascot('happy') + [P(U(rrect(2, 6, 12, 28, 6), rrect(86, 6, 12, 28, 6)), 'gold')]
G['1F44B'] = lambda: mascot('happy') + [P(rotate(rrect(78, 4, 14, 30, 7), 20, 85, 20), 'gold'), P(U(arc(85, 18, 18, -60, -10, 3)), 'white', False)]
G['1F4AA'] = lambda: [P(U(rrect(14, 52, 46, 26, 13), rrect(40, 20, 22, 46, 11), circle(52, 22, 13)), 'gold'), P(ellipse(32, 60, 12, 8), 'goldD', False)]
G['270D'] = lambda: [P(rotate(U(rrect(42, 4, 16, 62, 6), poly([(42, 66), (58, 66), (50, 86)])), 35, 50, 50), 'gold'), P(line(12, 88, 70, 88, 5), 'cyan', False)]
G['1F91D'] = lambda: [P(U(rrect(6, 40, 50, 22, 11), rotate(rrect(30, 30, 30, 18, 9), -25, 45, 40)), 'blue'), P(U(rrect(44, 40, 50, 22, 11), rotate(rrect(40, 48, 30, 18, 9), -25, 55, 57)), 'red')]
G['1F635'] = lambda: mascot('dizzy')
G['1F605'] = lambda: mascot('sweat')
G['1F914'] = lambda: mascot('think')
G['1F92B'] = lambda: mascot('shush')
G['1F440'] = lambda: [P(ellipse(30, 50, 20, 26), 'white'), P(ellipse(70, 50, 20, 26), 'white'), P(U(circle(36, 54, 9), circle(76, 54, 9)), 'night', False)]
G['1F480'] = lambda: [P(U(circle(50, 44, 34), rrect(32, 60, 36, 28, 8)), 'cream'), P(U(circle(38, 46, 9), circle(62, 46, 9), poly([(50, 56), (45, 66), (55, 66)])), 'night', False),
                      P(U(line(42, 76, 42, 86, 3), line(50, 76, 50, 86, 3), line(58, 76, 58, 86, 3)), 'night', False)]

# ── Keys, locks, boxes (خبّي أو اكشف) ────────────────────────────────────
G['1F511'] = lambda: [P(D(circle(30, 50, 22), circle(30, 50, 9)), 'gold'), P(U(rrect(46, 44, 46, 12, 4), rrect(72, 54, 8, 14, 2), rrect(84, 54, 8, 10, 2)), 'gold')]
G['1F512'] = lambda: [P(arc(50, 38, 18, 180, 360, 9, cap=False), 'gray'), P(U(rrect(42, 36, 0.1, 0.1, 0)), 'gray'), P(rrect(18, 40, 64, 50, 12), 'gold'), P(U(circle(50, 60, 7), rrect(47, 60, 6, 16, 3)), 'night', False)]
G['1F513'] = lambda: [P(U(arc(32, 34, 18, 180, 360, 9, cap=False), rrect(9.5, 34, 9, 10, 0)), 'gray'), P(rrect(30, 40, 60, 50, 12), 'gold'), P(U(circle(60, 60, 7), rrect(57, 60, 6, 16, 3)), 'night', False)]
G['1F4E6'] = lambda: [P(poly([(50, 8), (90, 26), (90, 74), (50, 94), (10, 74), (10, 26)]), 'brown'), P(poly([(50, 44), (90, 26), (90, 74), (50, 94)]), 'goldD', False),
                      P(U(poly([(10, 26), (50, 44), (50, 94), (10, 74)])), 'brown', False), P(poly([(28, 17), (70, 35), (70, 50), (62, 46), (62, 39), (20, 21)]), 'cream', False)]
G['1F5C2'] = lambda: [P(rrect(10, 22, 80, 66, 8), 'gold'), P(U(rrect(14, 12, 24, 14, 4), rrect(40, 12, 24, 14, 4)), 'goldD'), P(rrect(18, 34, 64, 46, 5), 'cream', False)]
G['1F4CB'] = lambda: [P(rrect(18, 12, 64, 82, 8), 'brown'), P(rrect(26, 22, 48, 64, 4), 'cream', False), P(rrect(36, 6, 28, 14, 5), 'gray'), P(U(*[rrect(32, 34 + i * 12, 36, 5, 2) for i in range(4)]), 'grayD', False)]
G['1F3F7'] = lambda: [P(rotate(D(poly([(30, 30), (70, 30), (90, 50), (70, 70), (30, 70)]), circle(70, 50, 6)), -30), 'gold')]
G['1F9F0'] = lambda: [P(rrect(10, 34, 80, 54, 8), 'red'), P(D(rrect(32, 16, 36, 22, 7), rrect(39, 22, 22, 12, 3)), 'gray'), P(rrect(10, 52, 80, 6, 0), 'redD', False)]
G['1F6E0'] = lambda: [P(rotate(U(rrect(45, 30, 10, 62, 4), rrect(32, 14, 36, 20, 6)), -35), 'gray'), P(rotate(U(rrect(45, 34, 10, 58, 4), D(circle(50, 22, 14), rrect(45, 6, 10, 18, 2))), 35), 'gold')]
G['2699'] = lambda: [P(D(U(circle(50, 50, 30), *[rotate(rrect(44, 6, 12, 22, 3), a) for a in range(0, 360, 45)]), circle(50, 50, 12)), 'gray')]

# ── Speech, voting, help ─────────────────────────────────────────────────
G['1F4AC'] = lambda: [P(U(rrect(8, 12, 84, 58, 22), poly([(24, 64), (40, 64), (18, 90)])), 'cyan'), P(U(circle(32, 41, 6), circle(50, 41, 6), circle(68, 41, 6)), 'white', False)]
G['1F5F3'] = lambda: [P(rrect(12, 44, 76, 46, 8), 'blue'), P(rotate(rrect(36, 8, 30, 40, 4), 10), 'cream'), P(rrect(30, 42, 40, 6, 3), 'night', False), P(check(51, 26, 0.45, 5), 'green', False)]
G['2753'] = lambda: [P(U(arc(50, 32, 18, 180, 400, 11), line(50 + 18 * 0.766, 32 + 18 * 0.643, 50, 58, 11), circle(50, 84, 7)), 'gold')]
G['1F4A1'] = lambda: [P(U(circle(50, 40, 30), rrect(36, 56, 28, 18, 6)), 'gold'), P(rrect(36, 74, 28, 18, 6), 'gray'), P(U(line(42, 44, 50, 52, 4), line(58, 44, 50, 52, 4), line(50, 52, 50, 70, 4)), 'goldD', False)]
G['1F4D6'] = lambda: [P(poly([(6, 22), (50, 30), (50, 90), (6, 82)]), 'cyan'), P(poly([(94, 22), (50, 30), (50, 90), (94, 82)]), 'gold'),
                      P(U(*[line(16, 40 + i * 12, 40, 44 + i * 12, 3) for i in range(3)], *[line(60, 44 + i * 12, 84, 40 + i * 12, 3) for i in range(3)]), 'white', False)]
G['1F393'] = lambda: [P(poly([(50, 14), (94, 34), (50, 54), (6, 34)]), 'night'), P(U(rrect(26, 42, 48, 26, 10)), 'dark'), P(U(line(84, 38, 84, 66, 3), circle(84, 70, 5)), 'gold', False)]
G['26A0'] = lambda: [P(U(poly([(50, 8), (94, 86), (6, 86)]), circle(50, 14, 6)), 'gold'), P(U(rrect(45, 34, 10, 30, 5), circle(50, 74, 6)), 'night', False)]
G['1F4E8'] = lambda: [P(rrect(8, 22, 84, 58, 10), 'cream'), P(polyline([(12, 28), (50, 56), (88, 28)], 6), 'red', False)]
G['1F4ED'] = lambda: [P(U(rrect(14, 36, 66, 42, 20), rrect(40, 76, 12, 18, 2)), 'blue'), P(U(line(76, 40, 76, 14, 5), rrect(76, 12, 16, 10, 2)), 'red'), P(rrect(18, 44, 30, 26, 12), 'night', False)]
G['1F6AA'] = lambda: [P(rrect(22, 8, 56, 86, 10), 'brown'), P(rrect(30, 16, 40, 30, 6), 'goldD', False), P(circle(66, 56, 5), 'gold', False)]

# ── Screens, devices, sound, broadcast ───────────────────────────────────
G['1F4FA'] = lambda: [P(U(line(36, 10, 46, 22, 4), line(64, 10, 54, 22, 4)), 'grayD'), P(rrect(8, 22, 84, 60, 12), 'dark'), P(rrect(16, 30, 68, 44, 6), 'cyan', False), P(rrect(30, 84, 40, 6, 3), 'grayD')]
G['1F5A5'] = lambda: [P(rrect(8, 12, 84, 58, 8), 'dark'), P(rrect(14, 18, 72, 46, 4), 'cyan', False), P(U(rrect(42, 70, 16, 12, 0), rrect(28, 82, 44, 8, 4)), 'grayD')]
G['1F4F1'] = lambda: [P(rrect(26, 6, 48, 88, 12), 'dark'), P(rrect(31, 14, 38, 66, 4), 'cyan', False), P(circle(50, 87, 3.5), 'gray', False)]
G['1F4F5'] = lambda: G['1F4F1']() + [P(U(ring(50, 50, 36, 7), rotate(rrect(14, 46, 72, 8, 4), -45)), 'red', False)]
G['1F4F7'] = lambda: [P(rrect(8, 26, 84, 60, 12), 'dark'), P(rrect(32, 16, 28, 14, 4), 'dark'), P(circle(50, 56, 20), 'gray', False), P(circle(50, 56, 12), 'cyan', False)]
G['1F3AE'] = lambda: [P(U(rrect(8, 30, 84, 44, 22), circle(26, 66, 18), circle(74, 66, 18)), 'dark'), P(U(rrect(19, 46, 22, 7, 3), rrect(26.5, 38.5, 7, 22, 3)), 'white', False),
                      P(circle(68, 44, 5), 'gold', False), P(circle(78, 54, 5), 'cyan', False), P(circle(68, 60, 5), 'pink', False)]
G['1F399'] = lambda: [P(rrect(32, 6, 36, 54, 18), 'gray'), P(U(*[rrect(36, 16 + i * 10, 28, 3, 1.5) for i in range(4)]), 'grayD', False),
                      P(U(arc(50, 42, 26, 0, 180, 6, cap=False), rrect(47, 68, 6, 16, 2), rrect(32, 84, 36, 8, 4)), 'gold')]
G['1F50A'] = lambda: [P(poly([(10, 36), (28, 36), (50, 16), (50, 84), (28, 64), (10, 64)]), 'gold'), P(U(arc(52, 50, 16, -45, 45, 6), arc(52, 50, 30, -50, 50, 6)), 'cyan', False)]
G['1F507'] = lambda: [P(poly([(10, 36), (28, 36), (50, 16), (50, 84), (28, 64), (10, 64)]), 'gray'), P(cross(74, 50, 11, 7), 'red', False)]
G['1F4E1'] = lambda: [P(rotate(D(circle(46, 46, 32), circle(60, 32, 32)), 0), 'gray'), P(U(line(40, 52, 60, 32, 5), circle(62, 30, 6)), 'red', False), P(rrect(34, 80, 32, 10, 4), 'grayD')]
G['1F534'] = lambda: [P(circle(50, 50, 38), 'red')]
G['1F535'] = lambda: [P(circle(50, 50, 38), 'blue')]
G['1F7E2'] = lambda: [P(circle(50, 50, 38), 'green')]
G['1F7E1'] = lambda: [P(circle(50, 50, 38), 'gold')]
G['1F3AC'] = lambda: [P(rrect(10, 40, 80, 50, 8), 'dark'), P(rotate(rrect(10, 22, 80, 16, 4), -10, 10, 40), 'dark'),
                      P(U(*[rotate(poly([(18 + i * 18, 22), (28 + i * 18, 22), (22 + i * 18, 38), (12 + i * 18, 38)]), -10, 10, 40) for i in range(4)]), 'white', False)]

# ── Duel worlds, competition ─────────────────────────────────────────────
G['2694'] = lambda: [P(U(rotate(rrect(46, 4, 8, 70, 3), 40), rotate(rrect(46, 4, 8, 70, 3), -40)), 'gray'),
                     P(U(rotate(rrect(34, 70, 32, 8, 4), 40), rotate(rrect(34, 70, 32, 8, 4), -40)), 'gold')]
G['1F3F0'] = lambda: [P(U(rrect(10, 40, 80, 52, 2), rrect(10, 22, 22, 70, 2), rrect(68, 22, 22, 70, 2), *[rrect(x, 32, 10, 10, 1) for x in (34, 56)],
                          *[rrect(x, 14, 6, 10, 1) for x in (10, 18, 26, 68, 76, 84)]), 'gray'), P(D(rrect(40, 60, 20, 32, 10), rrect(40, 88, 20, 4, 0)), 'night', False),
                      P(U(poly([(21, 4), (21, 16), (31, 10)])), 'red')]
G['26D3'] = lambda: [P(rotate(D(rrect(8, 32, 46, 30, 15), rrect(16, 40, 30, 14, 7)), -30), 'gray'), P(rotate(D(rrect(46, 38, 46, 30, 15), rrect(54, 46, 30, 14, 7)), -30), 'grayD')]
G['1F4CA'] = lambda: [P(U(rrect(14, 52, 18, 38, 3), rrect(40, 30, 18, 60, 3), rrect(66, 12, 18, 78, 3)), 'cyan'), P(rrect(8, 88, 84, 6, 3), 'grayD')]
G['1F4C8'] = lambda: [P(rrect(8, 8, 84, 84, 12), 'cream'), P(U(polyline([(20, 72), (40, 52), (56, 62), (78, 30)], 7), arrowhead(86, 22, -48, 16)), 'green', False)]
G['1F4B8'] = lambda: [P(U(poly([(4, 40), (28, 30), (24, 44)]), poly([(96, 40), (72, 30), (76, 44)])), 'white'), P(rotate(rrect(20, 34, 60, 34, 6), -8), 'green'),
                      P(rotate(circle(50, 51, 9), -8), 'greenD', False)]
G['1F4A3'] = lambda: [P(circle(44, 58, 34), 'night'), P(rotate(rrect(58, 16, 16, 14, 4), 40), 'grayD'), P(arc(80, 16, 10, 100, 200, 4), 'brown', False), P(star(88, 8, 8, 3, 4), 'gold', False)]
G['1F9EA'] = lambda: [P(rotate(U(rrect(40, 6, 22, 84, 11)), 30), 'cream'), P(rotate(rrect(40, 52, 22, 38, 11), 30), 'green', False)]
G['1F3B2'] = lambda: [P(rrect(10, 10, 80, 80, 18), 'white'), P(U(circle(30, 30, 7), circle(50, 50, 7), circle(70, 70, 7)), 'red', False)]
G['1F9E9'] = lambda: [P(U(rrect(14, 30, 56, 56, 6), circle(42, 26, 11), circle(74, 58, 11)), 'cyan')]
G['1F3AD'] = lambda: [P(rotate(rrect(10, 14, 46, 52, 20), -12), 'gold'), P(rotate(rrect(44, 30, 46, 52, 20), 12), 'violet'),
                      P(U(rotate(U(circle(24, 34, 5), circle(42, 34, 5), arc(33, 46, 9, 20, 160, 4)), -12)), 'night', False), P(U(rotate(U(circle(58, 52, 5), circle(76, 52, 5), arc(67, 72, 9, 200, 340, 4)), 12)), 'night', False)]
G['2764'] = lambda: [P(U(circle(32, 38, 22), circle(68, 38, 22), poly([(12, 46), (88, 46), (50, 90)])), 'red')]
G['1F680'] = lambda: [P(rotate(U(ellipse(50, 42, 16, 36), poly([(34, 58), (20, 80), (36, 74)]), poly([(66, 58), (80, 80), (64, 74)])), 45), 'gray'),
                      P(rotate(circle(50, 36, 7), 45), 'cyan', False), P(rotate(poly([(42, 78), (58, 78), (50, 98)]), 45), 'orange', False)]

# ── Places, categories ───────────────────────────────────────────────────
G['1F3E0'] = lambda: [P(poly([(50, 8), (94, 46), (6, 46)]), 'red'), P(rrect(18, 44, 64, 46, 4), 'cream'), P(rrect(42, 58, 16, 32, 3), 'brown', False)]
G['1F6CB'] = lambda: [P(U(rrect(10, 40, 80, 34, 12), rrect(18, 26, 64, 24, 10)), 'violet'), P(U(rrect(16, 72, 8, 14, 2), rrect(76, 72, 8, 14, 2)), 'brown')]
G['1F3FA'] = lambda: [P(U(ellipse(50, 60, 28, 30), rrect(40, 10, 20, 26, 6), arc(30, 34, 10, 90, 270, 5), arc(70, 34, 10, -90, 90, 5)), 'brown'), P(U(rrect(24, 54, 52, 5, 2), rrect(26, 66, 48, 5, 2)), 'night', False)]
G['1F5FA'] = lambda: [P(poly([(6, 20), (34, 10), (66, 20), (94, 10), (94, 80), (66, 90), (34, 80), (6, 90)]), 'cream'), P(U(rrect(32, 10, 3, 70, 0), rrect(64, 20, 3, 70, 0)), 'gold', False),
                      P(polyline([(16, 66), (30, 44), (48, 54), (60, 34), (80, 40)], 4), 'red', False)]
G['1F30D'] = lambda: [P(circle(50, 50, 40), 'cyan'), P(U(ellipse(36, 38, 16, 14), ellipse(64, 66, 14, 12), ellipse(70, 30, 8, 6)), 'green', False)]
G['26BD'] = lambda: [P(circle(50, 50, 40), 'white'), P(U(regular(50, 50, 13, 5), *[regular(50 + 31 * math.cos(math.radians(-90 + i * 72)), 50 + 31 * math.sin(math.radians(-90 + i * 72)), 10, 5, -90 + i * 72 + 36) for i in range(5)]), 'night', False)]
G['1F697'] = lambda: [P(U(rrect(8, 44, 84, 28, 10), poly([(24, 46), (34, 24), (66, 24), (78, 46)])), 'red'), P(U(poly([(30, 44), (37, 30), (48, 30), (48, 44)]), poly([(54, 44), (54, 30), (64, 30), (72, 44)])), 'cyan', False),
                      P(U(circle(28, 74, 10), circle(72, 74, 10)), 'night'), P(U(circle(28, 74, 4), circle(72, 74, 4)), 'gray', False)]
G['1F6A9'] = lambda: [P(line(22, 8, 22, 94, 6), 'grayD'), P(poly([(24, 10), (84, 26), (24, 46)]), 'red')]
G['1F45C'] = lambda: [P(arc(50, 36, 18, 180, 360, 6), 'brown'), P(poly([(18, 36), (82, 36), (90, 88), (10, 88)]), 'pink'), P(rrect(42, 46, 16, 8, 3), 'gold', False)]
G['1F50D'] = lambda: [P(U(ring(40, 40, 24, 10), line(58, 58, 86, 86, 13)), 'gray'), P(circle(40, 40, 19), 'cyan', False)]
G['1F50E'] = lambda: [P(U(ring(60, 40, 24, 10), line(42, 58, 14, 86, 13)), 'gray'), P(circle(60, 40, 19), 'cyan', False)]
G['1F54C'] = lambda: [P(U(ellipse(50, 50, 26, 24), rrect(24, 50, 52, 40, 2), poly([(50, 8), (46, 26), (54, 26)])), 'teal'), P(U(rrect(8, 30, 10, 60, 3), rrect(82, 30, 10, 60, 3), poly([(13, 18), (8, 30), (18, 30)]), poly([(87, 18), (82, 30), (92, 30)])), 'gold'),
                      P(rrect(42, 66, 16, 24, 8), 'night', False)]
G['1F4DC'] = lambda: [P(U(rrect(18, 16, 64, 68, 4), circle(18, 22, 10), circle(82, 78, 10)), 'cream'), P(U(*[rrect(30, 34 + i * 12, 40, 4, 2) for i in range(3)]), 'brown', False)]
G['1F524'] = lambda: [P(rrect(8, 8, 84, 84, 18), 'violet'), P(U(polyline([(24, 66), (24, 40), (34, 40)], 7), arc(54, 56, 10, 0, 360, 7), polyline([(74, 34), (74, 66)], 7)), 'white', False)]
G['1F4C5'] = lambda: [P(rrect(10, 16, 80, 74, 10), 'cream'), P(rrect(10, 16, 80, 20, 10), 'red'), P(U(*[rrect(22 + c * 20, 46 + r * 16, 12, 10, 3) for r in range(2) for c in range(3)]), 'grayD', False)]
G['1F393'] = G['1F393']
G['1F5D7'] = lambda: [P(rrect(30, 10, 60, 50, 6), 'gray'), P(rrect(10, 40, 60, 50, 6), 'cyan')]
