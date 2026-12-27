"""Lays out Khanpur and writes village.json next to this file. pack.py turns that into what the page loads.

Real: the highway, the village road and the village position (roads.json, from the government's
PMGSY GeoSadak map, Government Open Data License - India); the Tharad-Nagla road, both canals, the
expressway and the talav (osm.json, (c) OpenStreetMap contributors, ODbL).
By eye, from Vipul's description and screenshots: lanes, landmarks, the wider water, thickets.
Guessed: single houses, fields and trees.

Distances are metres from the village point: x = east, y = north.
Houses, fields and trees are placed by seeded random numbers, so moving a landmark or a lane
also reshuffles the guessed houses and fields, and so does another version of numpy or shapely.
To move one single building and keep everything else, change its x and y in village.json instead.
Either way, run pack.py and ground.py afterwards.
"""

import json, math, os, numpy as np, base64
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from shapely import affinity
from shapely.prepared import prep

rng = np.random.default_rng(2026)
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'roads.json'), encoding='utf-8'))
cx, cy = 71.609422, 24.370367
kx = 111320 * math.cos(math.radians(24.36))
ky = 110800
T = lambda p: ((p[0] - cx) * kx, (p[1] - cy) * ky)
EXT = (-1700, -1250, 1700, 2150)
BX = box(*EXT)


def real(name, cat=None):
    o = []
    for c, n, k, L in D['roads']:
        if name in n and (cat is None or c == cat):
            o += [[T(p) for p in l] for l in L]
    return o


def simp(l, t=1.5):
    return list(LineString(l).simplify(t).coords)


def smooth(p, step=5.0, raises=None, it=3):
    """round the corners, then resample evenly; third value = height above the ground"""
    p = [(*q, 0.0) if len(q) == 2 else tuple(q) for q in p]
    q = np.array(p, float)
    for _ in range(it):
        a = q[:-1] * 0.75 + q[1:] * 0.25
        b = q[:-1] * 0.25 + q[1:] * 0.75
        m = np.empty((2 * len(a), 3))
        m[0::2] = a
        m[1::2] = b
        q = np.vstack([q[:1], m, q[-1:]])
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))]
    n = max(int(s[-1] / step), 2)
    t = np.linspace(0, s[-1], n + 1)
    return np.stack([np.interp(t, s, q[:, i]) for i in range(3)], 1)


R = []


def road(id, kind, w, pts, en='', gu='', step=5.0):
    R.append(dict(id=id, k=kind, w=w, p=smooth(pts, step), en=en, gu=gu))
    return R[-1]


O = json.load(open(os.path.join(HERE, 'osm.json'), encoding='utf-8'))
osm = lambda k: [T(p) for p in O[k]]


def raised(r, at, half, h, ramp):
    """lift road r to h metres over a bridge; `at` = a point on the bridge"""
    l = LineString(r['p'][:, :2])
    s0 = l.project(Point(at))
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(r['p'][:, :2], axis=0).T))]
    t = np.clip(1 - (np.abs(s - s0) - half) / ramp, 0, 1)
    r['p'][:, 2] = np.maximum(r['p'][:, 2], h * t * t * (3 - 2 * t))
    r.setdefault('br', []).append([round(float(s0 - half), 1), round(float(s0 + half), 1)])


# real roads: highway and village road from GeoSadak, the road between them from OpenStreetMap
nh = max(real('Sanchor Tharad'), key=lambda l: LineString(l).intersection(BX).length)
L = LineString(simp(nh)).intersection(BX.buffer(60))
nh = list((max(L.geoms, key=lambda g: g.length) if L.geom_type != 'LineString' else L).coords)
nh = nh if nh[0][0] < nh[-1][0] else nh[::-1]
NHL = LineString(nh)
md = osm('main')
md = md if md[0][1] > md[-1][1] else md[::-1]
md = [NHL.interpolate(NHL.project(Point(md[0]))).coords[0]] + [q for q in md[1:] if q[1] > EXT[1] - 60]
ap = simp(max(real('Khanpur Approach'), key=len), 0.5)
ap = ap if ap[0][0] > ap[-1][0] else ap[::-1]
ap[0] = LineString(md).interpolate(LineString(md).project(Point(ap[0]))).coords[0]
road('nh', 'hwy', 17.0, nh, 'National Highway 68', 'નેશનલ હાઇવે ૬૮', 8)
road('main', 'rural', 5.8, md, 'Tharad–Nagla road', 'થરાદ–નાગલા રોડ')
road('app', 'village', 4.6, ap, 'Khanpur village road', 'ખાનપુર ગામ રોડ', 4)
R[-1]['sand'] = 320.0  # from the first houses on, sand covers the tar
C0 = tuple(ap[-1])

# canals, real lines from OpenStreetMap; hw = half the width between the two bank tops
CANALS = [
    dict(id='main', hw=27.0, p=smooth([p for p in osm('canal') if -1700 < p[1] < 2600], 12)[:, :2]),
    dict(id='branch', hw=7.0, p=smooth([(966, -755)] + osm('branch')[1:], 10)[:, :2]),
]
CANALS[0]['p'] = CANALS[0]['p'][(CANALS[0]['p'][:, 1] > -1330) & (CANALS[0]['p'][:, 1] < 2250)]
CANALS[1]['p'] = CANALS[1]['p'][CANALS[1]['p'][:, 1] > -1330]
CL = [LineString(c['p']) for c in CANALS]
cross = lambda r, l: LineString(r['p'][:, :2]).intersection(l).centroid
BY = {r['id']: r for r in R}
cb = cross(BY['nh'], CL[0])
raised(BY['nh'], cb, 31, 3.4, 90)
# the highway is divided: a strip of earth down the middle, open where the Khanpur road turns off
nl = LineString(BY['nh']['p'][:, :2])
sj = nl.project(Point(md[0]))
BY['nh']['med'] = [[0.0, round(sj - 17, 1)], [round(sj + 17, 1), round(nl.length, 1)]]
cb2 = cross(BY['main'], CL[1])
raised(BY['main'], cb2, 11, 3.2, 45)
ex = osm('expressway_a')
ex = ex if ex[0][0] < ex[-1][0] else ex[::-1]
road('exp', 'hwy', 22.0, [p for p in ex if -400 < p[0] < 2000], 'Expressway', 'એક્સપ્રેસવે', 10)
R[-1]['p'][:, 2] = 6.6
BY['exp'] = R[-1]
raised(R[-1], cross(R[-1], LineString(BY['main']['p'][:, :2])), 17, 6.6, 1)
raised(R[-1], cross(R[-1], CL[0]), 36, 6.6, 1)

# Lanes, placed by eye from Vipul's description and screenshots, rounded to a few metres.
# They are close to the real ones, not surveyed.
road(
    'west',
    'dirt',
    4.4,
    [C0, (-281, -5), (-357, -74), (-400, -110), (-444, -156), (-503, -206), (-588, -245), (-641, -294), (-717, -392), (-760, -520)],
    'Bhajanpuri road',
    'ભજનપુરી રોડ',
    4,
)
road(
    'bazaar',
    'dirt',
    5.0,
    [
        (-95, 160),
        (-98, 140),
        (-97, 118),
        (-93, 90),
        (-88, 62),
        (-78, 37),
        (-76, 9),
        (-80, -19),
        (-82, -48),
        (-85, -76),
        (-101, -107),
        (-112, -130),
        (-135, -143),
        (-165, -147),
    ],
    'Main street',
    'મુખ્ય શેરી',
    4,
)
road(
    'south',
    'dirt',
    3.8,
    [
        (-210, 60),
        (-211, 18),
        (-214, -35),
        (-217, -73),
        (-201, -112),
        (-175, -131),
        (-165, -146),
        (-137, -164),
        (-120, -189),
        (-106, -223),
        (-54, -288),
        (-32, -294),
    ],
    'South street',
    'દક્ષિણ શેરી',
    4,
)
road('southtrk', 'dirt', 3.6, [(-32, -294), (60, -325), (164, -350), (240, -342), (274, -335)], 'Field track', 'ખેતરનો રસ્તો')
road('gali', 'lane', 3.4, [(-93, 90), (-110, 73), (-150, 70), (-187, 72), (-203, 67)], 'School street', 'શાળા શેરી', 4)
road('in1', 'lane', 3.2, [(-217, -73), (-170, -70), (-121, -72), (-104, -77), (-87, -78.5)], '', '', 4)
road('in2', 'lane', 3.2, [(-163, 71), (-167, 43), (-150, 18), (-128, -2), (-79, -14)], '', '', 4)
road(
    'east',
    'dirt',
    3.6,
    [(-76, 0), (-46, -7), (-12, -14), (8, -11), (30, -2), (67, 6), (114, 2), (142, -10), (140, -35), (135, -60), (123, -107), (117, -129)],
    'East street',
    'પૂર્વ શેરી',
    4,
)
road('mid', 'lane', 3.4, [(0, -13), (0, -60), (1, -101), (-10, -117), (-12, -142), (-17, -175), (-25, -230), (-32, -294)], '', '', 4)
road('patel', 'dirt', 3.8, [(280, -140), (220, -141), (163, -139), (117, -129), (67, -123), (1, -101)], 'Patelvas road', 'પટેલવાસ રોડ', 4)
road('north', 'lane', 3.4, [(-93, 92), (-43, 97), (-24, 118), (-23, 150), (10, 167), (17, 190), (22, 224)], '', '', 4)
road('sw', 'dirt', 3.2, [(-205, -105), (-230, -112), (-256, -131), (-274, -152), (-286, -166)], '', '', 4)
road(
    'pondtrk',
    'dirt',
    3.6,
    [(-357, -74), (-328, -112), (-296, -153), (-284, -176), (-290, -203), (-306, -251), (-314, -326), (-293, -364), (-206, -394), (-102, -375), (-54, -288)],
    'Pond track',
    'તળાવનો રસ્તો',
)
# earth banks through the water: raised a little so that they stay dry
road(
    'naklang',
    'dirt',
    3.6,
    [
        (-183, 111, 0),
        (-192, 130, 0.3),
        (-194, 150, 0.6),
        (-192, 180, 0.6),
        (-178, 205, 0.6),
        (-168, 245, 0.6),
        (-171, 274, 0.6),
        (-187, 302, 0.6),
        (-211, 322, 0.6),
        (-231, 326, 0.6),
        (-256, 318, 0.6),
        (-274, 311, 0.4),
    ]
    + [(-285, 316, 0.1), (-298, 312, 0), (-303, 301, 0), (-296, 290, 0), (-284, 291, 0), (-277, 301, 0.2), (-273, 309, 0.4)],
    'Road through the pond',
    'નકળંગ ધામ રસ્તો',
    4,
)
# paved path through the pink gate to the Shiv temple, with room to turn round in front of it
road(
    'shiv',
    'cc',
    2.4,
    [
        (-124.2, 141.2),
        (-126.3, 150),
        (-129, 158.8),
        (-133.5, 172),
        (-138.4, 184),
        (-139, 190),
        (-142.5, 194.5),
        (-148, 194),
        (-150.5, 189.5),
        (-148.5, 184.8),
        (-144, 183),
        (-139.6, 182.4),
    ],
    'Path to the Shiv temple',
    'શિવ મંદિર રસ્તો',
    3,
)
road(
    'bund',
    'dirt',
    3.4,
    [(-2, 212, 0), (-9, 271, 0.6), (-18, 314, 0.6), (-24, 349, 0.6), (-44, 534, 0.6), (-59, 595, 0.5), (-5, 612, 0.1), (8, 740, 0)],
    'Pond bank',
    'તળાવની પાળ',
)
road(
    'farm',
    'dirt',
    3.6,
    [(-357, -74), (-400, -46), (-447, -15), (-488, 24), (-541, 32), (-588, 48), (-717, 98), (-848, 136), (-933, 143), (-1160, 150)],
    'Farm track',
    'ખેતરનો રસ્તો',
)
road('bapu', 'dirt', 3.8, [(-403, -113), (-430, -114), (-450, -118), (-466, -121)], 'Bhajanpuri', 'ભજનપુરી', 4)
RL = {r['id']: LineString(r['p'][:, :2]) for r in R}
HW = dict(hwy=9.5, rural=5.6, village=3.6, cc=3.0, lane=2.5, dirt=3.0)
hw_ = lambda r: {'exp': 14.5, 'nh': 13.0}.get(r['id']) or HW[r['k']]
allroad = unary_union([RL[r['id']].buffer(hw_(r)) for r in R])
dryroad = unary_union([RL[r['id']].buffer(HW[r['k']] + 4.2) for r in R])


def blob(c, rx, ry, n=40, j=0.10, rot=0):
    ph = rng.random(4) * 6.28
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    r = 1 + j * (np.sin(2 * a + ph[0]) + 0.6 * np.sin(3 * a + ph[1]) + 0.4 * np.sin(5 * a + ph[2]))
    return affinity.rotate(Polygon(np.stack([c[0] + rx * r * np.cos(a), c[1] + ry * r * np.sin(a)], 1)), rot)


# Water. The village talav follows OpenStreetMap's outline; the big water round it, which shrinks
# in summer, and the second pond are placed by eye.
def wet(pts, r=9):
    g = Polygon(pts).buffer(r).buffer(-2 * r).buffer(r).difference(dryroad)
    return max(g.geoms, key=lambda q: q.area) if g.geom_type == 'MultiPolygon' else g


ISLE = Polygon([(-371, 292), (-347, 328), (-300, 335), (-268, 316), (-272, 296), (-328, 246), (-352, 262)]).buffer(6)
TALAV = wet(
    [
        (-225, 312),
        (-250, 306),
        (-272, 288),
        (-305, 256),
        (-335, 224),
        (-360, 190),
        (-378, 150),
        (-398, 112),
        (-410, 80),
        (-411, 25),
        (-426, -12),
        (-398, -30),
        (-372, -48),
        (-350, -60),
        (-318, -36),
        (-285, -8),
        (-262, 14),
        (-250, 44),
        (-240, 66),
        (-218, 96),
        (-206, 116),
        (-204, 150),
        (-203, 182),
        (-190, 212),
        (-180, 245),
        (-184, 272),
        (-200, 298),
    ]
)
OUTER = wet(
    [
        (-385, 285),
        (-372, 250),
        (-392, 200),
        (-418, 150),
        (-450, 124),
        (-560, 118),
        (-636, 145),
        (-565, 262),
        (-467, 446),
        (-414, 504),
        (-290, 588),
        (-160, 592),
        (-70, 582),
        (-56, 530),
        (-38, 440),
        (-34, 349),
        (-28, 314),
        (-20, 275),
        (-68, 262),
        (-106, 258),
        (-122, 246),
        (-143, 271),
        (-160, 302),
        (-187, 332),
        (-225, 338),
        (-259, 330),
        (-300, 344),
        (-350, 338),
    ]
).difference(ISLE)
OUTER = max(OUTER.geoms, key=lambda q: q.area) if OUTER.geom_type == 'MultiPolygon' else OUTER
TALAV = TALAV.difference(ISLE)
SMALL = wet([(4, 290), (0, 345), (30, 350), (72, 338), (106, 318), (118, 296), (110, 280), (92, 268), (76, 262), (66, 284), (36, 278)], 5)
ROADSIDE = wet([(300, 300), (304, 322), (326, 332), (352, 318), (360, 282), (350, 244), (318, 236), (300, 256)], 6)
SECOND = wet([(-412, -160), (-393, -155), (-365, -180), (-322, -196), (-315, -212), (-327, -240), (-368, -251), (-424, -231), (-414, -190)], 7)
WATERS = [('talav', TALAV), ('outer', OUTER), ('small', SMALL), ('second', SECOND), ('roadside', ROADSIDE)]
WALL = unary_union([w for _, w in WATERS])
SAND = Polygon([(428, 869), (276, 808), (32, 707), (20, 610), (-24, 560), (-26, 504), (63, 494), (225, 605), (306, 737)]).buffer(12).buffer(-6)
core = (
    unary_union([RL[i] for i in ('app', 'bazaar', 'south', 'gali', 'in1', 'in2', 'east', 'mid', 'north')])
    .intersection(box(-236, -200, 60, 226))
    .buffer(40)
    .buffer(-6)
)
core = Polygon(max(core.geoms, key=lambda g: g.area).exterior) if core.geom_type != 'Polygon' else Polygon(core.exterior)
core = core.difference(WALL.buffer(9))
core = max(core.geoms, key=lambda g: g.area) if core.geom_type != 'Polygon' else core
canalz = unary_union([l.buffer(c['hw'] + 14) for l, c in zip(CL, CANALS)])
# thickets of baval (thorny acacia): both sides of the village road, the pond's banks and south of the village
apx = RL['app']
sub = lambda l, a, b: LineString([l.interpolate(t) for t in np.linspace(a, b, 40)])
THK = [
    sub(apx, 6, 300).buffer(40, cap_style=2),
    Polygon([(-372, 246), (-392, 196), (-420, 146), (-446, 116), (-448, 30), (-436, 0), (-418, 0), (-416, 90), (-384, 158), (-340, 236)]),
    Polygon([(-86, 146), (-48, 172), (-34, 150), (-36, 108), (-84, 102)]),
    Polygon([(-262, -6), (-222, 34), (-222, -96), (-262, -118), (-318, -112), (-338, -84)]),
    Polygon([(-92, -232), (-20, -178), (60, -150), (150, -156), (258, -170), (258, -322), (150, -334), (40, -312), (-40, -282)]),
    Polygon([(40, 14), (110, 14), (150, 0), (176, 40), (150, 96), (96, 120), (40, 60)]),
    Polygon([(-420, -260), (-326, -262), (-324, -330), (-400, -318)]),
    sub(RL['west'], 210, 560).buffer(22, cap_style=2),
]
# ---- buildings --------------------------------------------------------
B = []
OCC = []
PL = []


def rect(x, y, w, d, ry):
    return affinity.translate(affinity.rotate(box(-w / 2, -d / 2, w / 2, d / 2), math.degrees(ry), origin=(0, 0)), x, y)


def face(fx, fy):
    return math.atan2(fx, -fy)  # three.js rotation.y whose +z front looks along (fx,fy)


def foot(x, y, w, d, ry, pad=0):  # local x -> (cos,  sin) in map axes because z=-y
    c, s = math.cos(ry), math.sin(ry)
    ux = (c, s)
    uf = (s, -c)
    q = [
        (
            x + ux[0] * a * (w / 2 + pad) + uf[0] * b * (d / 2 + pad),
            y + ux[1] * a * (w / 2 + pad) + uf[1] * b * (d / 2 + pad),
        )
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))
    ]
    return Polygon(q)


def put(t, x, y, ry, w, d, pad=0.6, force=False, **k):
    f = foot(x, y, w, d, ry, pad)
    if not force and (any(f.intersects(o) for o in OCC) or f.intersects(allroad) or f.intersects(WALL.buffer(7))):
        return False
    OCC.append(f)
    B.append(dict(t=t, x=round(x, 2), y=round(y, 2), r=round(ry, 4), w=round(w, 2), d=round(d, 2), s=int(rng.integers(1, 99999)), **k))
    return True


def place(id, en, gu, x, y):
    PL.append(dict(id=id, en=en, gu=gu, x=round(x, 1), y=round(y, 1)))


def at(rid, x, y, side, setback, w, d, t, **k):
    """put a building beside road rid nearest to (x,y); side +1 = left of travel"""
    l = RL[rid]
    s = l.project(Point(x, y))
    p = l.interpolate(s)
    q = l.interpolate(min(s + 1, l.length))
    o = l.interpolate(max(s - 1, 0))
    tx, ty = q.x - o.x, q.y - o.y
    n = math.hypot(tx, ty)
    nx, ny = -ty / n * side, tx / n * side
    h = HW[[r['k'] for r in R if r['id'] == rid][0]]
    X, Y = p.x + nx * (h + setback + d / 2), p.y + ny * (h + setback + d / 2)
    ry = face(-nx, -ny)
    put(t, X, Y, ry, w, d, force=True, **k)
    return X, Y, ry


# landmarks
# on the Tharad-Nagla road, in the order you meet them from the highway (travel is southwards: +1 = east side)
place('canal', 'Narmada canal', 'નર્મદા કેનાલ', cb.x, cb.y)
x, y, r = at('main', 290, 422, -1, 4.0, 11, 13, 'mandir', sg='shenal', c=1)
place('shenal', 'Shenal Mataji temple', 'શેણલ માતાજી મંદિર', x, y)
x, y, r = at('main', 291, 344, -1, 5.5, 9.5, 4.6, 'shelter')
x, y, r = at('main', 291, 334.5, -1, 4.5, 5.4, 5.2, 'parlour')
place('parlour', 'Pan parlour and prasad shop', 'પાન પાર્લર અને પ્રસાદ', x, y)
# on the village road (travel is westwards: +1 = south side)
x, y, r = at('app', 103, 265, 1, 13.0, 17, 13, 'goga')
place('goga', 'Goga Maharaj temple', 'ગોગા મહારાજ મંદિર', x, y)
x, y, r = at('app', 53, 240, -1, 14.0, 6.4, 5.6, 'sikotar')
place('sikotar', 'Sikotar Maa temple', 'સિકોતર માં મંદિર', x, y)
at('app', -36, 194, -1, 4.0, 10.5, 11.5, 'tall')
at('app', -52, 185, -1, 5.5, 10.0, 11.0, 'tall')
# the open square at the entry, from Vipul's photos and top view: Hanuman's temple with the big tree
# beside it and the school behind; on the north edge a tiled block and the pink gate of the Shiv temple,
# whose path runs north-west to the temple; the water tank stands further west
BAN = (-127, 131)
OCC.append(Point(BAN).buffer(9))
OCC.append(box(-138, 78, -84, 150))
SHIV = Polygon([(-147, 141), (-104, 151), (-104, 164), (-118, 190), (-134, 222), (-172, 222), (-172, 186), (-150, 160)])
OCC.append(SHIV)
place('chowk', 'Village square', 'ગામનો ચોક', -106, 108)
put('mandir', -108.5, 127, 0.0, 7.4, 13, force=True, c=0)
place('hanuman', 'Hanuman temple', 'હનુમાનજી મંદિર', -108.5, 127)
put('toran', -129, 158.8, face(0.3, -1), 7.4, 1.8, force=True)
put('tile', -112, 154.6, 0.0, 4.6, 4.0, force=True)
put('mandir', -150.5, 209.5, face(0.28, -1), 10, 13, force=True, c=3, sg='shiv')
put('hall', -164, 203, face(0.5, -1), 9.5, 6.5, force=True)
put('niche', -157.5, 196.5, face(0.6, -1), 4.6, 1.2, force=True)
put('stall', -121, 112, face(1, 0), 4.2, 3.0, force=True)
put('mast', -62.5, 49, 0.0, 3.0, 3.0, force=True)
at('app', -196, 79, -1, 1.8, 5.2, 3.2, 'stall')
at('app', -203, 73, -1, 1.8, 4.6, 3.2, 'stall')
at('main', 330, 1404, -1, 7.0, 12.0, 6.5, 'dhaba')  # tea stall where the road leaves the highway
place('shiv', 'Shiv temple', 'શિવ મંદિર', -150.5, 209.5)
put('pucca', -99, 181, 0.1, 9.5, 9, force=True)
put('tank', -184, 138, 0.0, 6, 6, force=True)
place('tank', 'Water tank', 'પાણીની ટાંકી', -184, 138)
x, y, r = at('bazaar', -89, 73, 1, 3.8, 13.5, 11, 'dairy')
place('dairy', 'Milk dairy', 'દૂધ ડેરી', x, y)
put('school', -145, 95, face(1, 0), 38, 40, force=True, gate=11)  # gate = metres north of the middle of its front
place('school', 'Primary school', 'ખાનપુર પ્રાથમિક શાળા', -145, 95)
put('purano', -119.9, 91.3, face(0.91, -0.41), 11, 5.6, force=True)  # old yellow building outside the school wall
put('kutir', -121.4, 81.8, face(0.62, -0.78), 5.2, 4.2, force=True)
put('genset', -84.8, 86.6, face(-1, -0.15), 7, 6.4, force=True)
put('panchayat', -105.6, 64.6, face(0.5, 0.86), 12.4, 11, force=True)  # looks on to the corner
place('panch', 'Gram panchayat', 'ગ્રામ પંચાયત', -105.6, 64.6)
at('gali', -122.5, 72, 1, 1.8, 13, 8, 'garage')
x, y, r = at('gali', -182, 72, 1, 2.0, 9, 8, 'anganwadi')
place('anganwadi', 'Anganwadi', 'આંગણવાડી', x, y)
x, y, r = at('bazaar', -77, 18, -1, 3.6, 12, 7.4, 'vijay')
place('vijay', 'Vijay Kariyana Store', 'વિજય કરિયાણા સ્ટોર', x, y)
x, y, r = at('bazaar', -80, -24, -1, 1.6, 9.4, 9.0, 'dehri', sg='sachiyar')
place('sachiyar', 'Sachiyar Mataji temple', 'સચિયાર માતાજી મંદિર', x, y)
# the rest of the main street, southwards: hut by the corner, hall, canopy, house with the painted tea wall, cream house
put('huti', -68.5, -17.5, face(-1, 0.12), 4.4, 4.0, force=True, red=1)
put('huti', -55, -33, face(-0.7, 0.7), 4.4, 4.0, force=True)
at('bazaar', -82, -53.5, 1, 1.2, 12.0, 6.4, 'mandap')
at('bazaar', -86, -70.5, 1, 4.6, 4.2, 4.2, 'chabutro')
at('bazaar', -83, -56, -1, 0.9, 14.0, 6.4, 'chai')
at('bazaar', -86, -71.5, -1, 1.3, 10.0, 11.0, 'haveli')
put('blockghar', -101.5, 49, face(1, 0.3), 7.4, 10.5, force=True)
at('mid', -5, -112, 1, 0.9, 10.0, 8.0, 'pilu')  # yellow house at the lane corner
# the temple in the middle of the talav
put('temple', -327, 299, face(1, 0), 20, 24, force=True, sg='naklang')
place('naklang', 'Naklang Bhagwan temple', 'નકળંગ ભગવાન મંદિર', -327, 299)
# Bhajanpuri: the samadhi, cattle sheds and yard
put('samadhi', -481, -114, face(1, 0), 9, 9, force=True)
place('bapu', 'Bhajanpuri Bapu samadhi', 'ભજનપુરી બાપુ સમાધિ', -481, -114)
put('barn', -540, -120, 0.0, 25, 22, force=True)
put('barn', -492, -147, -0.16, 30, 14, force=True)
put('barn', -452, -140, 1.45, 18, 11, force=True)
put('chhatri', -445, -96, face(1, 0.15), 7.6, 2.4, force=True)
put('minar', -497, -90, 0.0, 2.8, 2.8, force=True)
# keep the view from the road open in front of the temples and the family house
OPEN = []


def view(x, y, rid, w):
    l = RL[rid]
    OPEN.append(LineString([(x, y), l.interpolate(l.project(Point(x, y))).coords[0]]).buffer(w / 2))


for i, rid, w in (('shenal', 'main', 16), ('goga', 'app', 14), ('sikotar', 'app', 16)):
    q = [p for p in PL if p['id'] == i][0]
    view(q['x'], q['y'], rid, w)
q = [p for p in PL if p['id'] == 'sikotar'][0]
OPEN.append(LineString([(q['x'], q['y']), (94, 268)]).buffer(4))  # seen across the water from the village road
view(-541, 57.5, 'farm', 22)
OCC += OPEN
OCC.append(Polygon([(-570, -96), (-440, -96), (-432, -150), (-505, -212), (-556, -230), (-572, -150)]))
place('pond', 'Village pond', 'ગામનું તળાવ', *[round(v) for v in TALAV.representative_point().coords[0]])
# the family house: road to the south, garden to the west, cattle yard to the east, own land to the north
hx = -541
hy = 57.5
B.append(dict(t='home', x=hx, y=hy, r=0.0, w=12.8, d=18.3, s=7))
OCC.append(box(hx - 20, hy - 10.5, hx + 24, hy + 18))
place('home', 'My house', 'મારું ઘર', hx, hy)


def shifted(l, a, b, d):
    P = []
    for t in np.linspace(a, b, max(3, int(abs(b - a) / 4))):
        p, q = l.interpolate(max(t - 1, 0)), l.interpolate(min(t + 1, l.length))
        n = math.hypot(q.x - p.x, q.y - p.y)
        P.append(((p.x + q.x) / 2 - (q.y - p.y) / n * d, (p.y + q.y) / 2 + (q.x - p.x) / n * d))
    return LineString(P)


def beside(rid, a, b, d, h, c, **k):
    """wall along road rid from a to b metres, d metres from its middle (+ = left of travel)"""
    p = list(shifted(RL[rid], a, b, d).simplify(0.4).coords)
    if 'sg' in k or k.get('k') == 'gate':  # one straight piece, with the board facing the road
        p = [p[0], p[-1]] if d > 0 else [p[-1], p[0]]
    return dict(p=p, h=h, c=c, **k)


edge = lambda x, y: apx.project(Point(x, y))


def street(rid, y0, y1, d, h, c, **k):
    """wall beside a north-south lane between two y values"""
    l = RL[rid]
    f = lambda y: min(np.arange(0, l.length, 0.5), key=lambda q: abs(l.interpolate(q).y - y))
    return beside(rid, f(max(y0, y1)), f(min(y0, y1)), d, h, c, **k)


PINK, POSTS, BLOCK = [250, 186, 172], [246, 208, 186], [214, 196, 178]
WALLS = [
    beside('app', edge(116, 272), edge(74, 251), -4.2, 0.75, [204, 198, 186]),  # low parapet by the water
    # main street, east side: red painted wall, rust gate, wall with posts, then open ground up to the hut
    street('bazaar', 64.5, 55.5, 4.3, 1.35, [200, 40, 42], sg='netw'),
    street('bazaar', 55, 46.5, 4.3, 1.3, [196, 60, 54]),
    street('bazaar', 46, 42, 4.4, 1.7, [150, 96, 88], k='gate'),
    street('bazaar', 41.5, 25.5, 4.4, 1.35, POSTS, k='posts'),
    street('bazaar', -22, -46.5, 4.3, 1.3, POSTS, k='posts'),
    street('bazaar', -60.5, -67, 4.3, 1.9, [226, 214, 202], k='old'),
    street('bazaar', -67.4, -69.6, 4.3, 1.8, [226, 140, 146], k='gate'),
    # west side: past the panchayat, painted slogan, long pink wall with its blue gate, then Vijay store
    street('bazaar', 66.5, 57, -4.3, 1.25, [226, 216, 206], k='old'),
    street('bazaar', 56.5, 48.5, -4.3, 1.3, [238, 243, 234], sg='slogan0'),
    street('bazaar', 48, 33.6, -4.3, 1.35, PINK, k='posts'),
    street('bazaar', 33.2, 30.4, -4.4, 1.75, [120, 156, 176], k='gate'),
    street('bazaar', 30, 25.8, -4.3, 1.35, PINK, k='posts'),
    street('bazaar', 11.2, 6.8, -6.1, 1.75, [176, 170, 164], k='gate'),
    street('bazaar', 6.4, -16, -4.5, 1.15, BLOCK, k='block'),
    street('bazaar', -30, -47.5, -4.3, 1.5, BLOCK, k='block'),
    # lane west of the panchayat, south side; East street and the lane south of it: walls of cement blocks round open plots
    beside('gali', 46, 56, 3.4, 1.3, BLOCK, k='block'),
    beside('gali', 58, 66.6, 3.4, 1.25, [200, 40, 42], sg='netw'),
    beside('gali', 67, 78, 3.4, 1.25, [226, 216, 206], k='old'),
    beside('east', 34, 74, 3.4, 1.25, BLOCK, k='block'),
    beside('east', 28, 72, -3.4, 1.3, BLOCK, k='block'),
    beside('east', 4, 24, 3.6, 0.6, [214, 190, 170], k='old'),
    street('mid', -88, -98, -3.4, 1.35, BLOCK, k='block'),
    street('mid', -98.4, -101.6, -3.4, 1.8, [130, 172, 186], k='gate'),
    street('mid', -102, -122, -3.4, 1.35, BLOCK, k='block'),
    beside('app', edge(-64, 180), edge(-73, 176), -4.8, 1.4, [212, 82, 36], sg='netw'),
    beside('south', 14, 30, 3.8, 1.3, [208, 160, 134], k='brick'),
    beside('south', 40, 58, -3.8, 1.15, [196, 172, 146]),
    beside('main', 600, 645, -5.2, 0.7, [206, 200, 188]),
    dict(p=[(-89.2, 137), (-88.4, 118), (-86.2, 100)], h=1.5, c=[226, 214, 196]),
    dict(p=[(-132.8, 157.7), (-139, 155.8)], h=1.5, c=[246, 218, 128]),
    dict(p=[(-139, 155.8), (-147, 153.2)], h=1.2, c=[206, 200, 188]),
    dict(p=[(-125.2, 160), (-114.6, 157)], h=1.5, c=[246, 218, 128]),
    dict(p=[(-109.6, 156.8), (-103.5, 160.4)], h=1.5, c=[222, 182, 150]),
    dict(p=[(-103.5, 160.4), (-97, 165)], h=1.7, c=[186, 182, 172]),
    dict(p=[apx_ for apx_ in [tuple(q) for q in shifted(apx, 326, 452, 5.4).simplify(0.4).coords]], h=1.5, c=POSTS, k='posts'),
    dict(p=[(-566, -136), (-572, -176), (-556, -226), (-512, -212), (-452, -160)], h=1.3, c=[206, 160, 128]),
    dict(p=[(-526, -136), (-524, -206)], h=1.3, c=[206, 160, 128]),
]
# a wall always stops short of a road
cut = []
for w in WALLS:
    g = LineString(w['p']).difference(unary_union([RL[r['id']].buffer(r['w'] / 2 + 1.5) for r in R]))
    for q in g.geoms if g.geom_type == 'MultiLineString' else [g]:
        if q.length > (2 if 'k' in w else 4):
            cut.append({**w, 'p': [[round(a, 1), round(b, 1)] for a, b in q.coords]})
WALLS = cut
OCC += [LineString(w['p']).buffer(0.7) for w in WALLS]
BAVAL = unary_union(
    [
        Polygon([(-87.5, 137), (-70, 145), (-65, 106), (-84.4, 102)]),  # thick baval behind the wall on the square's east side
        sub(apx, 312, 384).buffer(26, single_sided=True, cap_style=2),  # and both sides of the village road before the first houses
        sub(apx, 336, 356).buffer(-18, single_sided=True, cap_style=2),
        Polygon([(-82.6, 5), (-84.6, -15), (-97, -15), (-97, 5)]),  # behind the block wall south of Vijay store
        Polygon([(-63, 22), (-50, 18), (-44, 24), (-48, 36), (-62, 34)]),  # and on the open ground across the street
        Polygon([(12, -78), (30, -78), (30, -104), (14, -104)]),
    ]
)
OCC.append(BAVAL)
# open plots along the main street and the first part of East street: no houses stand there
PLOTS = [
    Polygon([(-91, 60), (-88, 46), (-81.6, 25), (-98, 25), (-100, 42)]),
    Polygon([(-83, 66), (-79, 46), (-73.5, 25), (-73, 3), (-47, 3), (-47, 40), (-58, 56), (-70, 67)]),
    Polygon([(-75, -9), (-77.5, -47), (-55, -47), (-49, -12)]),
    Polygon([(-44, -3), (-6, -8), (-6, 12), (-44, 16)]),
    Polygon([(-44, -13), (-5, -18), (-5, -44), (-44, -40)]),
    Polygon([(2.5, -80), (14, -80), (14, -105), (0, -105)]),
    Polygon([(-7, -86), (-26, -86), (-30, -122), (-12, -122)]),
    Polygon([(-85.5, 60), (-88, 95), (-100, 95), (-116, 78), (-98, 68)]),  # the corner itself
]
OCC += PLOTS
REEDS = sub(apx, edge(114, 271), edge(76, 252)).buffer(-15, single_sided=True, cap_style=2)
OCC.append(REEDS)
HERD = [
    ('cow', -134, 151),
    ('cow', -137, 153),
    ('cow', -139, 149),
    ('cow', -141, 152),
    ('cow', -136, 147.5),
    ('buffalo', -120, 151),
    ('buffalo', -114, 109),
    ('cow', -101.5, 141),
    ('buffalo', -103, 100),
    ('cow', -116, 104),
    ('buffalo', -70.8, 20.5),
    ('cow', -8, -90),
]
yard = Polygon([(-566, -140), (-530, -140), (-530, -206), (-552, -218), (-566, -180)]).buffer(-5)
while len(HERD) < 26:
    q = Point(rng.uniform(-566, -530), rng.uniform(-218, -140))
    if yard.contains(q):
        HERD.append((str(rng.choice(['cow', 'buffalo'], p=[0.7, 0.3])), round(q.x, 1), round(q.y, 1)))
ps = LineString(TALAV.buffer(-2.5).exterior.coords)
for q in ((-262, 20), (-256, 30), (-270, 10), (-300, -20), (-306, -26), (-250, 48)):
    p = ps.interpolate(ps.project(Point(q)))
    HERD.append(('buffalo', round(p.x, 1), round(p.y, 1)))
# ordinary houses, both sides of every lane, two rows deep
kinds = dict(
    pucca=(0.40, (8.5, 12.5), (8.5, 11.5)),
    tall=(0.13, (8.5, 11.0), (9.5, 12.0)),
    tiled=(0.30, (9.0, 14.0), (6.2, 7.4)),
    shed=(0.13, (7.0, 12.0), (4.5, 6.0)),
)
nm = list(kinds)
pw = np.array([kinds[k][0] for k in nm])
pw /= pw.sum()
SPARSE = dict(patel=0.35, sw=0.4, north=0.6, app=0.65)  # share of plots built on
YES = core.buffer(6).union(box(-320, -170, -200, -90))  # no houses stand along the other roads
for rid in ('app', 'bazaar', 'south', 'gali', 'in1', 'in2', 'east', 'mid', 'north', 'patel', 'sw'):
    l = RL[rid]
    k = [r['k'] for r in R if r['id'] == rid][0]
    h = HW[k]
    s0 = 300 if rid == 'app' else 0
    lim = 330 if rid == 'south' else l.length
    chance = SPARSE.get(rid, 1)
    for sd in (1, -1):
        for row in (0, 1):
            s = s0 + rng.uniform(4, 9)
            while s < lim - 4:
                t = nm[rng.choice(4, p=pw)] if row == 0 else ('shed' if rng.random() < 0.38 else nm[rng.choice(4, p=pw)])
                w = rng.uniform(*kinds[t][1])
                d = rng.uniform(*kinds[t][2])
                p = l.interpolate(s + w / 2)
                a = l.interpolate(min(s + w / 2 + 2, l.length))
                b = l.interpolate(max(s + w / 2 - 2, 0))
                tx, ty = a.x - b.x, a.y - b.y
                n = math.hypot(tx, ty) + 1e-9
                nx, ny = -ty / n * sd, tx / n * sd
                sb = rng.uniform(0.9, 3.2) if row == 0 else rng.uniform(14, 19)
                X, Y = p.x + nx * (h + sb + d / 2), p.y + ny * (h + sb + d / 2)
                ry = face(-nx, -ny) + rng.normal() * 0.03
                if rng.random() < chance and YES.contains(Point(X, Y)) and put(t, X, Y, ry, w, d):
                    s += w + rng.choice([0.8, 1.5, 2.5, 6.0, 10.0], p=[0.3, 0.25, 0.2, 0.15, 0.1])
                else:
                    s += 3
for b in B:  # by the water tank the houses are low
    if b['t'] == 'tall' and -182 < b['x'] < -136 and 118 < b['y'] < 162:
        b['t'] = 'pucca'
print('buildings', len(B), {t: sum(b['t'] == t for b in B) for t in set(b['t'] for b in B)})
# ---- fields -----------------------------------------------------------
occ = unary_union([o.buffer(1) for o in OCC])
TH = unary_union([g.buffer(0) for g in THK]).difference(unary_union([core.buffer(-14), WALL.buffer(3), occ.buffer(2)]))
solid = unary_union(
    [
        allroad.buffer(2.5),
        core.buffer(3),
        canalz.buffer(3),
        WALL.buffer(9),
        ISLE,
        SAND,
        TH,
        box(hx - 24, hy - 13, hx + 28, hy + 22),
    ]
)
free = BX.difference(solid).difference(occ.buffer(3))
P = []


def split(g, area):
    g = g.buffer(0)
    if g.is_empty:
        return
    if g.geom_type != 'Polygon':
        [split(q, area) for q in g.geoms if q.geom_type == 'Polygon' and q.area > 500]
        return
    r = g.minimum_rotated_rectangle
    c = np.array(r.exterior.coords)[:4]
    e = [c[1] - c[0], c[2] - c[1]]
    l = [np.hypot(*q) for q in e]
    i = int(np.argmax(l))
    if g.area < area * rng.uniform(0.75, 1.5) and max(l) < 230 or g.area < 2200:
        P.append((g, math.atan2(e[i][1], e[i][0])))
        return
    t = rng.uniform(0.40, 0.60)
    u = e[i] / l[i]
    v = np.array([-u[1], u[0]])
    o = c[0] + e[i] * t
    w = v * 1.0 + u * rng.normal() * 0.10
    ln = LineString([o - w * 4000, o + w * 4000]).buffer(0.05)
    [split(q, area) for q in (g.difference(ln).geoms if g.difference(ln).geom_type != 'Polygon' else [g.difference(ln)])]


split(free, 9500)
CR = ['castor', 'mustard', 'cumin', 'wheat', 'rajko', 'fallow', 'scrub', 'orchard']
cp = np.array([0.25, 0.20, 0.18, 0.15, 0.05, 0.09, 0.04, 0.04])
FD = []
for g, a in P:
    q = g.buffer(-2.0).simplify(0.6)
    q = max(q.geoms, key=lambda z: z.area) if q.geom_type == 'MultiPolygon' else q
    if q.is_empty or q.area < 900:
        continue
    if q.interiors:
        q = Polygon(q.exterior)
    dv = Point(-90, -10).distance(q.centroid)
    pr = cp.copy()
    if dv < 420:
        pr[0] *= 0.6
        pr[4] *= 2.5
        pr[1] *= 1.3
    rr = min(RL['main'].distance(q), RL['app'].distance(q))
    if rr < 25:
        pr[1] *= 1.6
    if canalz.distance(q) < 60:
        pr[3] *= 1.6
        pr[4] *= 1.4
    comp = 4 * math.pi * q.area / q.length**2
    if comp < 0.28:
        pr[:] = 0
        pr[6] = 0.7
        pr[5] = 0.3
    FD.append((int(rng.choice(8, p=pr / pr.sum())), q, a))
for g in TH.geoms if TH.geom_type == 'MultiPolygon' else [TH]:
    q = Polygon(g.exterior).simplify(1.0) if g.area > 300 else None
    if q is not None:
        FD.append((6, q, 0.0))
# open land seen beside the roads: bare fields along the outer East street and by the Nagla road, dry grass north of Patelvas road
bare = [sub(RL['east'], 200, RL['east'].length), shifted(RL['main'], 2140, 2350, -12)]
dry = [sub(RL['patel'], 5, 150), sub(RL['bapu'], 0, 30), shifted(RL['west'], 158, 205, -4)]
FD = [(c if c == 6 else 5 if min(q.distance(z) for z in bare) < 11 else 6 if min(q.distance(z) for z in dry) < 11 else c, q, a) for c, q, a in FD]
print('fields', len(FD), {CR[k]: sum(f[0] == k for f in FD) for k in range(8)})
# ---- trees and bushes -------------------------------------------------
TR = []
BU = []
# no guessed trees or bushes in front of the places drawn from pictures
SEEN = (
    'vijay',
    'panchayat',
    'dairy',
    'genset',
    'garage',
    'purano',
    'kutir',
    'huti',
    'mandap',
    'chai',
    'haveli',
    'pilu',
    'sikotar',
    'goga',
    'dehri',
    'school',
    'parlour',
)
FRONT = []
for b in B:
    if b['t'] in SEEN:
        c_, s_ = math.cos(b['r']), math.sin(b['r'])
        FRONT.append(
            Polygon(
                [
                    (b['x'] + c_ * lx + s_ * lz, b['y'] + s_ * lx - c_ * lz)
                    for lx, lz in ((-b['w'] / 2 - 1.5, 0), (b['w'] / 2 + 1.5, 0), (b['w'] / 2 + 1.5, b['d'] / 2 + 9), (-b['w'] / 2 - 1.5, b['d'] / 2 + 9))
                ]
            )
        )
keep = prep(unary_union([allroad.buffer(1.6), occ, WALL.buffer(1.5), canalz.buffer(-1), SAND.buffer(-8), *FRONT]))
from collections import defaultdict

grid = defaultdict(list)


def tree(sp, x, y, s, mind=5.0, force=False):
    if not force and (keep.contains(Point(x, y)) or not BX.contains(Point(x, y))):
        return False
    k = (int(x // 12), int(y // 12))
    if not force:
        for i in (-1, 0, 1):
            for j_ in (-1, 0, 1):
                for a, b in grid[(k[0] + i, k[1] + j_)]:
                    if (a - x) ** 2 + (b - y) ** 2 < mind * mind:
                        return False
    grid[k].append((x, y))
    TR.append((sp, x, y, s, rng.random()))
    return True


tree(3, *BAN, 1.27, force=True)
loc = lambda b, lx, lz: (
    b['x'] + math.cos(b['r']) * lx + math.sin(b['r']) * lz,
    b['y'] + math.sin(b['r']) * lx - math.cos(b['r']) * lz,
)
for gx in [b for b in B if b['t'] == 'temple']:
    tree(0, *loc(gx, -7.2, -6), 1.0, force=True)
for q, a, b_, z in ((1, -345, 318, 0.9), (2, -318, 322, 0.9), (0, -352, 286, 1.0), (1, -331, 276, 0.8), (0, -304, 328, 0.8), (2, -356, 302, 0.8)):
    tree(q, a, b_, z, force=True)
sy = [b for b in B if b['t'] == 'dehri'][0]
gm = [b for b in B if b['t'] == 'goga'][0]  # bare earth from the road to the Goga Maharaj temple
GY = Polygon([loc(gm, -9.5, -7.5), loc(gm, 9.5, -7.5), loc(gm, 8, 9), loc(gm, 5, 19), loc(gm, -3, 19), loc(gm, -8, 9)])
tree(1, *loc(sy, -1.6, 1.2), 0.95, force=True)
tree(1, 279, 352.5, 0.8, force=True)  # beside the pan parlour
for q, a, b_, z in (
    (1, -114, 170, 1.5),
    (2, -121, 181, 0.9),
    (0, -143, 170, 0.8),
    (1, -156, 174, 0.8),
    (0, -124, 196, 0.85),
    (2, -166, 193, 0.8),
    (1, -137, 206, 0.9),
    (1, -162, 218, 1.0),
    (0, -139, 217, 0.9),
):
    tree(q, a, b_, z, force=True)  # the garden behind the pink gate
for q, a, b_, z in (
    (1, -90, 40, 1.1),
    (0, -93, 33, 0.7),
    (1, -92.6, 61, 1.25),
    (0, -66, 36, 0.85),
    (1, -94, 9.5, 1.15),
    (2, -90, -13.5, 1.5),
    (0, -72, 57, 0.7),
    (1, -23, 1.5, 1.45),
    (1, -36, -22, 1.05),
    (0, -62, -28, 0.8),
    (0, -60, -40, 0.7),
    (1, -132, 60, 1.35),
    (1, -170.5, 62, 1.5),
    (1, -20, -96, 1.2),
    (0, -12, -116, 0.7),
    (0, -78.6, 88.8, 0.8),
    (2, -114, 97, 0.7),
):
    tree(q, a, b_, z, force=True)  # single trees along the streets
sc = [b for b in B if b['t'] == 'school'][0]
[tree(1, *loc(sc, a, b_), 0.8 + 0.2 * rng.random(), force=True) for a, b_ in ((17.2, 1), (-16.5, -6.5), (8, -14), (-13, 17.5))]
tree(1, *loc(sc, -16.6, -9.5), 1.3, force=True)  # the big tree over the south wall
tree(2, *loc(sc, 17.2, 17.2), 0.95, force=True)  # the drooping tree beside the school gate
tree(0, *loc(sc, 3.4, 17.8), 0.5, force=True)
tree(0, *loc(sc, -16, 9.5), 0.42, force=True)
sm = [b for b in B if b['t'] == 'samadhi'][0]
[tree(1, *loc(sm, a, b_), 0.85, force=True) for a, b_ in ((-7, -3), (7.5, -2))]
dh = [b for b in B if b['t'] == 'dhaba'][0]
[tree(1, *loc(dh, a, b_), z, force=True) for a, b_, z in ((-8.5, 1, 1.0), (4, -5.5, 1.15), (9.5, -1, 0.85))]
hm = [b for b in B if b['t'] == 'home'][0]
[tree(q, hm['x'] + a, hm['y'] + b_, z, force=True) for q, a, b_, z in ((1, -13.5, 5, 0.72), (2, -15, -5, 0.9), (1, 16.5, 13, 0.95))]
for g in TH.geoms if TH.geom_type == 'MultiPolygon' else [TH]:  # thickets
    x0, y0, x1, y1 = g.bounds
    pg = prep(g)
    for gx_ in np.arange(x0, x1, 7.6):
        for gy_ in np.arange(y0, y1, 7.6):
            x, y = gx_ + rng.uniform(0, 7.6), gy_ + rng.uniform(0, 7.6)
            if pg.contains(Point(x, y)):
                tree(0, x, y, rng.uniform(0.42, 0.82), 4.4)
    for _ in range(int(g.area / 17)):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        if pg.contains(Point(x, y)) and not keep.contains(Point(x, y)):
            BU.append((int(rng.integers(4)), x, y, rng.uniform(0.7, 1.35), rng.random()))
pg = prep(BAVAL.difference(unary_union([allroad.buffer(1.6)] + [LineString(w['p']).buffer(1.2) for w in WALLS])))
for g in BAVAL.geoms:
    x0, y0, x1, y1 = g.bounds
    for _ in range(int((x1 - x0) * (y1 - y0) / 4.5)):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        if pg.contains(Point(x, y)):
            BU.append((int(rng.choice([0, 1], p=[0.7, 0.3])), x, y, rng.uniform(0.7, 1.3), rng.random()))
            if rng.random() < 0.14:
                tree(0, x, y, rng.uniform(0.45, 0.75), 4.4, force=True)
for rid, a, b in (('app', 13, 372), ('main', 985, 1095)):  # the thicket comes right up to the road
    l = RL[rid]
    for sd in (1, -1):
        for off, z0, z1, gap in ((5.9, 0.5, 0.75, 1.7), (8.4, 0.75, 1.05, 2.1), (11.6, 0.9, 1.25, 2.8)):
            s = a
            while s < min(b, l.length - 2):
                p, q = l.interpolate(s), l.interpolate(s + 1)
                d = (off + rng.normal() * 0.45) * sd
                x, y = p.x - (q.y - p.y) * d, p.y + (q.x - p.x) * d
                if not keep.contains(Point(x, y)) and not (rid == 'app' and s > 358 and sd < 0):
                    BU.append((int(rng.choice([0, 1], p=[0.7, 0.3])), x, y, rng.uniform(z0, z1), rng.random()))
                s += gap * rng.uniform(0.6, 1.4)
# baval on both sides of the Nagla road, the Bhajanpuri road and south of Patelvas road
near_ = prep(unary_union([RL[r['id']].buffer(r['w'] / 2 + 2.2) for r in R] + [occ, WALL.buffer(1.5), canalz.buffer(-1)]))
for rid, a, b, sides in (
    ('main', 72, 985, (1, -1)),
    ('main', 1100, 1150, (1,)),
    ('main', 1150, 2140, (1, -1)),
    ('main', 2140, 2350, (1,)),
    ('main', 2350, 2800, (1, -1)),
    ('west', 24, 142, (1, -1)),
    ('west', 175, 215, (1,)),
    ('west', 215, 300, (1, -1)),
    ('west', 300, 380, (1,)),
    ('west', 380, 800, (1, -1)),
    ('patel', 12, 268, (1,)),
):
    l = RL[rid]
    w = [r['w'] for r in R if r['id'] == rid][0] / 2
    for sd in sides:
        for off, z0, z1, gap in ((3.4, 0.55, 0.85, 2.2), (6.0, 0.85, 1.2, 2.7), (9.4, 1.0, 1.35, 3.6)):
            s = a
            while s < min(b, l.length - 2):
                p, q = l.interpolate(s), l.interpolate(s + 1)
                d = (w + off + rng.normal() * 0.5) * sd
                x, y = p.x - (q.y - p.y) * d, p.y + (q.x - p.x) * d
                if not near_.contains(Point(x, y)) and BX.contains(Point(x, y)):
                    if off > 5 and rng.random() < 0.13:
                        tree(0, x, y, rng.uniform(0.5, 0.85), 5.0)
                    BU.append((int(rng.choice([0, 1], p=[0.7, 0.3])), x, y, rng.uniform(z0, z1), rng.random()))
                s += gap * rng.uniform(0.6, 1.4)
for _ in range(330):  # reeds and grass between the parapet and the water
    x, y = rng.uniform(70, 120), rng.uniform(245, 300)
    if REEDS.contains(Point(x, y)) and WALL.distance(Point(x, y)) > 0.5 and apx.distance(Point(x, y)) > 5.4:
        BU.append((2 + int(rng.integers(2)), x, y, rng.uniform(0.3, 0.55), rng.random()))
for _ in range(150):  # low shrubs on the dry land north of Patelvas road
    p, d = RL['patel'].interpolate(rng.uniform(4, 150)), rng.uniform(5.5, 48)
    if not keep.contains(Point(p.x, p.y + d)):
        BU.append((int(rng.integers(4)), p.x, p.y + d, rng.uniform(0.25, 0.6), rng.random()))
for sd, a, b in ((0.35, sj - 900, sj - 22), (-0.35, sj + 22, sj + 900)):  # small dry shrubs in the middle of the highway
    s = a
    while s < b:
        if not any(p - 6 < s < q + 6 for p, q in BY['nh']['br']):
            p = nl.interpolate(s)
            BU.append((2 + int(rng.integers(2)), p.x, p.y + sd * rng.random(), rng.uniform(0.18, 0.4), rng.random()))
        s += rng.uniform(5, 16)
gard = prep(SHIV.difference(unary_union([RL['shiv'].buffer(3.6), box(-159, 178, -135, 222), box(-147, 140, -104, 163)])))
for _ in range(260):
    x, y = rng.uniform(-172, -104), rng.uniform(155, 222)
    if gard.contains(Point(x, y)):
        BU.append((int(rng.choice([0, 1, 2], p=[0.5, 0.3, 0.2])), x, y, rng.uniform(0.35, 0.8), rng.random()))
for l, c in zip(CL, CANALS):  # rows of trees outside the canal banks
    for sd in (1, -1):
        for d in (18, 26, 34) if c['id'] == 'main' else (17,):
            s = 6.0
            while s < l.length - 2:
                p, q = l.interpolate(s), l.interpolate(s + 1)
                dd = (c['hw'] + d + rng.normal() * 2) * sd
                tree(rng.choice([0, 1, 2], p=[0.7, 0.12, 0.18]), p.x - (q.y - p.y) * dd, p.y + (q.x - p.x) * dd, rng.uniform(0.55, 1.0), 6)
                s += rng.uniform(9, 20)
for c_, q, a in FD:  # field edges
    if c_ == 6 and q.area > 12000:
        continue
    l = q.exterior
    s = rng.uniform(0, 20)
    while s < l.length:
        p = l.interpolate(s)
        r0 = rng.random()
        near = canalz.distance(p) < 40
        if r0 < 0.40:
            tree(
                rng.choice([0, 1, 2], p=[0.52, 0.26, 0.22]),
                p.x + rng.normal() * 0.8,
                p.y + rng.normal() * 0.8,
                rng.uniform(0.62, 1.12),
                7,
            )
        elif r0 < 0.86 and not keep.contains(p):
            BU.append(
                (
                    int(rng.integers(4)),
                    p.x + rng.normal() * 0.7,
                    p.y + rng.normal() * 0.7,
                    rng.uniform(0.55, 1.1),
                    rng.random(),
                )
            )
        s += rng.exponential(17) + 4
for rid, sp, d in (
    ('nh', 26, 16),
    ('app', 15, 5.6),
    ('farm', 26, 5.0),
    ('southtrk', 24, 5.0),
    ('pondtrk', 26, 5.2),
):
    l = RL[rid]
    s = 8
    while s < l.length:
        for sd in (1, -1):
            if rng.random() < 0.62:
                p = l.interpolate(s + rng.uniform(-5, 5))
                q = l.interpolate(min(s + 3, l.length))
                n = math.hypot(q.x - p.x, q.y - p.y) + 1e-6
                dd = d + rng.uniform(0, 3)
                x, y = p.x - (q.y - p.y) / n * dd * sd, p.y + (q.x - p.x) / n * dd * sd
                if rng.random() < 0.62:
                    tree(rng.choice([0, 1, 2], p=[0.45, 0.33, 0.22]), x, y, rng.uniform(0.7, 1.15), 8)
                elif not keep.contains(Point(x, y)):
                    BU.append((int(rng.integers(4)), x, y, rng.uniform(0.6, 1.2), rng.random()))
        s += sp * rng.uniform(0.6, 1.4)
x0, y0, x1, y1 = core.bounds
for _ in range(900):  # trees between the houses
    x, y = rng.uniform(x0 - 15, x1 + 15), rng.uniform(y0 - 15, y1 + 15)
    if core.buffer(16).contains(Point(x, y)):
        tree(rng.choice([1, 2, 0], p=[0.55, 0.25, 0.20]), x, y, rng.uniform(0.55, 1.0), 11)
for _ in range(1500):
    a = rng.random() * 6.28
    ring = (TALAV, OUTER, SECOND, SMALL)[int(rng.integers(4))].exterior
    p = ring.interpolate(rng.random() * ring.length)
    x, y = p.x + rng.normal() * 5 + 4 * math.cos(a), p.y + rng.normal() * 5 + 4 * math.sin(a)
    if not keep.contains(Point(x, y)) and rng.random() < 0.3:
        BU.append((int(rng.integers(4)), x, y, rng.uniform(0.5, 0.9), rng.random()))
print('trees', len(TR), 'bushes', len(BU))
# ---- thorn hedges by the roads, compound walls, poles -----------------
HG = []
for c_, q, a in FD:
    if c_ == 6 or rng.random() > 0.62:
        continue
    for rid in ('farm', 'southtrk'):
        l = q.exterior.intersection(RL[rid].buffer(19))
        for g in [l] if l.geom_type == 'LineString' else [z for z in getattr(l, 'geoms', []) if z.geom_type == 'LineString']:
            if g.length > 14:
                HG.append([list(map(lambda v: round(v, 1), z)) for z in g.simplify(0.8).coords])
PO = []


def poles(rid, step, d, sd, s0, s1, kind):
    l = RL[rid]
    s = s0
    o = []
    while s < min(s1, l.length):
        p = l.interpolate(s)
        q = l.interpolate(min(s + 2, l.length))
        n = math.hypot(q.x - p.x, q.y - p.y) + 1e-6
        x, y = p.x - (q.y - p.y) / n * d * sd, p.y + (q.x - p.x) / n * d * sd
        o.append([round(x, 1), round(y, 1), round(face((q.x - p.x) / n, (q.y - p.y) / n), 3)])
        s += step
    PO.append(dict(k=kind, p=o))


poles('main', 46, 6.4, 1, 20, 2600, 0)
poles('app', 36, 4.6, -1, 14, 640, 1)
poles('bazaar', 30, 3.3, 1, 12, 400, 1)
poles('west', 38, 4.4, 1, 10, 330, 1)
poles('farm', 40, 4.4, 1, 16, 260, 1)
poles('south', 32, 3.2, -1, 14, 330, 1)
poles('east', 32, 3.2, 1, 14, 300, 1)
poles('patel', 36, 3.4, 1, 10, 280, 1)
poles('nh', 52, 15, 1, 30, 1700, 0)
for a_, b_ in ((sj - 700, sj - 20), (sj + 24, sj + 900)):
    poles('nh', 38, 0, 1, a_, b_, 3)  # street lights in the middle of the highway
# concrete fence posts beside the open fields
poles('east', 4, 4.6, 1, 200, RL['east'].length - 6, 2)
poles('east', 4, 4.6, -1, 200, RL['east'].length - 6, 2)
poles('main', 4, 6.6, -1, 2144, 2346, 2)
# ---- the lane opposite Vijay store, and the yard of the Chamunda temple ---
# By eye, from the pictures Vipul gave on 26 December 2026. It comes last and has its own random
# numbers, so nothing else in the village moves when you change something here.
r2 = np.random.default_rng(26)
er = [r for r in R if r['id'] == 'east'][0]
old_ = er['p'][er['p'][:, 0] > -13]
er['p'] = np.vstack([smooth([(-76.7, 12.6), (-65, 10.4), (-55, 4), (-46, -1.6), (-37, -5.3), (-27, -8.6), (-18, -11.4), tuple(old_[0][:2])], 4)[:-1], old_])
RL['east'] = LineString(er['p'][:, :2])
GA, GB = (-38.6, -8.6), (-41.3, -12.1)  # the two posts of the yard's gate
IRON_, MUD_, GREY = [172, 162, 168], [186, 158, 136], [186, 176, 168]
ln_ = RL['east']
on_ = lambda x: min(np.arange(0, 90, 0.25), key=lambda q: abs(ln_.interpolate(q).x - x))
ROUND = [(-9.2, -16.7), (-6.2, -18), (-4.3, -20.6), (-3.5, -24)]  # the wall goes round the corner into the next lane
north_ = [GA] + [q for q in shifted(ln_, on_(-36.4), on_(-12.5), -3.5).coords] + ROUND + [(-3.5, -43.5)]
YARD = Polygon(north_ + [(-46.5, -43.5), (-46, -32), (-43.4, -20), GB])
OPENG = Polygon(
    [(-73, 26), (-72.6, 14), (-65, 8), (-56, 1), (-47, -5), (-42, -8), (-43, -14), (-46, -18), (-52, -19), (-62, -15), (-74, -13), (-75, 6)]
)  # sand between the street, the lane and the yard
NPLOT = Polygon([(-72.8, 25), (-71.5, 14.5), (-64, 13), (-57, 8.6), (-46.5, 2), (-46, 12), (-56, 21)])  # and north of the lane
AREA = unary_union(
    [
        YARD.buffer(1.2),
        OPENG,
        NPLOT,
        ln_.intersection(box(-78, -20, -13, 20)).buffer(5.5),
        Polygon([(-72, 26), (-62, 36), (-40, 36), (-36, 6), (-12, 3), (-12, -9), (-46, 2)]),
    ]
)
gone = lambda x, y: AREA.contains(Point(x, y))
WALLS = [w for w in WALLS if not all(-73 < a < -3 and -17.5 < b < 3.2 for a, b in w['p'])]
B = [b for b in B if not (b['t'] in kinds and foot(b['x'], b['y'], b['w'], b['d'], b['r']).intersects(AREA))]
TR = [t for t in TR if not gone(t[1], t[2])]
BU = [t for t in BU if not gone(t[1], t[2])]
dots = lambda q: [[round(float(a), 1), round(float(b), 1)] for a, b in q]
line_ = lambda a, b, d: dots(shifted(ln_, on_(a), on_(b), d).simplify(0.12).coords)
up_ = lambda a, b: line_(a, b, 3.5)  # the north side of the lane; its pieces share their ends, so that no gap is left
POST, GATE = up_(-59.2, -45.2)[0], [up_(-39.6, -35.4)[i] for i in (0, -1)]
END_ = up_(-23.6, -12.6)
WALLS += [
    dict(p=dots(LineString(north_).simplify(0.12).coords), h=1.5, c=IRON_, k='iron'),
    dict(p=dots([GB, (-43.4, -20), (-46, -32), (-46.5, -43.5)]), h=1.5, c=IRON_, k='iron'),
    dict(p=dots([(-46.5, -43.5), (-26, -43.8), (-3.5, -43.5)]), h=1.9, c=GREY, k='old'),
    dict(p=up_(-59.2, -40.2)[:-1] + [GATE[0]], h=1.15, c=MUD_, k='mud'),
    dict(p=GATE, h=1.7, c=[150, 78, 50], k='bars'),
    dict(p=[GATE[1]] + up_(-34.8, -24)[1:-1] + [END_[0]], h=1.3, c=MUD_, k='mud'),
    dict(p=END_, h=1.35, c=IRON_, k='rough'),
    dict(p=[END_[-1]] + dots([(-10.6, -4), (-10.4, 6)]), h=1.35, c=IRON_, k='rough'),
]


def thing(t, x, y, r, w, d, **k):
    B.append(dict(t=t, x=x, y=y, r=round(r, 4), w=w, d=d, s=int(r2.integers(1, 99999)), **k))


thing('chamunda', -39.4, -30, face(1, 0.04), 8.4, 6.6)
place('chamunda', 'Chamunda Mataji temple', 'ચામુંડા માતાજી મંદિર', -39.4, -30)
thing('dwar', round((GA[0] + GB[0]) / 2, 2), round((GA[1] + GB[1]) / 2, 2), face(GB[1] - GA[1], GA[0] - GB[0]), 5.1, 0.6)
for x, y, fx, fy in ((-34.4, -25.4, 0.1, 1), (-31.4, -22.4, -1, 0.15), (-37.0, -24.2, 0.8, 0.6)):  # benches under the tree
    thing('bench', x, y, face(fx, fy), 1.7, 0.6)
thing('kothar', -50, -16.4, face(0.22, 1), 4.8, 3.4)  # shed with a tin roof beside the gate
q_ = up_(-59.2, -45.2)[1]
thing('thambh', *POST, face(POST[0] - q_[0], POST[1] - q_[1]), 0.66, 0.66)  # the old tiled post where the lane begins
thing('kanta', -68.6, 23.6, 0.5, 6.4, 3.2)  # heap of cut thorn branches at the end of the wall
for x, y, r, w, d, c in (
    (-55.2, -6.0, -0.5, 9.0, 4.4, 0),
    (-60.6, -3.4, 0.3, 2.8, 2.4, 1),
    (-50.2, -8.8, -0.5, 5.6, 3.4, 2),
    (-64.0, -8.8, 0.1, 6.4, 3.6, 0),
    (-66.6, -25.8, 0.2, 7.0, 4.4, 1),
    (-60.6, -23.4, 0.9, 5.0, 3.6, 1),
    (-17, -41.4, 0.1, 5.4, 2.6, 2),
    (-58, 18.4, 0.4, 5.0, 2.6, 0),
):  # heaps of earth, dung and rubble
    thing('dhag', x, y, r, w, d, c=c)
for b in B:  # the houses behind the yard: one white, one of bare cement
    if b['t'] == 'tall' and abs(b['x'] + 23.3) < 1 and abs(b['y'] + 50.1) < 1:
        b['pw'] = [240, 238, 234]
    if b['t'] == 'pucca' and abs(b['x'] + 9.2) < 1 and abs(b['y'] + 52.8) < 1:
        b['pw'] = [190, 182, 178]
# trees: the big one with the benches, two beside the lane, and thorn bushes round the open ground
for q, a, b_, z in (
    (1, -34.6, -21.4, 1.2),
    (2, -30.2, -3.0, 1.6),
    (1, -20.5, -3.6, 1.35),
    (0, -59.5, -9.6, 0.95),
    (0, -54.6, -11.4, 0.7),
    (0, -65.5, 29.5, 0.95),
    (0, -49.5, 15.5, 0.85),
    (1, -26, -38.6, 0.5),
):
    TR.append((q, a, b_, z, r2.random()))
THORN = unary_union(
    [
        Polygon([(-72, 28), (-62, 24), (-54, 20), (-48, 14), (-46.5, 7), (-45.6, 4.4), (-43, 5), (-41.5, 11), (-42.5, 22), (-50, 32), (-71, 35)]),
        Polygon([(-67.5, -10.5), (-62, -5.6), (-56.5, -8.4), (-52.6, -11), (-53.4, -14.6), (-60, -14.2)]),
    ]
)
bare_ = unary_union(
    [foot(b['x'], b['y'], b['w'], b['d'], b['r'], 0.1) for b in B if b['t'] in ('thambh', 'kanta', 'kothar', 'dhag', 'huti')]
    + [ln_.buffer(4.3)]
    + [LineString(w['p']).buffer(0.5) for w in WALLS]
)
for g in THORN.geoms:
    x0, y0, x1, y1 = g.bounds
    for _ in range(int((x1 - x0) * (y1 - y0) / 3.4)):
        x, y = r2.uniform(x0, x1), r2.uniform(y0, y1)
        if g.contains(Point(x, y)) and not bare_.contains(Point(x, y)):
            BU.append((int(r2.choice([0, 1], p=[0.7, 0.3])), x, y, r2.uniform(0.7, 1.35), r2.random()))
            if r2.random() < 0.1:
                TR.append((0, x, y, r2.uniform(0.45, 0.7), r2.random()))
HERD += [('cow', -61.8, 2.2), ('buffalo', -36.5, 1.6), ('buffalo', -33.4, 3.4), ('cow', -39, 5.2), ('buffalo', -19, 0.8)]
i_ = [i for i, run in enumerate(PO) if any(abs(q[0] - 100) < 30 and abs(q[1]) < 12 for q in run['p']) and run['k'] == 1][0]
PO[i_]['p'] = [[-69.6, 14.4, round(face(0.8, -0.6), 3)], [-39.4, -7.5, round(face(0.93, -0.36), 3)], [-10.4, -8.6, round(face(0.98, -0.1), 3)]] + [
    q for q in PO[i_]['p'] if q[0] > 5
]
TROD = [YARD, OPENG, NPLOT]  # sand full of footprints, with litter
# ---- the sandy road to Vipul's house, and the farms along it ----------------
# By eye, from the two places Vipul marked on 26 December 2026, the satellite picture and Street View
# (February 2024): rounded and simplified. Last block again, with its own random numbers. It replaces the
# old farm track, takes "My house" to where it really stands, and adds land on the west side for it.
r3 = rng = np.random.default_rng(1817)
WEST = -2125
BX = box(WEST, *EXT[1:])
B = [b for b in B if b['t'] != 'home']
PL = [p for p in PL if p['id'] != 'home']
HO, HR = (-1803.0, 326.0), -0.2356  # the middle of the yard, and how the house is turned
hl = lambda x, z: (
    HO[0] + math.cos(HR) * x + math.sin(HR) * z,
    HO[1] + math.sin(HR) * x - math.cos(HR) * z,
)  # x along the house to the east, z towards the road
RQ, RU, RN_ = (-1812.0, 308.5), (0.9135, -0.4067), (0.4067, 0.9135)
rl = lambda a, b: (RQ[0] + a * RU[0] + b * RN_[0], RQ[1] + a * RU[1] + b * RN_[1])  # a along the road past the house to the east, b away from it to the north
fr = [r for r in R if r['id'] == 'farm'][0]
fr.update(
    w=3.4,
    en='Sandy road to my house',
    gu='ઘરનો રેતાળ રસ્તો',
    p=smooth(
        [
            (-385, -97),
            (-400, -78),
            (-430, -52),
            (-462, -14),
            (-512, 22),
            (-580, 45),
            (-645, 72),
            (-695, 86),
            (-745, 98),
            (-795, 100),
            (-855, 127),
            (-900, 143),
            (-955, 147),
            (-1040, 162),
            (-1140, 170),
        ]
        + [
            (-1195, 170),
            (-1255, 175),
            (-1335, 196),
            (-1425, 214),
            (-1500, 220),
            (-1570, 238),
            (-1600, 254),
            (-1640, 272),
            (-1700, 288),
            (-1750, 295),
            rl(28, 0),
            rl(8, 0),
            rl(-14, 0),
            rl(-50, 0),
            (-1888, 344),
            (-1940, 376),
            (-2045, 412),
            (-2150, 428),
        ],
        4,
    ),
)
x_, s_ = fr['p'][:, 0], np.r_[0, np.cumsum(np.hypot(*np.diff(fr['p'][:, :2], axis=0).T))]
bend = sum(
    np.clip(np.minimum(a - x_, x_ - b) / 28, 0, 1) for a, b in ((-425, -640), (-660, -905), (-1190, -1345), (-1385, -1560), (-1584, -1712), (-1895, -2060))
)  # where it winds
t_ = np.gradient(fr['p'][:, :2], axis=0)
t_ /= np.hypot(*t_.T)[:, None]
fr['p'][:, :2] += np.stack([-t_[:, 1], t_[:, 0]], 1) * (bend * (4.6 * np.sin(s_ / 15.5 + 0.6) + 2.2 * np.sin(s_ / 9.3 + 2)))[:, None]
old_road = RL['farm']
FL = RL['farm'] = LineString(fr['p'][:, :2])
fs_ = np.arange(0, FL.length, 0.5)
fx_ = np.array([FL.interpolate(s).x for s in fs_])
at_x = lambda x: float(fs_[np.argmin(np.abs(fx_ - x))])  # metres along the road at this x: it only ever runs west
# stretches of deep sand: from, to, how deep (1 = you sink in)
fr['deep'] = [
    [round(at_x(a), 1), round(at_x(b), 1), d]
    for a, b, d in (
        (-425, -505, 0.7),
        (-560, -622, 0.6),
        (-690, -752, 0.8),
        (-775, -912, 1.0),
        (-1118, -1172, 0.9),
        (-1270, -1345, 0.8),
        (-1385, -1480, 1.0),
        (-1560, -1705, 1.0),
        (-1800, -1880, 0.45),
        (-1930, -2030, 0.8),
    )
]
road('vas', 'dirt', 3.0, [(-1116, 169), (-1112, 200), (-1106, 262), (-1108, 330), (-1104, 394)], '', '', 4)
road('vas2', 'dirt', 3.0, [(-1176, 384), (-1140, 390), (-1104, 394), (-1050, 401), (-986, 408)], '', '', 4)
road('dakh', 'dirt', 3.0, [(-1144, 170), (-1151, 142), (-1150, 95), (-1140, 50), (-1136, 14)], '', '', 4)
road('shedho', 'dirt', 2.6, [(-1571, 238.5), (-1567, 268), (-1559, 330), (-1548, 402)], '', '', 4)
nw_ = max(real('Sanchor Tharad'), key=lambda l: LineString(l).intersection(BX).length)  # the highway goes on over the new land
nw_ = LineString(simp(nw_)).intersection(box(WEST - 60, EXT[1], float(BY['nh']['p'][0, 0]) + 0.5, EXT[3]))
if nw_.length > 50:
    road('nhw', 'hwy', 17.0, [tuple(BY['nh']['p'][0, :2])] + sorted((q for q in nw_.coords if q[0] < BY['nh']['p'][0, 0] - 8), key=lambda q: -q[0]), '', '', 8)
    R[-1]['med'] = [[0.0, round(LineString(R[-1]['p'][:, :2]).length, 1)]]
NEW = ('farm', 'vas', 'vas2', 'dakh', 'shedho', 'nhw')
for r in R:
    if r['id'] in NEW:
        RL[r['id']] = LineString(r['p'][:, :2])
wide_ = lambda i, e: RL[i].buffer([r['w'] for r in R if r['id'] == i][0] / 2 + e)

# --- the yards: no crops, trees or bushes by chance in there ---
box_ = lambda x0, x1, y0, y1: Polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
HOMEYARD = Polygon(
    [hl(-24.5, -11.5), hl(23.5, -11.5), hl(23.5, 9), rl(33, 3.4), rl(-46, 3.6), rl(-64, 3.6), rl(-58, 27), rl(-44, 44), rl(-30, 38), hl(-27, -14)]
)
KHET = [hl(x, z) for x, z in ((-9.5, -43), (14.5, -43), (14.5, -19), (-9.5, -19))]  # farm pond with a white lining
SPOTS = {  # farm houses: the yard of each
    'a': box_(-872, -834, 78, 106),
    'b': box_(-1012, -950, 116, 141),
    'c': box_(-1184, -980, 372, 424),
    'd': box_(-1140, -1100, 4, 48),
    'e': box_(-1674, -1646, 283, 303),
    'f': box_(-1812, -1766, 206, 242),
    'g': box_(-1930, -1898, 362, 384),
    'h': Polygon([rl(-52, -3.4), rl(-24, -3.4), rl(-24, -15), rl(-52, -17)]),
}
YARDS3 = unary_union([HOMEYARD.buffer(1.5), Polygon(KHET).buffer(5)] + [p.buffer(2) for p in SPOTS.values()])
hall_ = unary_union([wide_('farm', 4.6)] + [wide_(i, 1.8) for i in NEW[1:5]] + ([wide_('nhw', 8)] if 'nhw' in RL else []))
cut_ = unary_union([hall_, YARDS3])


# --- fields: cut the old ones to the new road, then fill the new land ---
def pieces(g, least):
    return [Polygon(q.exterior) for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.geom_type == 'Polygon' and q.area > least]


FD = [(c, p, a) for c, q, a in FD for p in (pieces(q.difference(cut_).buffer(-0.8).buffer(0.8).simplify(0.5), 420) if q.intersects(cut_) else [q])]
free = unary_union([box(WEST, EXT[1], EXT[0], EXT[3]), box(hx - 24, hy - 13, hx + 28, hy + 22), LineString([(hx, hy), (hx, hy - 25)]).buffer(11)]).difference(
    unary_union([cut_, TH, WALL.buffer(9), canalz.buffer(3)] + [q.buffer(2) for _, q, _ in FD if q.bounds[0] < EXT[0] + 30])
)
P = []
split(free, 9500)
fresh = []
for g, a in P:
    for q in pieces(g.buffer(-2.0).simplify(0.6), 900):
        fresh.append((int(rng.choice(8, p=[0.22, 0.18, 0.18, 0.2, 0.08, 0.07, 0.03, 0.04])), q, a))
FD += fresh
# crops seen from the road: a point in the field, and what stands there
for x, y, c in (
    (-1808, 285, 4),
    (-1840, 290, 4),
    (-1700, 268, 3),
    (-1690, 320, 4),
    (-1745, 325, 3),
    (-1600, 220, 3),
    (-1610, 300, 4),
    (-1540, 200, 0),
    (-1520, 250, 4),
    (-1450, 240, 3),
    (-1450, 190, 4),
    (-1380, 230, 3),
    (-1370, 180, 0),
    (-1290, 210, 4),
    (-1300, 165, 3),
    (-1220, 200, 2),
    (-1215, 150, 4),
    (-1080, 190, 5),
    (-1070, 140, 5),
    (-1010, 185, 3),
    (-960, 175, 3),
    (-900, 170, 3),
    (-720, 75, 4),
    (-720, 120, 6),
    (-690, 110, 6),
    (-560, 60, 6),
    (-520, 5, 6),
    (-600, 30, 5),
    (-1880, 370, 3),
    (-1890, 320, 0),
):
    FD = [(c if q.contains(Point(x, y)) else k, q, a) for k, q, a in FD]
print('fields with the west side', len(FD))

# --- what grew by the old track goes, and what stands on the new road ---
gone3 = prep(unary_union([hall_.buffer(-1.5), YARDS3, box(hx - 24, hy - 13, hx + 28, hy + 22)]))
TR = [t for t in TR if not gone3.contains(Point(t[1], t[2]))]
BU = [t for t in BU if not gone3.contains(Point(t[1], t[2]))]
HG = [h for h in HG if min(old_road.distance(Point(q)) for q in h) > 21]
PO = [p for p in PO if not (p['k'] == 1 and all(old_road.distance(Point(q[:2])) < 7 for q in p['p']))]
keep = prep(unary_union([hall_, YARDS3, WALL.buffer(1.5), canalz.buffer(-1)]))
for c_, q, a in fresh:  # field edges on the new land
    l = q.exterior
    s = rng.uniform(0, 20)
    while s < l.length:
        p = l.interpolate(s)
        near = p.distance(FL) < 420
        r0 = rng.random() + (0 if near else 0.25)
        if r0 < 0.40:
            tree(rng.choice([0, 1, 2], p=[0.5, 0.36, 0.14]), p.x + rng.normal() * 0.8, p.y + rng.normal() * 0.8, rng.uniform(0.62, 1.12), 7)
        elif r0 < 0.86 and not keep.contains(p):
            BU.append((int(rng.integers(4)), p.x + rng.normal() * 0.7, p.y + rng.normal() * 0.7, rng.uniform(0.55, 1.1), rng.random()))
        s += rng.exponential(17) + 4

# --- both sides of the road. side 1 = south (left when riding to the house), -1 = north ---
BANKS, MESH = [], []
mouth = unary_union(
    [wide_(i, 1.6) for i in NEW[1:5]]
    + [
        LineString(q).buffer(2.4)
        for q in (  # openings: side tracks and ways into the yards
            [(-853, 126), (-851, 100)],
            [(-984, 151), (-982, 130)],
            [(-1655, 278), (-1657, 292)],
            [(-1912, 358), (-1912, 370)],
            [rl(-37.1, 0), rl(-37.1, 9)],
            [rl(-38, 0), rl(-39, -8)],
        )
    ]
    + [HOMEYARD.buffer(0.6), RL['west'].buffer(6)]
)
clear3 = prep(
    unary_union(
        [mouth]
        + [foot(b['x'], b['y'], b['w'], b['d'], b['r'], 0.6) for b in B if b['x'] < -380]
        + [WALL.buffer(1.0), RL['farm'].buffer(1.7 + 1.0)]
        + [p.buffer(-3) for p in SPOTS.values()]
    )
)


def off(s, d):
    p, q = FL.interpolate(max(s - 1, 0)), FL.interpolate(min(s + 1, FL.length))
    n = math.hypot(q.x - p.x, q.y - p.y)
    return (p.x + q.x) / 2 - (q.y - p.y) / n * d, (p.y + q.y) / 2 + (q.x - p.x) / n * d


LOOKS = {  # rows of bushes: metres from the road's edge, size from and to, gap, kinds
    'baval': [(1.9, 0.5, 0.8, 1.7, (0, 1)), (3.5, 0.8, 1.15, 2.0, (0, 1)), (5.4, 0.9, 1.3, 2.8, (0, 1))],
    'tunnel': [(1.7, 0.6, 0.9, 1.5, (0, 1, 3)), (3.0, 0.95, 1.3, 1.7, (0, 0, 1)), (4.8, 1.1, 1.5, 2.3, (0, 1))],
    'vel': [(1.7, 0.6, 0.95, 1.25, (2, 3, 1)), (2.9, 0.95, 1.35, 1.5, (2, 3, 0)), (4.3, 0.9, 1.3, 2.4, (0, 1, 2))],
    'vad': [(1.9, 0.35, 0.6, 2.3, (2, 3)), (2.9, 0.5, 0.85, 3.4, (1, 2, 3))],
    'low': [(2.2, 0.3, 0.6, 3.0, (2, 3, 0)), (4.5, 0.5, 0.9, 5.0, (0, 1))],
}


def side(x0, x1, sd, look, bank=0.0, trees=(), hedge=0, mesh=0):
    """one side of the road between two x: bushes, trees as (kind, gap, metres from the edge, size from, to), earth bank, thorn hedge, wire net"""
    a, b = at_x(x0), at_x(x1)
    for o, z0, z1, gap, kinds_ in LOOKS.get(look, ()):
        s = a + rng.uniform(0, gap)
        while s < b:
            x, y = off(s, (1.7 + o + rng.normal() * 0.28) * sd)
            if not clear3.contains(Point(x, y)):
                BU.append((int(rng.choice(kinds_)), x, y, rng.uniform(z0, z1), rng.random()))
            s += gap * rng.uniform(0.6, 1.4)
    for sp, gap, o, z0, z1 in trees:
        s = a + gap * rng.uniform(0.1, 0.9)
        while s < b:
            x, y = off(s, (1.7 + o + rng.uniform(0, 1.2)) * sd)
            if not clear3.contains(Point(x, y).buffer(0.6)):
                TR.append((sp, x, y, rng.uniform(z0, z1), rng.random()))
            s += gap * rng.uniform(0.6, 1.4)
    # banks, hedges and nets stop at every opening
    runs, on = [], None
    for s in np.arange(a, b + 0.1, 1.0):
        ok = not mouth.contains(Point(off(s, 3.2 * sd)))
        if ok and on is None:
            on = s
        if on is not None and (not ok or s + 1 > b):
            if s - on > 5:
                runs.append((float(on), float(s)))
            on = None
    for u, v in runs:
        if bank:
            BANKS.append(dict(r='farm', a=round(u, 1), b=round(v, 1), sd=sd, h=bank))
        if hedge:
            HG.append([[round(c, 1) for c in off(s, (1.7 + 1.75) * sd)] for s in np.linspace(u, v, max(2, int((v - u) / 6)))])
        if mesh:
            MESH.append([[round(c, 2) for c in off(s, (1.7 + 1.5) * sd)] for s in np.linspace(u, v, max(2, int(round((v - u) / 3.2)) + 1))])


NEEM, BAV = 1, 0
side(-398, -470, 1, 'low', 0.2, [(BAV, 26, 3.5, 0.5, 0.8)])  # past the talav: open, with the water on the right
side(-470, -640, 1, 'baval', 0.35, [(BAV, 21, 3, 0.55, 0.85), (NEEM, 55, 4, 0.7, 0.9)])
side(-500, -640, -1, 'baval', 0.35, [(BAV, 24, 3, 0.5, 0.8)])
side(-640, -752, 1, 'vad', 0.45, [(BAV, 40, 2.8, 0.6, 0.8)], hedge=1)
side(-650, -745, -1, 'low', 0.0, [(BAV, 45, 6, 0.6, 0.8)])
side(-752, -912, 1, 'tunnel', 0.95, [(BAV, 7, 1.7, 0.9, 1.2), (NEEM, 19, 2.6, 0.9, 1.2)])  # trees meet over the road
side(-750, -906, -1, 'tunnel', 0.95, [(BAV, 7, 1.7, 0.9, 1.2), (NEEM, 23, 2.6, 0.9, 1.15)])
side(-912, -958, 1, 'baval', 0.5, [(BAV, 12, 2.4, 0.6, 0.85)])
side(-908, -1112, -1, '', 0.35, mesh=1)  # wire net on both sides, open fields
side(-958, -1012, 1, 'vad', 0.4, [(NEEM, 30, 3, 0.7, 0.9)], hedge=1)
side(-1012, -1138, 1, '', 0.35, mesh=1)
side(-1122, -1262, -1, 'vad', 0.45, [(BAV, 70, 2.6, 0.6, 0.8)], hedge=1, mesh=1)
side(-1156, -1200, 1, 'baval', 0.5, [(BAV, 11, 2.6, 0.7, 0.95)])
side(-1200, -1330, 1, 'vad', 0.6, [(BAV, 36, 2.4, 0.55, 0.8), (NEEM, 60, 3, 0.7, 0.9)], hedge=1)
side(-1262, -1345, -1, '', 0.4, mesh=1)
side(-1330, -1420, 1, 'vel', 0.75, [(NEEM, 26, 2.2, 0.8, 1.05), (BAV, 30, 2.6, 0.6, 0.9)])
side(-1345, -1500, -1, 'vad', 0.6, [(NEEM, 48, 2.6, 0.7, 0.95)], hedge=1)
side(-1420, -1500, 1, 'baval', 0.7, [(BAV, 16, 2.4, 0.7, 0.95)])
side(-1500, -1562, 1, 'vad', 0.7, [(NEEM, 15, 2.2, 0.85, 1.1)], hedge=1)
side(-1500, -1562, -1, 'vel', 0.7, [(NEEM, 14, 2.2, 0.85, 1.15)])
side(-1562, -1640, 1, 'vel', 0.8, [(BAV, 22, 2.4, 0.7, 0.95), (NEEM, 34, 2.6, 0.8, 1.0)])
side(-1578, -1640, -1, 'vad', 0.8, [(NEEM, 40, 2.6, 0.7, 0.9)], hedge=1)
side(-1640, -1712, 1, 'vel', 1.0, [(NEEM, 26, 2.2, 0.85, 1.1)])  # the road lies between high banks
side(-1640, -1712, -1, 'vel', 1.0, [(NEEM, 30, 2.4, 0.8, 1.05)])
side(-1712, -1784, 1, 'vel', 0.7, [(NEEM, 13, 2.0, 0.9, 1.2), (BAV, 24, 2.6, 0.7, 0.9)])
side(-1712, -1782, -1, 'vad', 0.6, [(NEEM, 14, 2.0, 0.9, 1.25)], hedge=1)
side(-1784, -1836, 1, 'low', 0.25)
side(-1862, -1905, 1, 'tunnel', 0.5, [(BAV, 9, 2.0, 0.8, 1.05), (NEEM, 18, 2.6, 0.9, 1.1)])
side(-1876, -2110, -1, 'vad', 0.5, [(NEEM, 26, 2.4, 0.8, 1.1), (BAV, 40, 2.4, 0.6, 0.9)], hedge=1)
side(-1905, -2110, 1, 'baval', 0.5, [(BAV, 20, 2.4, 0.6, 0.9)])
for i, a_, b_, look in (('vas', 12, 210, 0), ('dakh', 14, 130, 0), ('shedho', 12, 160, 0)):  # the side tracks: bushes here and there
    for sd in (1, -1):
        s = a_
        while s < b_:
            p, q = RL[i].interpolate(s), RL[i].interpolate(s + 1)
            d = (3.4 + rng.uniform(0, 2.4)) * sd
            x, y = p.x - (q.y - p.y) * d, p.y + (q.x - p.x) * d
            if not YARDS3.contains(Point(x, y)):
                BU.append((int(rng.integers(4)), x, y, rng.uniform(0.45, 1.05), rng.random()))
                if rng.random() < 0.12:
                    TR.append((int(rng.choice([0, 1])), x, y, rng.uniform(0.6, 0.95), rng.random()))
            s += rng.uniform(1.6, 5.5)


def farm_(t, x, y, r, w, d, **k):
    B.append(dict(t=t, x=round(x, 2), y=round(y, 2), r=round(r, 4), w=w, d=d, s=int(r3.integers(1, 99999)), **k))


# plants worth a closer look: cactus hedges (thor), milkweed (aakdo), neems cut back to the trunk (thunth), the broken gate of a field
for x, sd, o in (
    (-1224, 1, 2.1),
    (-1232, 1, 2.3),
    (-1247, 1, 2.0),
    (-1262, 1, 2.2),
    (-1284, 1, 2.1),
    (-1311, 1, 2.3),
    (-1436, -1, 2.0),
    (-1441, -1, 2.4),
    (-1449, -1, 2.0),
    (-1457, -1, 2.2),
    (-1476, -1, 2.1),
    (-1545, 1, 2.2),
    (-1592, -1, 2.2),
    (-1958, 1, 2.2),
    (-1979, -1, 2.1),
):
    x_, y_ = off(at_x(x), (1.7 + o) * sd)
    farm_('thor', x_, y_, r3.uniform(0, 6.28), 1.5, 1.3)
for x, sd, o in (
    (-548, -1, 1.7),
    (-603, 1, 1.8),
    (-668, -1, 2.4),
    (-706, -1, 3.0),
    (-925, 1, 1.7),
    (-1158, 1, 1.8),
    (-1163, 1, 2.2),
    (-1170, 1, 1.7),
    (-1338, -1, 1.8),
    (-1548, -1, 1.7),
    (-1688, -1, 1.7),
    (-1696, 1, 1.7),
    (-1733, -1, 1.6),
    (-1741, 1, 1.7),
    (-1770, 1, 1.6),
    (-1789, 1, 1.9),
    (-1893, -1, 1.7),
    (-1925, 1, 1.8),
):
    x_, y_ = off(at_x(x), (1.7 + o) * sd)
    farm_('aakdo', x_, y_, r3.uniform(0, 6.28), 1.4, 1.4)
for x, y, z in ((*rl(-19, -3.3), 1.0), (*rl(-3, -3.5), 0.85), (*rl(16, -3.6), 0.95), (*off(at_x(-1338), 3.9), 1.0), (*off(at_x(-1590), -4.2), 0.8)):
    farm_('thunth', x, y, r3.uniform(0, 6.28), 0.8, 0.8, z=z)
x_, y_ = off(at_x(-1571) + 1, -5.4)
farm_('falka', x_, y_, face(0.2, -1), 3.2, 0.3)  # gate of a field, made of poles and blue sheet
PO.append(
    dict(k=2, p=[[round(v, 1) for v in rl(a, -3.0)] + [round(face(RU[0], RU[1]), 3)] for a in range(26, -21, -3)])
)  # concrete posts with wire across the road from the house
x_ = [at_x(-1562), at_x(-1505)]
PO.append(dict(k=2, p=[[round(v, 1) for v in off(s, 4.1)] + [0.0] for s in np.arange(*x_, 3.4)]))

# --- small farm houses by the road ---
UP, DOWN = math.pi, 0.0  # front towards the north, towards the south
farm_('tiled', -849, 90, UP + 0.08, 10.8, 6.6)
farm_('shed', -863.5, 88, UP - 0.1, 8.4, 5.0)
farm_('dhag', -839.5, 97, 0.3, 4.6, 3.2, c=1)
farm_('tiled', -962, 127, UP + 0.05, 11.2, 6.6)
farm_('pucca', -977.5, 125, UP, 9.2, 9.0)
farm_('shed', -992, 128, UP + 0.06, 9.0, 5.0)
farm_('huti', -1003.5, 131, UP + 0.4, 4.4, 4.0)
farm_('dhag', -1008, 122, 0.3, 4.4, 3.0, c=1)
for t, x, y, r, w, d in (  # the hamlet north of the road
    ('tiled', -1166, 377, UP + 0.1, 11, 6.6),
    ('shed', -1152, 378.5, UP + 0.12, 8.4, 4.8),
    ('pucca', -1134, 380, UP + 0.1, 9.6, 9.2),
    ('tiled', -1122, 403.5, DOWN + 0.08, 9.6, 6.4),
    ('tall', -1088, 407, DOWN + 0.1, 9.4, 10.4),
    ('shed', -1075, 405, DOWN + 0.1, 8.6, 5.0),
    ('pucca', -1062, 389.5, UP + 0.12, 10, 9.2),
    ('tiled', -1045, 392, UP + 0.12, 11.6, 6.6),
    ('pucca', -1030, 414, DOWN + 0.1, 9.4, 9.0),
    ('shed', -1014, 412.5, DOWN + 0.1, 9.4, 5.2),
    ('tiled', -1000, 398, UP + 0.1, 10.4, 6.4),
    ('huti', -1150, 397.5, DOWN + 0.2, 4.4, 4.0),
):
    farm_(t, x, y, r, w, d)
farm_('tiled', -1121, 24, -math.pi / 2 + 0.1, 10.4, 6.4)
farm_('shed', -1119, 39, -math.pi / 2, 8.2, 4.8)
farm_('dhag', -1108, 12, 0.7, 4.2, 3.0, c=1)
farm_('huti', -1658, 294.5, DOWN + 0.3, 4.4, 4.0)
farm_('shed', -1667, 296, DOWN + 0.25, 6.4, 4.2)
farm_('pucca', -1784, 221, UP + 0.2, 10, 9.2, pw=[246, 232, 206])
farm_('tiled', -1799, 224, UP + 0.2, 11, 6.6)
farm_('shed', -1773, 226, UP + 0.2, 8, 4.8)
farm_('tiled', -1911, 372.5, DOWN + 0.4, 9.4, 6.2)
farm_('shed', -1923, 377.5, DOWN + 0.4, 7.2, 4.4)
farm_('kothar', *rl(-41.5, -8.6), face(*RN_), 4.6, 3.4)  # hut and rubble across the road from the gate
farm_('dhag', *rl(-33.5, -7.4), 0.5, 5.4, 3.4, c=2)
farm_('dhag', *rl(-30, -11.5), -0.3, 4.4, 3.2, c=0)

# --- the house itself and the family next door, one builder each in build.js ---
B.append(dict(t='home', x=HO[0], y=HO[1], r=HR, w=46.0, d=24.0, s=7))
place('home', 'My house', 'મારું ઘર', *hl(-4, 1))
farm_('jhampo', *rl(-37.1, 3.6), face(-RN_[0], -RN_[1]), 5.4, 0.5)  # the red gate on the road
farm_('padoshi', *rl(-64, 19), face(-RN_[0], -RN_[1]) + 0.16, 14.0, 13.0)  # pink house with an upper floor
farm_('vahan', *rl(-37, 27), face(-RN_[0], -RN_[1]) + 0.12, 13.0, 6.4)  # open shed: tractor, and a car under its cover
farm_('barn', *rl(-57, 40), face(-RN_[0], -RN_[1]) + 0.16, 12.0, 6.5)
farm_('khetar', *hl(2.5, -31), HR, 24.0, 24.0)  # banks and lining of the farm pond
farm_('vado', *rl(0, 3.5), face(-RN_[0], -RN_[1]), 0.1, 0.1)  # the old house by the road with its court, and the yard, from Vipul's photos (site/js/vado.js)
yd = lambda x, z: rl(x, 3.5 - z)  # as in vado.js: x along the road, z towards it, 0 = the wall by the road
WATERS.append(('khet', Polygon(KHET)))
GREYB, OLDB, BRK = [184, 182, 184], [158, 144, 130], [206, 204, 198]
WALLS += [
    dict(p=dots([rl(-30.6, 3.5), rl(-19.4, 3.5)]), h=1.55, c=OLDB, k='rough'),
    dict(p=dots([rl(-19.2, 3.5), rl(-12.2, 3.5)]), h=1.72, c=[158, 152, 146], k='rough'),
    # follows the bend of the road, so that the corner does not stand on it
    dict(
        p=dots(
            [rl(4.35, 3.62)]
            + [next(q for q in (rl(a_, z_) for z_ in np.arange(3.4, 9, 0.1)) if RL['farm'].distance(Point(q)) >= 3.3) for a_ in (14, 20, 26, 31)]
        ),
        h=1.3,
        c=GREYB,
        k='block',
    ),
    dict(
        p=dots([next(q for q in (rl(31, z_) for z_ in np.arange(3.4, 9, 0.1)) if RL['farm'].distance(Point(q)) >= 3.3), hl(23.2, 4)]), h=1.3, c=GREYB, k='block'
    ),
    dict(p=dots([rl(-34.2, 3.5), rl(-30.7, 3.5)]), h=1.75, c=[196, 194, 188], k='brick'),
    dict(p=dots([rl(-45.5, 3.6), rl(-40, 3.6)]), h=1.5, c=BRK, k='brick'),
    dict(p=dots([rl(-64, 3.8), rl(-45.7, 3.7)]), h=1.25, c=[190, 176, 166], k='block'),
]
PO.append(dict(k=1, p=[[round(v, 1) for v in rl(a, b)] + [round(face(-RU[0], -RU[1]), 3)] for a, b in ((-28.6, 2.75), (-62, 2.9), (-96, 4.6))]))
PO.append(dict(k=1, p=[[round(v, 1) for v in q] + [round(HR + math.pi, 3)] for q in (yd(-29.4, -4.4), hl(-26.8, -14), hl(-24, -30))]))
NETS = [  # wire on plain concrete posts: the plot in the yard, and the net from the tin house to the west
    [yd(*q) for q in ((-21.8, -5.8), (-21.7, -8.0), (-21.6, -10.2), (-24.7, -10.0), (-27.8, -9.8), (-27.7, -7.5), (-27.6, -5.2), (-24.7, -5.5), (-21.8, -5.8))],
    [hl(-22.5, -4.3), hl(-24.7, -4.3), hl(-27.0, -4.3), hl(-27.1, -7.0), hl(-27.2, -9.8)],
]
for q, a, b_, z in (  # the neems of the yard and the drooping tree next door
    (1, *yd(-17.7, -1.5), 1.16),
    (1, *yd(-20.9, -4.7), 1.22),
    (1, *rl(-9.5, -4.6), 0.95),
    (1, *yd(-31.5, -14.5), 0.78),
    (1, *hl(4.6, -1.4), 0.74),
    (1, *rl(8.6, 2.5), 0.8),
    (1, *hl(21.5, 12.2), 0.95),
    (0, *hl(26.5, 2), 0.85),
    (1, *hl(28, -8), 0.95),
    (1, *rl(27.5, 5.6), 0.85),
    (2, *rl(-47.5, 6.4), 0.9),
    (2, *rl(-54, 6.4), 0.75),
    (1, *rl(-27, 24), 0.95),
    (1, *rl(-70, 8), 0.95),
    (0, *rl(-36, -13), 0.75),
    (1, *rl(-46, -12), 0.9),
):
    TR.append((q, a, b_, z, r3.random()))
for a, b_, z in (
    (-29.8, 4.9, 1.15),
    (-28.4, 4.7, 1.3),
    (-27.0, 4.9, 1.2),
    (-25.8, 4.7, 1.3),
    (-24.2, 4.6, 0.8),
    (-27.2, 11.6, 1.05),
    (-25.6, 10.2, 1.2),
    (-26.3, 12.0, 0.8),
    (-24.0, 9.6, 0.6),
    (-49.5, 5.6, 0.9),
    (-52.5, 5.7, 1.1),
    (-58.5, 6.0, 0.95),
    (-61.5, 6.2, 1.05),
    (17, 2.2, 0.35),
    (21, 2.3, 0.45),
    (25, 2.1, 0.4),
):
    BU.append((int(r3.integers(2)) + (0 if 9 < b_ < 13 else 2), *rl(a, b_), z, r3.random()))  # oleander and other shrubs behind the old wall
HERD += [
    ('buffalo', *(round(v, 1) for v in hl(x, z))) for x, z in ((6.4, 11.6), (9.6, 13.0), (13.2, 5.9), (16.8, 5.7), (14.8, -4.6), (18.2, -7.2), (14.6, -8.8))
] + [('cow', *(round(v, 1) for v in hl(3.2, 12.9))), ('cow', *(round(v, 1) for v in yd(-24.6, -3.3)))]
TROD += [HOMEYARD.buffer(-0.5)] + [p.buffer(-1.5) for i, p in SPOTS.items() if i != 'h']
LEVEL = [HOMEYARD, Polygon(KHET), SPOTS['h']]  # flat ground
EXT = (WEST, *EXT[1:])

# --- shade trees, shrubs, thorn hedges, animals and people round the farm houses along the road ---
r4 = np.random.default_rng(1819)
FARMS = [b for b in B if b['x'] < -820 and b['t'] in ('tiled', 'pucca', 'tall', 'shed', 'huti') and math.hypot(b['x'] - HO[0], b['y'] - HO[1]) > 45]
busy = prep(
    unary_union([foot(b['x'], b['y'], b['w'], b['d'], b['r'], 1.5) for b in B if b['x'] < -800] + [RL[i].buffer(3.0) for i in NEW] + [HOMEYARD.buffer(2)])
)
grown = [(t[1], t[2]) for t in TR if t[1] < -800]


def near_house(b, x, z):
    c, s = math.cos(b['r']), math.sin(b['r'])
    return b['x'] + c * x + s * z, b['y'] + s * x - c * z


for b in FARMS:
    w, d = b['w'] / 2, b['d'] / 2
    for x, z, n in ((w + 3, d + 2.5, 0.75), (-w - 3, d + 3.5, 0.6), (0.4 * w, -d - 3.6, 0.7), (-w - 2.6, -d - 2.4, 0.5)):
        q = near_house(b, x + r4.uniform(-1, 1), z + r4.uniform(-1, 1))
        if r4.random() < n and not busy.contains(Point(q)) and all(math.hypot(q[0] - a, q[1] - c) > 4.5 for a, c in grown):
            TR.append((int(r4.choice([1, 1, 1, 0])), *q, r4.uniform(0.65, 1.0), r4.random()))
            grown.append(q)
    back = [near_house(b, x, -d - 5.2) for x in np.linspace(-w - 4, w + 4, 5)]
    if not any(busy.contains(Point(q)) for q in back):
        HG.append([[round(v, 1) for v in q] for q in back])  # thorn hedge behind the house
    for _ in range(9):
        q = near_house(b, r4.uniform(-w - 5, w + 5), -d - r4.uniform(3.2, 7.5))
        if not busy.contains(Point(q)):
            BU.append((int(r4.integers(4)), *q, r4.uniform(0.45, 1.0), r4.random()))
for b in FARMS[::2]:
    q = near_house(b, r4.uniform(-2, 2), b['d'] / 2 + r4.uniform(2.0, 3.6))
    HERD.append((str(r4.choice(['woman', 'dada', 'kid', 'man', 'buffalo'])), round(q[0], 1), round(q[1], 1)))

# ---- temple yards, streets and houses put right ----------------------------------------------
# By eye, on 26 December 2026, after Vipul said that the Shiv and Naklang temples have a verandah and
# that some streets were wrong: looked at once more from above and in Street View, then rounded and
# simplified. Last block again, with its own random numbers, so that nothing else in the village moves.
r5 = rng = np.random.default_rng(1820)
GUESSED = ('pucca', 'tall', 'tiled', 'shed')
BY = {r['id']: r for r in R}
on_road = lambda i, x, y: RL[i].interpolate(RL[i].project(Point(x, y))).coords[0]


def lay(i, pts, w=3.2, kind='dirt', en='', gu='', step=4):
    """a new lane, or a new course for one that is there already"""
    if i in BY:
        BY[i]['p'] = smooth(pts, step)
    else:
        BY[i] = road(i, kind, w, pts, en, gu, step)
    RL[i] = LineString(BY[i]['p'][:, :2])


# the sandy road starts at the corner of the talav, with the water on its right
of_, s_ = fr['p'], np.r_[0, np.cumsum(np.hypot(*np.diff(fr['p'][:, :2], axis=0).T))]
j_ = int(np.argmin(np.abs(of_[:, 0] + 590)))
was_ = LineString(of_[: j_ + 1, :2])
new_ = smooth([on_road('west', -357, -74), (-392, -56), (-432, -30), (-462, 2), (-500, 24), (-545, 36), tuple(of_[j_][:2])], 4)
fr['p'] = np.vstack([new_, of_[j_ + 1 :]])
more_ = LineString(new_[:, :2]).length - s_[j_]  # everything written in metres along this road moves by this much
FL = RL['farm'] = LineString(fr['p'][:, :2])
fs_ = np.arange(0, FL.length, 0.5)
fx_ = np.array([FL.interpolate(s).x for s in fs_])
fr['deep'] = [[round(at_x(-436), 1), round(at_x(-512), 1), 0.7], [round(at_x(-560), 1), round(at_x(-622), 1), 0.6]] + [
    [round(a + more_, 1), round(b + more_, 1), d] for a, b, d in fr['deep'][2:]
]
BANKS = [{**b, 'a': round(b['a'] + more_, 1), 'b': round(b['b'] + more_, 1)} for b in BANKS if b['a'] > s_[j_] - 40]
for b in BANKS:
    b['a'] = max(b['a'], round(at_x(-592), 1))
HG = [h for h in HG if min(was_.distance(Point(q)) for q in h) > 9]

# lanes of the village
lay('north', [(-93, 92), (-43, 97), (-24, 118), (-23, 150), (-6, 155), (7, 162), (12, 174)])  # ends in a yard
lay(
    'in2',
    [
        on_road('gali', -153, 71),
        (-154, 56),
        (-159, 44),
        (-161, 30),
        (-158, 17),
        (-149, 6),
        (-143, -6),
        (-137, -17),
        (-133, -25),
        (-137, -34),
        (-143, -42),
        (-146, -50),
        (-155, -54),
        (-161, -62),
        on_road('in1', -162, -70),
    ],
)
lay(
    'dev', [on_road('east', -44.5, -4), (-46.4, -16), (-49.4, -30), (-50, -45), (-48.8, -62), (-47.2, -78), (-46, -92)], 2.8, 'lane'
)  # past the back of the Chamunda temple
lay('khora', [on_road('mid', -12, -146), (-7, -153), (-2, -165), (3, -187), (9, -212)], 3.0)
lay(
    'van',
    [
        on_road('south', -166, -146),
        (-168, -161),
        (-175, -176),
        (-185, -198),
        (-188, -222),
        (-163, -235),
        (-127, -264),
        (-103, -297),
        on_road('pondtrk', -74, -330),
    ],
    3.2,
    'dirt',
    'Track through the baval',
    'બાવળનો રસ્તો',
)
lay('vagado', [on_road('patel', 116, -129), (110, -145), (101, -162), (97, -180), (95, -192), (84, -203)], 3.2)
lay(
    'vadi',
    [
        on_road('app', 204, 326),
        (208, 312),
        (212, 296),
        (219, 278),
        (221, 262),
        (214, 243),
        (204, 224),
        (200, 200),
        (193, 183),
        (198, 164),
        (214, 148),
        (236, 139),
        (264, 135),
        on_road('main', 287, 131),
    ],
    3.4,
    'dirt',
    'Farm lane',
    'વાડીનો રસ્તો',
)
lay('kedi', [on_road('east', 65, 5), (62, 42), (52, 70), (54, 88)], 2.0)  # footpath
# into the yard of the Naklang temple through its gate, and round
NG, NGF = (-271.7, 306.2), (0.93, 0.37)  # its gate, and which way that looks
lay(
    'naklang',
    [
        (-183, 111, 0),
        (-192, 130, 0.3),
        (-194, 150, 0.6),
        (-192, 180, 0.6),
        (-178, 205, 0.6),
        (-168, 245, 0.6),
        (-171, 274, 0.6),
        (-187, 302, 0.6),
        (-211, 322, 0.6),
        (-231, 326, 0.6),
        (-256, 316.6, 0.5),
        (-264, 311, 0.35),
        (*NG, 0.1),
    ]
    + [(-279, 302.4, 0), (-284, 304.6, 0), (-290, 305, 0), (-295, 301, 0), (-295.4, 295, 0), (-291, 291.4, 0), (-285.4, 292.4, 0), (-282.4, 297, 0)],
)
# a straight paved path from the pink gate to the Shiv temple, with room to turn round beside its yard
lay(
    'shiv',
    [
        (-124.2, 141.2),
        (-126.3, 150),
        (-129, 158.8),
        (-133.5, 172),
        (-140, 189),
        (-145, 199),
        (-145.6, 203.4),
        (-142.6, 205.4),
        (-138.4, 204),
        (-136.8, 199.6),
        (-139.4, 195.8),
    ],
    step=3,
)
NOW = ('farm', 'north', 'in2', 'dev', 'khora', 'van', 'vagado', 'vadi', 'kedi', 'naklang', 'shiv')
wide_ = lambda i, e: RL[i].buffer(BY[i]['w'] / 2 + e)
hall5 = unary_union([wide_(i, 1.0) for i in NOW])

# --- Naklang temple: a big walled yard in the water, gate to the east, verandah on the north side ---
gx_ = lambda u, v=0: (NG[0] - NGF[1] * u + NGF[0] * v, NG[1] + NGF[0] * u + NGF[1] * v)
NWALL = [
    gx_(3.6),
    (-294, 327.5),
    (-324, 331.5),
    (-342, 327.5),
    (-362, 310),
    (-368, 302),
    (-372, 291),
    (-357, 276),
    (-347, 266),
    (-335, 254.5),
    (-323, 244),
    (-300, 266),
    (-283, 286.5),
    gx_(-3.6),
]
NYARD = Polygon(NWALL)
strip_ = unary_union(
    [LineString([(-262, 303), (-268, 297), (-296, 262), (-322, 234), (-350, 206)]).buffer(8), LineString([(-329, 243), (-343, 256)]).buffer(8)]
)  # baval outside the south wall
wetter = Polygon(
    [(-400, 255), (-362, 262), (-372, 291), (-362, 312), (-342, 330), (-324, 336), (-294, 331), (-274, 322), (-272, 350), (-400, 350)]
).intersection(ISLE.buffer(3))
land_ = unary_union([NYARD.buffer(3.6), strip_, RL['naklang'].buffer(7.2)])
big_ = lambda g: max(g.geoms, key=lambda q: q.area) if hasattr(g, 'geoms') else g
OUTER = big_(OUTER.union(wetter).buffer(7).buffer(-7).difference(land_).buffer(-1.5).buffer(1.5))
TALAV = big_(TALAV.difference(land_).buffer(-1.5).buffer(1.5))
WATERS = [(i, {'outer': OUTER, 'talav': TALAV}.get(i, g)) for i, g in WATERS]
WALL = unary_union([g for _, g in WATERS])
# --- Shiv temple: a paved yard with the temple in it, a verandah along the whole east side ---
SC, SR = (-153.0, 220.0), face(0.084, -1)  # middle of the yard; it looks south
sl = lambda x, z: (
    round(SC[0] + math.cos(SR) * x + math.sin(SR) * z, 2),
    round(SC[1] + math.sin(SR) * x - math.cos(SR) * z, 2),
)  # x to the east, z to the south
SYARD = foot(*SC, 17, 23, SR)
SGARD = Polygon(
    [
        (-163.4, 250),
        (-142, 245),
        (-121, 241),
        (-108, 222),
        (-107.5, 194),
        (-103.5, 160.4),
        (-117, 157),
        (-129, 159),
        (-147, 153.4),
        (-177, 148.6),
        (-184, 160),
        (-184.5, 178),
        (-172.3, 204),
        (-165.4, 231),
    ]
)

# --- houses that were only guessed: gone where the pictures show baval, a yard or a lane ---
GONE = [
    Polygon([(-176, -150), (-150, -153), (-128, -157), (-100, -149), (-78, -140), (-70, -150), (-70, -245), (-176, -245)]),  # both sides of South street
    Polygon([(-52, -157), (-14, -157), (-9, -122), (-8, -140), (14, -137), (24, -145), (24, -260), (-60, -260)]),  # south end of the lane "mid"
    Polygon([(-6, -78), (-1, -78), (1, -26), (-8, -17), (-9, 40), (104, 40), (104, -78)]),  # East street
    Polygon([(2, 176), (60, 172), (60, 240), (2, 240)]),
    Polygon([(-180, -26), (-167, 8), (-148, 12), (-122, 0), (-122, -20), (-130, -30), (-146, -24)]),  # the big sandy yard
    Polygon([(-186, 80), (-166, 80), (-166, 108), (-186, 108)]),
    Polygon([(-200, 97), (-186, 97), (-186, 110), (-200, 110)]),
    foot(-229, 55, 6, 6, 0),
    foot(-148, 121, 6, 6, 0),
    Polygon([(-184, 160), (-184, 125), (-140, 130), (-140, 160)]),  # behind the wall of the Shiv garden
    Polygon([(-101, -46), (-101, -28), (-86, -28), (-86, -46)]),
    foot(-105, -35, 8, 6, 0),
    foot(8, 155, 6, 6, 0),
    foot(17, 168, 6, 6, 0),
    foot(26, 152, 6, 6, 0),
]
gone5 = unary_union(GONE)
feet_ = lambda b, pad=0: foot(b['x'], b['y'], b['w'], b['d'], b['r'], pad)
n_ = len(B)
B = [b for b in B if not (b['t'] in GUESSED and b['x'] > -420 and (gone5.contains(Point(b['x'], b['y'])) or feet_(b).intersects(hall5)))]
print('guessed houses taken away', n_ - len(B))
for b in B:  # things of the open ground that the new lane would touch
    if b['t'] == 'kothar' and abs(b['x'] + 50) < 0.2:
        b['x'], b['y'] = -54.8, -17.2
    if b['t'] == 'dhag' and abs(b['x'] + 50.2) < 0.2:
        b['x'], b['y'] = -53.6, -8.4
    if b['t'] == 'dhag' and abs(b['x'] + 55.2) < 0.2:
        b['x'], b['y'] = -61.4, -8.6
    if b['t'] == 'dhag' and abs(b['x'] + 64) < 0.2:
        b['x'], b['y'] = -67.6, -3.8


def new5(t, x, y, r, w, d, **k):
    b = dict(t=t, x=round(x, 2), y=round(y, 2), r=round(r, 4), w=w, d=d, s=int(r5.integers(1, 99999)), **k)
    B.append(b)
    return b


def by_lane(t, x, y, w, d, i, **k):
    """a house that looks at lane i, if there is room for it"""
    p = on_road(i, x, y)
    n = math.hypot(p[0] - x, p[1] - y)
    f = foot(x, y, w, d, face((p[0] - x) / n, (p[1] - y) / n), 0.5)
    if (
        f.intersects(WALL.buffer(3))
        or any(f.intersects(RL[r['id']].buffer(r['w'] / 2 + 0.8)) for r in R)
        or any(f.intersects(feet_(b)) for b in B if abs(b['x'] - x) < 45 and abs(b['y'] - y) < 45)
    ):
        print('  no room for', t, x, y)
        return
    new5(t, x, y, face((p[0] - x) / n, (p[1] - y) / n) + r5.normal() * 0.03, w, d, **k)


for t, x, y, w, d, i in (
    # East street: a few big plots, not two full rows
    ('pucca', 4.5, 2.2, 9.2, 8.6, 'east'),
    ('shed', 33, 11.5, 10.5, 5.6, 'east'),
    ('pucca', 71.5, -6.2, 9.6, 8.8, 'east'),
    ('tiled', 86, -7.2, 11.4, 6.6, 'east'),
    ('pucca', 45.5, -21.5, 8.6, 8.4, 'east'),
    ('pucca', 57, -22, 9.2, 8.6, 'east'),
    ('tiled', 7.8, -60, 24, 6.4, 'mid'),
    ('pucca', 27, -70, 8.8, 8.6, 'mid'),
    ('tiled', 27, -88, 10.6, 6.6, 'mid'),
    ('tiled', 65, -53, 12.4, 6.8, 'east'),
    ('tall', 85, -58, 11.4, 10.6, 'east'),
    ('shed', 97, -62, 9, 5, 'east'),
    # south of Patelvas road, and at the south end of "mid"
    ('shed', 30, -143, 9, 5.2, 'patel'),
    ('pucca', 40, -150, 9, 8.6, 'patel'),
    ('shed', -57, -147, 13, 5.4, 'mid'),
    ('pucca', -61, -160, 10.4, 9, 'mid'),
    ('pucca', 18.6, -221, 9.6, 9, 'khora'),
    ('tiled', 24, -262, 11, 6.6, 'khora'),
    ('pucca', 56, -190, 9.4, 9, 'vagado'),
    ('pucca', -142, -181, 11, 9.4, 'south'),
    # the lane past the back of the Chamunda temple
    ('pucca', -40.4, -53, 9.2, 8.8, 'dev'),
    ('tiled', -40, -68, 11.6, 6.4, 'dev'),
    ('tiled', -45.4, -98.6, 10.4, 6.4, 'dev'),
    # behind the Shiv garden
    ('tiled', -167, 141.6, 13, 6.6, 'app'),
    ('pucca', -151, 144.2, 10.4, 8.4, 'app'),
    ('tiled', -99, 193, 10.6, 6.2, 'app'),
    ('shed', -96.5, 171.4, 9, 4.6, 'app'),
    ('pucca', 20, 184, 9.6, 9, 'north'),
    ('shed', 3, 181, 8.4, 4.8, 'north'),
    # small farmyard at the end of the footpath
    ('huti', 63.5, 66, 4.6, 4.0, 'kedi'),
    ('tiled', 68.5, 104, 11.4, 6.4, 'kedi'),
    ('shed', 66, 90, 9.6, 5, 'kedi'),
    # farm houses along the new lane between the village road and the Nagla road
    ('tiled', 235, 279, 11.6, 6.6, 'vadi'),
    ('shed', 239, 262, 9.6, 5, 'vadi'),
    ('pucca', 251, 285, 9.4, 9, 'vadi'),
    ('tiled', 263, 267, 11, 6.6, 'vadi'),
    ('pucca', 264, 250, 9.8, 9, 'vadi'),
    ('tiled', 260, 232, 11.2, 6.6, 'vadi'),
    ('pucca', 194, 256, 9.8, 9.2, 'vadi'),
    ('shed', 179, 254, 9.4, 5, 'vadi'),
    ('pucca', 164, 270, 10, 9.2, 'vadi'),
    ('tiled', 172, 233, 11.2, 6.6, 'vadi'),
    ('tiled', 176, 215, 10.6, 6.4, 'vadi'),
    ('tall', 259, 199, 11, 10.8, 'main'),
    ('shed', 264, 178, 9.8, 5.2, 'main'),
    ('tiled', 258, 163, 11, 6.6, 'main'),
    ('pucca', 247, 84, 10, 9.2, 'main'),
    ('tiled', 251, 57, 11, 6.6, 'main'),
    ('shed', 258, 41, 8.6, 5, 'main'),
    ('shed', 229, 61, 8.4, 5, 'main'),
    ('tiled', 312, 88, 10.8, 6.6, 'main'),
    ('pucca', 311, 47, 9.6, 9, 'main'),
    ('tiled', 241, -163, 11, 6.6, 'patel'),
    ('shed', 257, -182, 9, 5, 'main'),
    ('pucca', 240, -204, 10, 9, 'main'),
    ('tiled', 232, -224, 10.6, 6.6, 'main'),
    ('pucca', 231, -258, 9.8, 9, 'main'),
    ('tiled', 244, -285, 10.8, 6.4, 'main'),
    ('shed', 247, -303, 8.8, 5, 'main'),
):
    by_lane(t, x, y, w, d, i)
new5('tall', -107, -36, face(1, 0.03), 9.6, 10.4, pw=[246, 244, 240])  # white house at the end of the sandy court
for b in B:
    if b['t'] == 'tiled' and abs(b['x'] + 112.8) < 0.3 and abs(b['y'] + 28.6) < 0.3:
        b['x'], b['y'] = round(b['x'] - 0.6, 2), round(b['y'] + 1.9, 2)  # a step back from it
new5('huti', -151.2, -3.2, 0.3, 4.4, 4.0)  # two small white rooms in the big yard
new5('huti', -156.8, -7.4, 0.3, 4.4, 4.0)
for x, y in ((-172.4, 102.4), (-176.2, 92.8), (-172.6, 83.6)):  # the school's eight-sided classrooms
    new5('athkon', x, y, face(1, 0.1), 7.6, 7.6)

# the two temples
for b in [b for b in B if b['t'] == 'temple']:
    b.update(x=-316.0, y=299.0, r=round(face(1, 0), 4), w=9.6, d=19.2, open=1)
[p for p in PL if p['id'] == 'naklang'][0].update(x=-316.0, y=299.0)
new5('kaman', *NG, face(*NGF), 7.2, 0.9, sg='naklang')
new5('varando', -301.4, 313.2, face(0.02, -1), 13.6, 6.0, c=1)
new5('deri', -332.4, 301.4, face(1, 0), 2.8, 2.8)
new5('kundi', -302.6, 281.4, face(-0.6, 0.8), 3.2, 2.2)
new5('kuvo', -284.6, 315.6, 0.4, 3.6, 3.6)
new5('shed', -337.4, 247.4, face(-0.72, -0.69), 12, 5)
new5('huti', -326.6, 238.0, face(-0.72, -0.69), 4.4, 4.0)
for x, y, fx, fy in ((-309.5, 283.6, 0.4, 1), (-306.4, 285.4, -0.7, 0.7)):
    new5('bench', x, y, face(fx, fy), 1.7, 0.6)
q_ = [b for b in B if b['t'] == 'mandir' and b.get('c') == 3][0]
q_['x'], q_['y'] = sl(-0.6, -4.2)
q_.update(r=round(SR, 4), w=8.4, d=11.0)
[p for p in PL if p['id'] == 'shiv'][0].update(x=q_['x'], y=q_['y'])
new5('angan', *SC, SR, 17.0, 23.0)
new5('varando', *sl(11.1, 0.4), SR - math.pi / 2, 19.0, 4.8, c=0)
new5('huti', *sl(-4.4, 14.1), SR + math.pi, 6.4, 4.0)
for b in B:
    if b['t'] == 'hall':
        b.update(x=-154.6, y=198.6, r=round(SR, 4), w=9.6, d=6.4)
    if b['t'] == 'niche':
        b.update(x=-162.8, y=196.8, r=round(SR, 4))

# --- walls ---
CREAMW, OLDW = [250, 226, 190], [206, 200, 188]


def fence(p, h, c, k=None, gap=1.5):
    """a wall that stops short of every road"""
    g = LineString(p).difference(unary_union([RL[r['id']].buffer(r['w'] / 2 + gap) for r in R]))
    for q in g.geoms if g.geom_type == 'MultiLineString' else [g]:
        if q.length > 2:
            WALLS.append({**dict(p=dots(q.coords), h=h, c=c), **({'k': k} if k else {})})


fence(NWALL, 1.35, CREAMW, gap=0.3)
fence([(-163.4, 250), (-165.4, 231), (-172.3, 204), (-184.5, 178), (-184, 160), (-177, 148.6), (-147, 153.2)], 1.3, OLDW, 'old')  # garden of the Shiv temple
fence([(-163.4, 250), (-142, 245), (-121, 241), (-108, 222), (-107.4, 200), (-105.6, 195.4)], 1.2, OLDW, 'old')
YARD5 = Polygon([(-176, -2), (-165, 6), (-148, 9), (-126, -2), (-124, -12), (-130, -24), (-141, -21.5), (-158, -12)])
fence(
    [(-134, -25.6), (-141, -21.5), (-158, -12), (-176, -2), (-165, 6), (-148, 9), (-126, -2), (-124, -12), (-130, -24), (-132, -27)],
    1.6,
    BLOCK,
    'block',
    gap=1.0,
)
fence([(-150.6, 66.8), (-151.2, 55), (-155.4, 45), (-157.6, 31)], 1.4, BLOCK, 'block', gap=0.9)
fence([(-157.6, 66.6), (-157.8, 57), (-162.0, 47)], 1.4, [226, 216, 206], 'old', gap=0.9)
WALLS = [w for w in WALLS if not (w.get('k') == 'block' and abs(w['p'][0][0] + 85.25) < 0.1 and abs(w['p'][0][1] + 28.16) < 0.1)]
fence([(-83.2, -9.8), (-84.0, -17.9)], 1.15, BLOCK, 'block', gap=0.9)
WALLS += [  # the short sandy court off the main street, with its painted north side and the orange gate at the end
    dict(p=[[-85.4, -28.4], [-85.6, -31.2]], h=1.5, c=BLOCK, k='block'),
    dict(p=[[-85.6, -31.2], [-101, -30.4]], h=1.6, c=[216, 158, 122], k='posts'),
    dict(p=[[-101, -30.4], [-101, -33.6]], h=1.6, c=[240, 232, 220]),
    dict(p=[[-101, -33.6], [-101, -37.8]], h=1.75, c=[214, 112, 44], k='gate'),
    dict(p=[[-101, -37.8], [-101, -42]], h=1.6, c=[240, 232, 220]),
    dict(p=[[-101, -42], [-86.1, -41.6], [-86.5, -48.7]], h=1.5, c=BLOCK, k='block'),
]
fence(
    [tuple(q) for q in shifted(RL['app'], RL['app'].project(Point(-172, 116)), RL['app'].project(Point(-192, 84)), 4.4).simplify(0.3).coords]
    + [(-190.4, 77.2), (-166, 75.6)],
    1.45,
    [222, 150, 128],
    'brick',
    gap=1.2,
)
fence([(2.8, -31), (40, -27.6), (75, -29.5), (118, -36)], 1.3, OLDW, 'old')
fence([(3.2, -46.6), (28, -43.4), (57, -45)], 1.3, BLOCK, 'block')
fence([(-3.6, -5.4), (-3.2, 9), (12.6, 9.6), (13.4, -4.8), (9, -6.6)], 1.3, IRON_, 'rough')
fence([(12, -205), (28, -209), (30, -232), (8, -231), (6, -219)], 1.3, OLDW, 'old')
fence([(-150, -172), (-134, -169.5), (-130, -186), (-148, -192), (-154, -183)], 1.4, BLOCK, 'block')
W5 = [w for w in WALLS if LineString(w['p']).intersects(unary_union([RL[i].buffer(BY[i]['w'] / 2 + 0.2) for i in NOW if i != 'farm']))]
for w in W5:  # old walls across a new lane open there
    WALLS.remove(w)
    fence(w['p'], w['h'], w['c'], w.get('k'), gap=0.9)

# --- the fields of the working people: ploughed land, wheat being watered, the tube well between them ---
cen_ = lambda q, x, y: q.contains(Point(x, y))
PLOUGH = Polygon([(261, 410), (246.5, 483), (182, 482), (184, 407.5)])
BORE = Polygon([(236, 397), (262, 397), (262, 411), (236, 411)])
out_ = []
for c, q, a in FD:
    if cen_(q, 184, 444):
        out_ += [(c, big_(q.difference(PLOUGH.buffer(1.6))), a), (5, PLOUGH.difference(BORE.buffer(1)), a)]
        PA = a
    elif cen_(q, 186, 381):
        out_.append((3, big_(q.difference(BORE)), a))
    elif cen_(q, -981, 187):  # cumin beside the sandy road
        out_.append((2, q, a))
    else:
        out_.append((c, q, a))
FD = out_
new5('bor', 256.4, 406.6, face(-1, -0.05), 3.4, 3.2)  # pump room; the pipe and the tank stand in front of it
DRAIN = [[(246.6, 404.6), (236, 405.4), (222, 405.6), (203, 405.9), (180, 405.4), (150, 403.4)], [(203, 405.9), (202.6, 398), (201.4, 380), (200.6, 362)]]
WORK = dict(
    plough=dict(p=dots(PLOUGH.exterior.coords[:-1]), a=round(PA, 3)),
    drain=[dots(q) for q in DRAIN],
    folk=[  # who, what they do, where, which way they look (0 = south)
        *[['woman', 'weed', 232 + i * 2.7 + round(float(r5.uniform(-0.4, 0.4)), 1), 391.6 + round(float(r5.uniform(-0.7, 0.7)), 1), 0.1] for i in range(6)],
        ['man', 'dig', 204.4, 401.6, -1.5],
        ['dada', 'stand', 242.4, 401.8, 1.9],
        ['man', 'stand', 206.6, 407.9, 0.6],
        *[['woman', 'weed', -1022 + i * 3.1, 168 + round(float(r5.uniform(-0.8, 0.8)), 1), 0.25] for i in range(7)],
        ['dada', 'weed', -1026.5, 170.2, 0.3],
        ['dada', 'stand', -1008, 163, 2.6],
        *[['woman', 'pick', round(258.6 - i * 0.72, 1), round(444.6 + i * 3.5, 1), 1.4] for i in range(4)],  # castor beside the ploughed field
    ],
)
fold_ = unary_union([BORE] + [LineString(q).buffer(1.1) for q in DRAIN])
FD = [
    (c, p, a)
    for c, q, a in FD
    for p in (pieces(q.difference(LineString(DRAIN[0]).buffer(0.9)).buffer(-0.3).buffer(0.3), 300) if q.intersects(LineString(DRAIN[0]).buffer(0.9)) else [q])
]

# --- fields, trees, bushes, hedges and poles make room ---
house5 = unary_union([feet_(b, 3.2) for b in B if b['s'] in {q['s'] for q in B[-90:]} and b['t'] in GUESSED + ('huti',)])
cut5 = unary_union(
    [
        unary_union([wide_(i, 1.8) for i in NOW if i != 'farm']),
        RL['farm'].buffer(1.7 + 4.6).intersection(box(-600, -120, -340, 90)),
        house5,
        SYARD.buffer(4),
        NYARD,
    ]
)
FD = [(c, p, a) for c, q, a in FD for p in (pieces(q.difference(cut5).buffer(-0.8).buffer(0.8).simplify(0.5), 300) if q.intersects(cut5) else [q])]
stand5 = unary_union([feet_(b, 0.9) for b in B if b['x'] > -420 and b['t'] not in ('angan', 'khetar')])
clear5 = prep(
    unary_union(
        [
            unary_union([feet_(b, 0.6) for b in B if b['t'] == 'dhag' and b['x'] > -400]),
            hall5,
            SYARD.buffer(1),
            NYARD.buffer(2.5).difference(strip_),
            stand5.intersection(cut5.buffer(3)),
            WALL.buffer(0.5).intersection(ISLE.buffer(20)),
            was_.buffer(9),
            fold_,
            BORE.buffer(2),
            Polygon([(262, 380), (286, 380), (286, 411), (262, 411)]),
        ]
        + [LineString(w['p']).buffer(0.8) for w in WALLS if any(-420 < a < 330 and -320 < b < 340 for a, b in w['p'])]
    )
)
TR = [t for t in TR if not clear5.contains(Point(t[1], t[2]))]
BU = [t for t in BU if not clear5.contains(Point(t[1], t[2]))]
HG = [h for h in HG if not LineString(h).intersects(unary_union([hall5, house5, NYARD]))]
MESH = [m for m in MESH if not LineString(m).intersects(hall5)]
for run in PO:
    run['p'] = [
        q
        for q in run['p']
        if not (hall5.intersects(Point(q[0], q[1]).buffer(0.2)) or stand5.buffer(-0.7).contains(Point(q[0], q[1])) or NYARD.contains(Point(q[0], q[1])))
    ]
# the first stretch of the sandy road again
clear3 = prep(unary_union([wide_('farm', 1.0), wide_('west', 4), WALL.buffer(1.0)] + [feet_(b, 0.6) for b in B if b['x'] < -380]))
mouth = unary_union([wide_('west', 4)])
side(-384, -470, 1, 'low', 0.2, [(BAV, 26, 3.5, 0.5, 0.8)])
side(-396, -480, -1, 'low', 0.0, [(BAV, 40, 4, 0.5, 0.75)])  # the water comes close on this side
side(-470, -588, 1, 'baval', 0.35, [(BAV, 21, 3, 0.55, 0.85), (NEEM, 55, 4, 0.7, 0.9)])
side(-480, -588, -1, 'baval', 0.35, [(BAV, 24, 3, 0.5, 0.8)])

busy5 = prep(
    unary_union(
        [unary_union([RL[r['id']].buffer(r['w'] / 2 + 1.5) for r in R]), stand5, WALL.buffer(1.2), SYARD.buffer(1.5), BORE]
        + [LineString(w['p']).buffer(0.9) for w in WALLS]
    )
)
grown = [(t[1], t[2]) for t in TR if -420 < t[1] < 330 and -320 < t[2] < 340]


def grow(k, x, y, z, gap=3.0):
    if busy5.contains(Point(x, y)) or any(abs(a - x) < gap and abs(b - y) < gap for a, b in grown):
        return
    grown.append((x, y))
    TR.append((k, round(x, 2), round(y, 2), z, r5.random()))


def woods(p, tree_, bush, z=(0.6, 1.05), kinds_=(0, 0, 0, 1, 2)):
    """thorny baval: one tree on so many square metres, one bush on so many"""
    p = Polygon(p)
    x0, y0, x1, y1 = p.bounds
    for n, what in ((p.area / tree_, 1), (p.area / bush, 0)):
        for _ in range(int(n * (x1 - x0) * (y1 - y0) / p.area)):
            x, y = r5.uniform(x0, x1), r5.uniform(y0, y1)
            if not p.contains(Point(x, y)):
                continue
            if what:
                grow(int(r5.choice(kinds_)), x, y, r5.uniform(*z))
            elif not busy5.contains(Point(x, y)):
                BU.append((int(r5.choice([0, 0, 1, 1, 2, 3])), x, y, r5.uniform(0.6, 1.3), r5.random()))


woods([(-176, -150), (-150, -155), (-128, -159), (-100, -151), (-80, -142), (-72, -150), (-72, -240), (-172, -240)], 48, 15)
woods([(-74, -166), (-28, -164), (-14, -158), (2, -148), (32, -154), (56, -153), (-16, -180), (-22, -232), (-74, -236)], 48, 16)
woods([(9, -15.5), (38, -7), (62, -3.5), (64, -17), (40, -15), (12, -28)], 38, 13)
woods([(92, -5), (134, -15), (133, -36), (100, -30), (92, -14)], 42, 14)
woods([(14, 14), (36, 18), (60, 12), (112, 9), (112, 16), (60, 58), (40, 62), (8, 44)], 42, 14)
woods([(8, -34), (118, -38), (130, -64), (98, -50), (70, -46), (30, -41)], 90, 18)
woods([(-88, 156), (4, 207), (20, 200), (0, 170), (-20, 164), (-48, 170), (-84, 146)], 60, 20)
woods([(24, 176), (60, 172), (60, 226), (30, 216)], 110, 24)
woods(
    [(-260, 301), (-268, 292), (-300, 256), (-326, 228), (-352, 200), (-358, 208), (-330, 238), (-300, 264), (-276, 296)], 30, 9
)  # outside the south wall of the Naklang yard
for l_, a_, b_, sides in (
    ('van', 4, 210, (1, -1)),
    ('vagado', 6, 80, (-1,)),
    ('vadi', 4, 52, (1, -1)),
    ('khora', 6, 66, (1, -1)),
    ('kedi', 6, 60, (1, -1)),
):  # baval along the new tracks
    for sd in sides:
        s = a_
        while s < min(b_, RL[l_].length - 3):
            p, q = RL[l_].interpolate(s), RL[l_].interpolate(s + 1)
            for d0, d1, z0, z1 in ((0.6, 1.6, 0.5, 0.9), (2.0, 4.5, 0.8, 1.25)):
                d = (BY[l_]['w'] / 2 + 1.3 + r5.uniform(d0, d1)) * sd
                x, y = p.x - (q.y - p.y) * d, p.y + (q.x - p.x) * d
                if not busy5.contains(Point(x, y)):
                    BU.append((int(r5.choice([0, 0, 1, 2])), x, y, r5.uniform(z0, z1), r5.random()))
            if r5.random() < 0.22:
                d = (BY[l_]['w'] / 2 + 3.2 + r5.uniform(0, 2.5)) * sd
                grow(int(r5.choice([0, 0, 0, 1])), p.x - (q.y - p.y) * d, p.y + (q.x - p.x) * d, r5.uniform(0.65, 1.0), 4.0)
            s += r5.uniform(1.4, 3.0)
for x in (-86.4, -87.6, -89):  # thorn bushes behind the wall beside the main street
    for y in np.arange(-15.5, -8, 1.9):
        BU.append((int(r5.choice([0, 1])), x + r5.normal() * 0.2, y + r5.normal() * 0.3, r5.uniform(0.8, 1.2), r5.random()))
# trees of the Naklang yard: one big one with benches, a tall one, the rest along the west side
for k, x, y, z in (
    (1, -308.5, 288.2, 1.55),
    (2, -317.5, 272.5, 1.35),
    (1, -338, 308.5, 1.05),
    (1, -329.5, 293, 0.95),
    (0, -334, 277, 0.85),
    (1, -345, 285.5, 0.9),
    (0, -352, 296, 0.85),
    (0, -357, 304, 0.8),
    (1, -346, 318, 0.95),
    (2, -331, 323, 0.9),
    (0, -318, 325.4, 0.8),
    (1, -309.5, 322, 0.9),
    (0, -298, 322.4, 0.75),
    (1, -324, 257, 0.8),
    (0, -341, 269, 0.75),
    (0, -360, 288, 0.8),
):
    grow(k, x, y, z, 2.0)
for i in range(16):  # and a row of small plants along its south wall
    x, y = -286 - i * 2.25, 286.6 - i * 2.75
    if NYARD.buffer(-1.0).contains(Point(x, y)):
        BU.append((2 + i % 2, x + r5.normal() * 0.2, y + 1.2, r5.uniform(0.35, 0.55), r5.random()))
for _ in range(90):
    x, y = r5.uniform(-370, -318), r5.uniform(262, 330)
    if NYARD.buffer(-1.5).contains(Point(x, y)) and not busy5.contains(Point(x, y)) and Point(x, y).distance(Point(-316, 299)) > 15:
        BU.append((int(r5.integers(4)), x, y, r5.uniform(0.3, 0.75), r5.random()))
# the Shiv garden: a tree in the paved yard, more round it
TR.append((1, *sl(-5.6, 6.6), 0.95, r5.random()))
for k, x, y, z in (
    (1, -131, 224, 1.25),
    (0, -124, 216, 0.9),
    (1, -160, 239, 1.0),
    (0, -152, 238.5, 0.8),
    (1, -140, 236.5, 0.95),
    (2, -168, 214, 0.9),
    (1, -173, 190, 0.95),
    (0, -163, 184, 0.8),
    (1, -171, 162, 1.1),
    (0, -116, 204, 0.8),
    (1, -152, 164, 0.9),
    (1, 247, 399.6, 1.15),
):
    grow(k, x, y, z, 2.5)
for k, x, y, z in ((1, -168, 93, 0.7), (1, -181, 86.5, 0.75), (1, -169, 110, 0.85)):  # neems between the classrooms
    TR.append((k, x, y, z, r5.random()))
HERD += [
    ('cow', -146.5, -14.5),
    ('buffalo', -160.5, -2.6),
    ('buffalo', -163.6, -4.2),
    ('dada', -92.5, -34.2),
    ('man', -305.6, 306.4),
    ('woman', -298, 306.2),
    ('dada', -311.4, 281.4),
    ('woman', -150.2, 212.6),
]
HERD = [h for h in HERD if not (h[0] in ('cow', 'buffalo') and hall5.contains(Point(h[1], h[2])))]
TROD += [
    NYARD.buffer(-0.6),
    YARD5.buffer(-0.4),
    Polygon([(-84.5, -31.6), (-84.5, -41.4), (-100.8, -41.6), (-100.8, -30.8)]),
    BORE,
    Polygon([(6, 170), (20, 170), (17, 188), (4, 186)]),
    Polygon([(8, -210), (27, -211), (28, -230), (9, -230)]),
]
LEVEL += [NYARD.buffer(2), SYARD.buffer(4), BORE]

# ---- the house of whoever plays "Live here" --------------------------------------------------
# Made up, on 26 December 2026: a yard on the north lane, near the dairy, in place of three guessed houses.
# It is nobody's real house. What stands in it changes with the game (site/js/ghar.js). Last block again.
GHX, GHY, GHR = -11.1, 131.0, -1.654  # its front looks at the lane
GHAR = foot(GHX, GHY, 18.0, 17.0, GHR, 0)
gone6 = GHAR.buffer(1.2)
B = [b for b in B if not (b['t'] in GUESSED and feet_(b).intersects(gone6))]
HERD = [h for h in HERD if not gone6.contains(Point(h[1], h[2]))]
TR = [t for t in TR if not gone6.contains(Point(t[1], t[2]))]
BU = [t for t in BU if not gone6.contains(Point(t[1], t[2]))]
HG = [h for h in HG if not LineString(h).intersects(gone6)]
B.append(dict(t='maru', x=GHX, y=GHY, r=GHR, w=18.0, d=17.0, s=77))
gl = lambda x, z: (GHX + math.cos(GHR) * x + math.sin(GHR) * z, GHY + math.sin(GHR) * x - math.cos(GHR) * z)
TR.append((1, *gl(-6.7, 5.9), 0.8, 0.4))  # the neem in the yard
TROD.append(GHAR.buffer(1.6))
LEVEL.append(GHAR.buffer(5))

# ---- the sandy road beside the talav ----------------------------------------------------------
# On 26 December 2026 Vipul said that no trees stand by the road there; they come only further on. From above it is the same:
# bare grazing land on both sides as far as the track to the north, one thicket behind Bhajanpuri. Last block again.
r7 = np.random.default_rng(712)
OPEN7 = LineString([q[:2] for q in fr['p'] if -694 < q[0] < -366]).buffer(46, cap_style='flat')
GRASS7 = OPEN7.buffer(60).intersection(box(-690, -140, -372, 200))
gone7 = prep(OPEN7)
TR = [t for t in TR if not gone7.contains(Point(t[1], t[2]))]
BU = [t for t in BU if not gone7.contains(Point(t[1], t[2]))]
HG = [h for h in HG if not LineString(h).intersects(OPEN7)]
FD = [((6 if r7.random() < 0.7 else 5) if q.centroid.within(GRASS7) else c, q, a) for c, q, a in FD]
s7 = at_x(-690)
BANKS = [b for b in BANKS if not (b['r'] == 'farm' and b['a'] < s7)]
stand7 = prep(
    unary_union(
        [wide_('farm', 1.4), wide_('west', 3), WALL.buffer(1.0)]
        + [w[1].buffer(1.0) for w in WATERS]
        + [feet_(b, 1.0) for b in B if -700 < b['x'] < -360 and abs(b['y']) < 160]
    )
)
for _ in range(230):  # tufts and low scrub, knee-high, thinly spread
    p = LineString([q[:2] for q in fr['p'] if -694 < q[0] < -366]).interpolate(r7.random(), normalized=True)
    x, y = p.x + r7.normal() * 15, p.y + r7.normal() * 15
    if not stand7.contains(Point(x, y)):
        BU.append((2 + int(r7.integers(2)), x, y, r7.uniform(0.16, 0.34), r7.random()))
for x, y in zip(r7.uniform(-524, -470, 60), r7.uniform(-72, -34, 60)):  # the thicket
    if ((x + 497) / 27) ** 2 + ((y + 53) / 18) ** 2 < 1 and not stand7.contains(Point(x, y)):
        (TR if r7.random() < 0.4 else BU).append((0, x, y, r7.uniform(0.6, 0.95), r7.random()))

# ---- the corner where the village road leaves the Tharad-Nagla road ----------------------------
# From Vipul's picture of 26 December 2026: pan parlour and yellow shelter stand in the fork and look at the junction,
# the shop on the side of the main road, the tree and the bench before the shelter. By eye and rounded.
JX, JY = fork7 = RL['app'].coords[0]
cu, cv = (math.sin(math.radians(35)), math.cos(math.radians(35)))  # from the shops to the junction
kn = lambda s, d: (JX - cu * d - cv * s, JY - cv * d + cu * s)  # s = to the right along the fronts, d = away from the junction
for t, s, d, w, dd in (('parlour', -5.3, 18.8, 4.6, 5.0), ('shelter', 1.2, 20.2, 7.6, 4.4)):
    b = [q for q in B if q['t'] == t][0]
    b['x'], b['y'] = (round(v, 2) for v in kn(s, d))
    b['r'], b['w'], b['d'] = round(face(cu, cv), 4), w, dd
    if t == 'parlour':
        q = [q for q in PL if q['id'] == t][0]
        q['x'], q['y'] = round(b['x'], 1), round(b['y'], 1)
FRONT7 = Polygon([kn(-1.2, 4.6), kn(-7.9, 13.5), kn(-8.2, 21.8), kn(5.6, 22.8), kn(5.4, 17), kn(2.2, 10)])
gone8 = FRONT7.union(unary_union([feet_(b, 0.7) for b in B if b['t'] in ('parlour', 'shelter')]))
was8 = box(271, 326, 288.4, 353).difference(gone8.buffer(0.6))  # where they stood before: baval, as all along this road
TR = [t for t in TR if not gone8.buffer(0.8).contains(Point(t[1], t[2])) and not (t[1], t[2]) == (279, 352.5)]
BU = [t for t in BU if not gone8.contains(Point(t[1], t[2]))]
TR += [(3, *kn(3.6, 15.0), 0.5, 0.35), (1, *kn(2.0, 25.2), 0.86, 0.6), (0, *kn(-4.5, 25.5), 0.62, 0.2)]
edge7 = prep(unary_union([wide_('main', 1.6), wide_('app', 1.4)]))
for x, y in zip(r7.uniform(271, 289, 150), r7.uniform(326, 356, 150)):
    if was8.contains(Point(x, y)) and not edge7.contains(Point(x, y)):
        (TR if r7.random() < 0.13 else BU).append((0, x, y, r7.uniform(0.6, 0.95), r7.random()))

# ---- walls, gates and houses that nearly touch are joined, but never across a lane ----
LANES = unary_union([RL[r['id']].buffer(r['w'] / 2 + 0.25) for r in R])
SOFT = {
    'vado',
    'thambh',
    'kanta',
    'kothar',
    'dhag',
    'huti',
    'bench',
    'thor',
    'aakdo',
    'thunth',
    'falka',
    'khetar',
    'home',
    'jhampo',
    'tank',
    'chowk',
    'angan',
    'kuvo',
    'kundi',
    'deri',
    'bor',
    'athkon',
    'varando',
    'ghar',
}
HOUSE = [(b['t'], foot(b['x'], b['y'], b['w'], b['d'], b['r'], 0)) for b in B if b['t'] not in SOFT]
free = lambda a, b: not LineString([a, b]).intersects(LANES)


def lead(w, e, q):
    """the end e (0 or -1) of wall w goes on to q: straight on it only gets longer, else a short piece is added"""
    p = w['p']
    a, b = np.array(p[e]), np.array(p[1 if e == 0 else -2])
    u, v = a - b, np.array(q) - a
    q = [round(float(q[0]), 2), round(float(q[1]), 2)]
    if 'sg' in w or w.get('k') == 'gate' or u @ v > 0.93 * np.hypot(*u) * np.hypot(*v):
        p[e] = q
    elif e == 0:
        p.insert(0, q)
    else:
        p.append(q)


ends = lambda: [(i, e) for i, w in enumerate(WALLS) for e in (0, -1)]
gap = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])
stiff = lambda w: 2 if w.get('k') in ('gate', 'bars') else 1 if 'sg' in w else 0  # a gate keeps its width, a painted board its place
for d, i, e, j, f in sorted((gap(WALLS[i]['p'][e], WALLS[j]['p'][f]), i, e, j, f) for i, e in ends() for j, f in ends() if i < j):
    a, b = WALLS[i]['p'][e], WALLS[j]['p'][f]
    if 0.02 < gap(a, b) < 2.3 and free(a, b):
        lead(WALLS[i], e, b) if stiff(WALLS[i]) <= stiff(WALLS[j]) else lead(WALLS[j], f, a)
for i, e in ends():
    a, b = np.array(WALLS[i]['p'][e]), np.array(WALLS[i]['p'][1 if e == 0 else -2])
    if any(gap(a, q) < 0.05 for j, w in enumerate(WALLS) if j != i for q in w['p']):
        continue  # already goes on as another wall
    u = (a - b) / np.hypot(*(a - b))
    best = None
    for t, g in HOUSE:
        if not 0.12 < g.distance(Point(a)) < 2.7:
            continue
        on = LineString([a, a + u * 3]).intersection(g)  # straight on, or else the shortest way
        q = np.array(on.coords[0] if on.geom_type == 'LineString' and len(on.coords) else g.exterior.interpolate(g.exterior.project(Point(a))).coords[0])
        if free(a, q) and (best is None or gap(a, q) < best[0]):
            best = (gap(a, q), q + (q - a) / gap(a, q) * 0.08, t)
    if best:
        lead(WALLS[i], e, best[1])
        print('wall', i, WALLS[i].get('k', 'plain'), 'joined to', best[2], round(best[0], 2), 'm')
# ---- write ------------------------------------------------------------
b64 = lambda a: base64.b64encode(np.asarray(a).tobytes()).decode()


def pack(L):
    a = np.array([[t[1] * 8, t[2] * 8] for t in L]).round().astype('<i2')
    b = np.array([[t[0], round(t[3] * 200), round(t[4] * 255)] for t in L]).clip(0, 255).astype('u1')
    return dict(n=len(L), p=b64(a), d=b64(b))


f1 = lambda p: [[round(float(v), 1) for v in q] for q in p]
OUT = dict(
    ext=EXT,
    roads=[
        dict(
            id=r['id'],
            k=r['k'],
            w=r['w'],
            en=r['en'],
            gu=r['gu'],
            p=[[round(float(a), 2), round(float(b), 2), round(float(c), 2)] for a, b, c in r['p']],
            **{k: r[k] for k in ('br', 'med', 'sand', 'deep') if k in r},
        )
        for r in R
    ],
    b=B,
    places=PL,
    trees=pack(TR),
    bushes=pack(BU),
    fields=[dict(c=c, a=round(a, 3), p=f1(q.exterior.coords[:-1])) for c, q, a in FD],
    hedges=HG,
    poles=PO,
    waters=[dict(id=i, p=f1(g.simplify(0.5).exterior.coords[:-1]), **({'l': 1} if i == 'khet' else {})) for i, g in WATERS],
    canals=[dict(id=c['id'], hw=c['hw'], p=f1(c['p'])) for c in CANALS],
    sand=f1(SAND.simplify(1).exterior.coords[:-1]),
    walls=WALLS,
    yards=[
        [[round(v, 1) for v in q] for q in GY.exterior.coords[:-1]],
        [(-149, 193), (-135, 193), (-134, 207), (-148, 208)],
        [(round(x, 1), round(y, 1)) for x, y in FRONT7.exterior.coords[:-1]],
        [(270, 412), (287, 412), (287, 432), (270, 432)],
    ],
    herd=HERD,
    trod=[f1(g.exterior.coords[:-1]) for g in TROD],
    banks=BANKS,
    mesh=MESH,
    nets=[[[round(v, 2) for v in q] for q in n] for n in NETS],
    work=WORK,
    level=[f1(g.exterior.coords[:-1]) for g in LEVEL],
    banyan=[round(v, 1) for v in BAN],
    chowk=[-106, 112],
    core=f1(core.simplify(2).exterior.coords[:-1]),
)
OUTFILE = os.path.join(HERE, 'village.json')
with open(OUTFILE, 'w', encoding='utf-8') as f:
    json.dump(OUT, f, separators=(',', ':'), ensure_ascii=False)
print('wrote', os.path.normpath(OUTFILE), os.path.getsize(OUTFILE) // 1024, 'KB')
