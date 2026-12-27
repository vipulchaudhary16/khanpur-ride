"""Step 2. Lays out Bhabhar, Sanva and the land between and writes site/bhabhar/village.json.

Real, from open data (see README.md next to this file): the main roads and town streets, the railway,
where houses stand and how big and high they are, big power towers, trees, field edges, ponds.
Worked out: Sanva's inner lanes (from the gaps between houses), which crop a field carries (from how
green it is on two dates).
Guessed: what a house looks like and is used for, everything named GUESS below.

Distances are metres from the Bhabhar map point (71.59761 E, 24.07015 N): x = east, y = north.

    python3 map/bhabhar/layout.py      then      python3 map/bhabhar/ground.py
"""

import math, os, sys, time, zlib
from collections import Counter
import numpy as np, cv2, shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge, nearest_points, substring, unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..')]
import common
from common import Box, b64, chance, dice, neighbours
from roads import EXT, RANK, clear, ends_snap, flows, gaps, load, net, prune, smooth
from houses import apart, boxes, fronts, off_roads, rows
from seen import LAND, LINES, ROADS as KNOWN, SEEN, THINGS as STANDS
from yards import Yards, pack

T0 = time.time()
tick = lambda n: print('  %-9s %5.1f s' % (n, time.time() - T0))
line = lambda r: LineString(r['p'][:, :2])
big = lambda g: max(g.geoms, key=lambda q: q.area) if g.geom_type in ('MultiPolygon', 'GeometryCollection') else g

# ---- houses, first look ----------------------------------------------------
RAW = []
for c, h in load('houses.json.gz'):
    p = Polygon(c)
    p = p if p.is_valid else p.buffer(0)
    RAW += [(q, h) for q in getattr(p, 'geoms', [p]) if q.area > 5]
FP = [q for q, _ in RAW]
FT = STRtree(FP)

# ---- roads -------------------------------------------------------------------
KIND = dict(
    trunk=('hwy', 10.5),
    primary=('hwy', 9.0),
    secondary=('rural', 7.0),
    tertiary=('rural', 5.8),
    unclassified=('village', 4.4),
    pmgsy=('village', 4.0),
    residential=('cc', 4.6),
    service=('cc', 4.4),
    unknown=('dirt', 3.4),
    track=('dirt', 3.2),
)
SEG = load('roads.json.gz')
R = net(ends_snap([r for r in SEG if r['c'] != 'standard_gauge'], 5))
R = [r for r in R if LineString(r['p']).length > (14 if RANK[r['c']] > 4 else 1)]
town = big(unary_union([q.buffer(16) for q in FP if -760 < q.centroid.x < 1000 and -980 < q.centroid.y < 1420]).buffer(-8))
TOWN = Polygon(town.exterior)


def seen_roads(reach):
    """width and surface that somebody has seen, for the road nearest to the spot"""
    for q in KNOWN[:]:
        d, _, r = min((LineString(r['p']).distance(Point(q['x'], q['y'])), i, r) for i, r in enumerate(R))
        if d < reach:
            if q.get('gone'):
                R[:] = [a for a in R if a is not r]
                KNOWN.remove(q)
                continue
            r['seen'] = {k: q[k] for k in ('k', 'w', 'kerb') if k in q}
            if 'to' in q:  # cut in two there; what lies beyond is another road
                g = LineString(r['p'])
                s = g.project(Point(q['to']))
                two = sorted((substring(g, 0, s), substring(g, s, g.length)), key=lambda l: l.distance(Point(q['x'], q['y'])))
                R.append({k: v for k, v in r.items() if k != 'seen'} | dict(p=list(two[1].coords)))
                r['p'] = list(two[0].coords)
            KNOWN.remove(q)
    for r in R:
        r.update(r.get('seen', {}))


for r in R:
    r['k'], r['w'] = KIND[r['c']]
seen_roads(6)
for r in R:
    r['p'] = clear(smooth(r['p'], 5), r['w'] / 2, 16 if r['c'] == 'tertiary' else 8, FT, FP)
    inside = np.mean([TOWN.contains(Point(q)) for q in r['p'][::4]])
    if r['c'] in ('residential', 'service', 'unknown') and inside < 0.4:
        r['k'], r['w'] = ('dirt', 3.6)  # farm tracks and lanes outside the town are earth
    elif r['c'] == 'unknown':
        r['k'], r['w'] = ('cc', 3.8)


def touch(R, d=9.0):
    """after sliding roads sideways, put every end back on the road it belongs to"""
    G = [LineString(r['p']) for r in R]
    T = STRtree(G)
    for i, r in enumerate(R):
        for e in (0, -1):
            p = Point(r['p'][e])
            c = [(G[j].distance(p), j) for j in T.query(p.buffer(d + 2)) if j != i]
            c = [q for q in c if q[0] < d]
            if c:
                j = min(c)[1]
                s = G[j].project(p)
                q = G[j].interpolate(s)
                n = len(r['p'])
                m = min(6, n)
                v = np.array([q.x - p.x, q.y - p.y])
                for a in range(m):  # ease the last few points over instead of making a kink
                    r['p'][a if e == 0 else n - 1 - a] += v * (1 - a / m)
                G[i] = LineString(r['p'])


touch(R)
# lanes in the villages, from the gaps between houses
VIL = dict(sanva=((-6370, -1100), 720, 34, 26), vaghpura=((-5180, -1130), 620, 30, 30), abala=((-4760, 1150), 560, 26, 28), old=((150, -350), 760, 12, 18))
ZONE = {}
fixed = unary_union([LineString(r['p']) for r in R])
lanes = np.random.default_rng(385320)
for v, (cen, rad, need, short) in VIL.items():
    near = [q for q in FP if q.centroid.distance(Point(cen)) < rad]
    z = Polygon(big(unary_union([q.buffer(15) for q in near]).buffer(-9)).exterior)
    ZONE[v] = z
    G, wide = gaps(near, R, z)
    F, on, _ = flows(G, wide, [q.centroid for q in near if z.contains(q.centroid)], fixed, lanes)
    keep = [LineString(g) for g, f, o in zip(G, F, on) if f >= need and not o]
    M = linemerge(keep)
    L = prune([list(g.coords) for g in getattr(M, 'geoms', [M])], fixed, short)
    n = 0
    for l in L:
        g = LineString(l)
        if g.length < 12 or np.mean([fixed.distance(Point(q)) for q in l]) < 4:
            continue
        w = float(np.clip(np.median([wide(q) for q in l]) - 1.0, 2.4, 3.6))
        p = smooth(list(g.simplify(1.3).coords), 4.5)
        R.append(dict(c='gap', n=None, s='gap', k='cc' if v == 'old' else 'lane', w=round(w, 1), p=p, v=v))
        n += 1
    print(v, 'zone', round(z.area / 1e4, 1), 'ha, lanes', n)
touch(R, 6.5)
R = [r for r in R if LineString(r['p']).length > 9]
seen_roads(20)
if KNOWN:
    print('NO ROAD NEAR', KNOWN)
NAMED = [  # id, a point on the road, English, Gujarati
    ('nh', (400, 320), 'State Highway 72', 'સ્ટેટ હાઇવે ૭૨'),
    ('nhe', (1400, 600), 'State Highway 72', 'સ્ટેટ હાઇવે ૭૨'),
    ('nhs', (-690, -600), 'National Highway 68, to Radhanpur', 'નેશનલ હાઇવે ૬૮'),
    ('suigam', (-2500, 700), 'Suigam highway', 'સુઈગામ હાઇવે'),
    ('morwada', (-3000, -1050), 'Morwada road', 'મોરવાડા રોડ'),
    ('vav', (-50, 607), 'Vav road', 'વાવ રોડ'),
    ('sanva', (-5700, 0), 'Sanva road', 'સનવા રોડ'),
    ('terwada', (1500, -560), 'Terwada road', 'તેરવાડા રોડ'),
    ('station', (1500, -450), 'Railway station road', 'રેલવે સ્ટેશન રોડ'),
]
for id, at, en, gu in NAMED:
    c = [r for r in R if 'id' not in r and RANK[r['c']] < 4]
    r = min(c, key=lambda r: LineString(r['p']).distance(Point(at)))
    r['id'], r['en'], r['gu'] = id, en, gu
# GUESS: the last 30 m to the station. The mapped road stops short of it, so it is carried on to an open forecourt, past the trees
t = next(r for r in R if r.get('id') == 'terwada')
way = [np.array(q, float) for q in ((1744, -567.6), (1753, -565.4), (1762, -565.4))]
t['p'] = [*t['p'], *way] if math.dist(t['p'][-1], way[0]) < math.dist(t['p'][0], way[0]) else [*way[::-1], *t['p']]
# The cow circle, as seen in December 2025: no built round-about, but one wide, dusty sheet of tar without any lines where the
# road from Radhanpur meets the highway. The cow's roofed platform stands in the mouth of that road, a few metres south of the
# highway, and traffic passes it on both sides. For the drivers it is a ring they follow clockwise (its points run that way
# round, and close.)
CIRCLE, CR = (-809.0, 306.0), 9.6  # its middle, and how far from there the middle of the ring is
for r in R:
    if r.get('id') in ('nh', 'nhs', 'suigam'):
        g = LineString(r['p']).difference(Point(CIRCLE).buffer(CR, 64))
        r['p'] = [np.array(q) for q in max(getattr(g, 'geoms', [g]), key=lambda q: q.length).coords]
R.append(
    dict(
        c='trunk',
        n=None,
        s='ring',
        k='hwy',
        w=11.4,
        bare=1,
        id='circle',
        en='Cow circle',
        gu='ગાય સર્કલ',
        loop=1,
        v='town',
        p=[np.array([CIRCLE[0] + CR * math.cos(a), CIRCLE[1] + CR * math.sin(a)]) for a in np.linspace(math.pi / 2, -1.5 * math.pi, 49)],
    )
)
ROUND = {v: prep(z.simplify(3).buffer(80)) for v, z in ZONE.items() if v != 'old'}
TOWN60 = prep(TOWN.simplify(3).buffer(60))
for i, r in enumerate([r for r in R if 'id' not in r]):
    v = r.get('v') or next((v for v, z in ROUND.items() if z.intersects(LineString(r['p']))), None)
    r['id'] = 'r%d' % i
    r['en'], r['gu'] = dict(sanva=('Sanva', 'સનવા'), vaghpura=('Vaghpura', 'વાઘપુરા'), abala=('Abala', 'અબાળા')).get(
        v, ('Bhabhar', 'ભાભર') if TOWN60.contains(LineString(r['p']).centroid) else ('Farm track', 'ખેતરનો રસ્તો')
    )
R.sort(key=lambda r: (not r.get('loop'), {'hwy': 0, 'rural': 1, 'village': 2, 'cc': 3, 'lane': 4, 'dirt': 5}[r['k']], -len(r['p'])))
RL = {r['id']: LineString(r['p']) for r in R}
print('roads', len(R), Counter(r['k'] for r in R), round(sum(g.length for g in RL.values()) / 1000, 1), 'km')

tick('roads')
# ---- railway -------------------------------------------------------------------
RAIL = smooth(max((r['p'] for r in SEG if r['c'] == 'standard_gauge'), key=len), 12, 2)
RAIL = RAIL if RAIL[0][1] < RAIL[-1][1] else RAIL[::-1]
rail = LineString(RAIL)
for r in R:
    if rail.intersects(LineString(r['p'])):
        print(
            'railway crosses',
            r['id'],
            r['k'],
            [tuple(round(v) for v in p.coords[0]) for p in getattr(rail.intersection(LineString(r['p'])), 'geoms', [rail.intersection(LineString(r['p']))])],
        )

if __name__ == '__main__' and '--roads' in sys.argv:
    im = np.full((1408, 4096, 3), 245, np.uint8)
    f = lambda c: np.round((np.array([[x - EXT[0], EXT[3] - y] for x, y in c]) * 0.4 * 16)).astype(np.int32)
    for q in FP:
        cv2.fillPoly(im, [f(q.exterior.coords)], (150, 160, 190), cv2.LINE_AA, 4)
    pal = dict(hwy=(0, 0, 200), rural=(200, 80, 0), village=(0, 120, 120), cc=(90, 90, 90), lane=(40, 150, 40), dirt=(60, 130, 190))
    for r in R[::-1]:
        cv2.polylines(im, [f(r['p'])], False, pal[r['k']], max(1, round(r['w'] * 0.4)), cv2.LINE_AA, 4)
    cv2.polylines(im, [f(RAIL)], False, (0, 0, 0), 3, cv2.LINE_AA, 4)
    cv2.imwrite(sys.argv[-1], im)
    sys.exit()

# ---- houses --------------------------------------------------------------------
B = []
for q, h in RAW:
    B += boxes(q, h)
B = apart(B)
GOWS = Polygon([(-4350, 1290), (-3900, 1290), (-3350, 700), (-3350, 380), (-3950, 420), (-4350, 1000)])  # the two gaushalas
YARD = Polygon([(660, 335), (965, 345), (965, 60), (840, -60), (690, -110), (640, 60)])  # market yard: long sheds
ZP = {v: prep(z.simplify(2).buffer(12)) for v, z in ZONE.items() if v != 'old'}
TP = prep(TOWN.simplify(2).buffer(12))
for q in SEEN:
    r = math.pi - math.radians(q.get('front', 0))
    if q.get('new'):
        B.append(Box(q['x'], q['y'], q['w'], q['d'], r))
    b = min(B, key=lambda b: math.hypot(b.x - q['x'], b.y - q['y']))
    if q.get('gone'):
        B.remove(b)
        continue
    b.seen = {k: v for k, v in q.items() if k not in ('x', 'y', 'new')}
    if 'front' in q:
        b.turn(max(range(4), key=lambda k: math.cos(b.r + k * math.pi / 2 - r)))
for b in B:
    p = Point(b.x, b.y)
    b.area = b.w * b.d
    b.zone = next((v for v, z in ZP.items() if z.contains(p)), None) or (
        'gow' if GOWS.contains(p) else 'yard' if YARD.contains(p) else 'town' if TP.contains(p) else 'farm'
    )
print('zones', Counter(b.zone for b in B))

tick('boxes')
# ---- landmarks -----------------------------------------------------------------
LM, PL, WALLS, YARDS = [], [], [], []
angle = lambda nx, ny: math.atan2(nx, -ny)  # turn of a house whose front looks towards nx, ny
ALLG = [LineString(r['p']) for r in R]
ALLT = STRtree(ALLG)


def nearest_road(x, y, ids=None, reach=80):
    c = [(ALLG[j].distance(Point(x, y)), j) for j in ALLT.query(Point(x, y).buffer(reach)) if ids is None or R[j]['id'] in ids]
    if not c:
        return None
    d, j = min(c)
    q = ALLG[j].interpolate(ALLG[j].project(Point(x, y)))
    return d, j, q.x, q.y


def place(id, en, gu, x, y):
    PL.append(dict(id=id, en=en, gu=gu, x=round(x, 1), y=round(y, 1)))


OPEN = []  # ground kept free of houses, trees and bushes: where buses turn, the station's platform


def mark(id, t, x, y, en='', gu='', w=None, d=None, r=None, f=None, face=None, clear_=1.5, show=True, front=0, **k):
    """a landmark: on the real building nearest to x, y - or, with w and d given, on this very spot; front = metres kept open before it"""
    global B
    if w is None:
        b = min((b for b in B if not b.keep and b.area > 40), key=lambda b: math.hypot(b.x - x, b.y - y))
        q = Box(b.x, b.y, b.w, b.d, b.r, b.h)
        q.zone = b.zone
    else:
        q = Box(x, y, w, d, 0.0, 4.0)
        q.zone = 'farm'
    n = nearest_road(q.x, q.y, face)
    if r is not None:
        q.r = r
    elif w is not None:
        q.r = angle(n[2] - q.x, n[3] - q.y) if n else 0.0
    elif n:  # turn the side that faces the road best to the front, long side first
        k_ = max(
            range(4),
            key=lambda i: (
                math.sin(q.r + i * math.pi / 2) * (n[2] - q.x) - math.cos(q.r + i * math.pi / 2) * (n[3] - q.y) + (8 if (i % 2 == 0) == (q.w >= q.d) else 0)
            ),
        )
        q.turn(k_)
    q.t, q.keep, q.f = t, True, f or max(1, int(round((q.h - 0.4) / 3.3)))
    q.sg = k.pop('sg', None)
    z = q.poly(clear_)
    B = [b for b in B if b.keep or z.intersection(b.poly()).area < 0.18 * b.area]
    if front:
        o = Polygon(
            [
                q.local(u, v)
                for u, v in ((-q.w / 2 - 3, q.d / 2 - 1), (q.w / 2 + 3, q.d / 2 - 1), (q.w / 2 + 3, q.d / 2 + front), (-q.w / 2 - 3, q.d / 2 + front))
            ]
        )
        OPEN.append(o)
        YARDS.append([[round(v, 1) for v in c] for c in o.exterior.coords[:4]])
        B = [b for b in B if b.keep or not o.intersects(b.poly())]
    B.append(q)
    e = dict(
        t=t,
        x=round(q.x, 2),
        y=round(q.y, 2),
        r=round(math.atan2(math.sin(q.r), math.cos(q.r)), 4),
        w=round(q.w, 2),
        d=round(q.d, 2),
        f=q.f,
        s=zlib.crc32(id.encode()) % 99999,
        **({'sg': q.sg} if q.sg else {}),
        **k,
    )
    LM.append(e)
    if en and show:
        place(id, en, gu, q.x, q.y)
    return e


# Bhabhar. Real spots: map data names them or the government's list of public buildings does.
mark('nagar', 'govt', 145, -35, 'Nagarpalika', 'ભાભર નગરપાલિકા', sg='nagar', f=2)
mark('derasar', 'derasar', 274, -203, 'Jain derasar', 'જૈન દેરાસર', sg='derasar')
mark(
    'jalaram', 'temple', -187.8, 464.6, 'Jalaram temple', 'જલારામ મંદિર', w=20, d=21, sg='jalaram'
)  # the mark is on the edge of the road: the open ground and houses west of it
mark('ramji', 'mandir', 24, -207, 'Ramji temple', 'રામજી મંદિર', w=10, d=13, c=1, sg='ramji')
mark('gayatri', 'mandir', -457.8, 223.6, 'Gayatri temple', 'ગાયત્રી મંદિર', w=9, d=12, c=2, sg='gayatri', face=['nh'])
mark('adarsh', 'sch', 47, -10, 'Adarsh High School', 'આદર્શ હાઈસ્કૂલ', sg='adarsh', f=3)
mark('school1', 'sch', 156, -287, 'Government school no. 1', 'સરકારી શાળા નં. ૧', sg='school1', f=2)
mark('sarvodayb', 'sch', -242, -5, 'Sarvoday school', 'સર્વોદય વિદ્યામંદિર', sg='sarvodayb', f=2)
mark('model', 'sch', -139, -1329, 'Model School', 'મોડેલ સ્કૂલ', sg='model', f=3)
mark('model2', 'sch', -52, -1347, f=2)
mark('chc', 'govt', -712, 106, 'Government hospital', 'સરકારી દવાખાનું', sg='chc', f=1)
mark('eye', 'govt', 66, 578, 'Eye hospital', 'આંખની હોસ્પિટલ', sg='eye', f=2)
mark('library', 'govt', -15, 561, 'Taluka library', 'તાલુકા પુસ્તકાલય', sg='library', f=2)
mark('post', 'govt', 465, -86, 'Post office', 'પોસ્ટ ઓફિસ', sg='post', f=1)
mark('tank', 'esr', 272, 164, 'Big water tank', 'પાણીની ટાંકી', w=13, d=13, f=1)
mark(
    'station',
    'station',
    1789,
    -574,
    'Bhabhar railway station',
    'ભાભર રેલવે સ્ટેશન',
    w=36,
    d=11,
    r=angle(-math.sin(math.radians(73)), math.cos(math.radians(73))),
    sg='station',
    f=1,
)
mark('sub', 'subst', -512, -1068, 'Power substation', 'વીજ સબસ્ટેશન', w=52, d=40, face=['nhs'], clear_=0)
mark('pump', 'pump', 1372, 611, 'Petrol pump', 'પેટ્રોલ પંપ', w=26, d=20, sg='pump', face=['nhe'], clear_=3, front=5)
mark('apmc', 'toran2', 742, 350, 'Market yard (APMC)', 'માર્કેટ યાર્ડ', w=12, d=2.2, sg='apmc', face=['nh'], clear_=0.5)
mark('latigate', 'stonegate', -82.2, 170, w=8.6, d=1.6, r=angle(0, 1), sg='latigate', clear_=0.5)  # seen in Street View, its board is made up
mark('bus', 'busst', 836, 465.5, 'Bus stand', 'બસ સ્ટેન્ડ', w=30, d=12, sg='bus', face=['nh'], clear_=2, front=17)
mark('vishram', 'vishram', -797.5, 236, w=8.8, d=4.4, r=angle(-1, 0), clear_=0.5)  # waiting shelter, seen in Street View
mark('cow', 'cowcirc', *CIRCLE, 'Cow circle', 'ગાય સર્કલ', w=5.6, d=5.6, r=0.0, clear_=12)
mark('harigau', 'toran2', -3905, 900, 'Haridham gaushala', 'હરિધામ ગૌશાળા', w=9, d=2, sg='harigau', face=['suigam'], clear_=0.5)
mark('jalgau', 'toran2', -4235, 960, 'Jalaram gaushala', 'જલારામ ગૌશાળા', w=9, d=2, sg='jalgau', face=['suigam'], clear_=0.5)
# the platform: a long strip beside the line, on the station's side
s0 = rail.project(Point(1789, -574))
PLAT = LineString([rail.interpolate(s) for s in np.arange(s0 - 122, s0 + 123, 8)])
side = PLAT.buffer(13.5, cap_style=2, single_sided=True)
side = side if side.distance(Point(1789, -574)) < 12 else PLAT.buffer(-13.5, cap_style=2, single_sided=True)
OPEN.append(side)
B = [b for b in B if b.keep or side.intersection(b.poly()).area < 0.12 * b.area]
YARDS.append([[1722, -588], [1738, -548], [1764, -535], [1800, -508], [1836, -504], [1786, -672], [1768, -668], [1762, -622]])
# names people use for parts of the bazaar, from the addresses in the open place data
place('tirupati', 'Tirupati Market', 'તિરુપતિ માર્કેટ', -133, 56)
# seen in Street View: one market in three blocks round an earth square; the middle one points at the bazaar road. How deep they go is a GUESS
mark('tmkt1', 'mktblk', -149.5, 55, w=9.5, d=23, r=angle(1, 0), f=2, clear_=0.5, cut=[2.8, 2.8], sh='flr')
mark('tmkt2', 'mktblk', -150, 85.5, w=22, d=24, r=angle(0, -1), f=2, clear_=0.3, cut=[3.4, 0], sh='fr')
mark('tmkt3', 'mktblk', -146.2, 23.8, w=25, d=22.4, r=angle(0, 1), f=2, clear_=0.3, cut=[0, 6], sh='fl')
mark('mast3', 'mast2', -163.5, 33, w=3.4, d=3.4, r=0.2, clear_=0.3)
place('soni', 'Soni bazaar', 'સોની બજાર', 50, -205)
place('lati', 'Lati bazaar', 'લાટી બજાર', -91, 163)
place('azad', 'Azad Chowk', 'આઝાદ ચોક', 39, -1)
# Sanva. Real spots: gram panchayat, high school, pond. The rest of the village's landmarks are still to come from its people.
mark('panch', 'panch2', -6460, -865.5, 'Sanva gram panchayat', 'સનવા ગ્રામ પંચાયત', w=12.4, d=11, f=2, r=angle(-1, 0.05))  # seen in Street View
mark('vidya', 'sch', -6572, -1640, 'Sarvoday Vidyalay, Sanva', 'સર્વોદય વિદ્યાલય, સનવા', sg='vidya', f=1)
mark('vidya2', 'sch', -6602, -1609, f=1)
# GUESS: a small shrine by the pond
mark('deri', 'dehri', -6398, -748, w=9.4, d=9.0, r=angle(-1, 0.1))
place('turn', 'Sanva turn-off', 'સનવા પાટિયું', -6331, -1512)
# seen in Street View: the Mahadev temple by the pond, the round water tank and the phone mast
mark('vmandir', 'mahadev', -6466, -804.4, 'Mahadev temple', 'મહાદેવ મંદિર', w=10.6, d=14.4, r=angle(-0.45, -0.9))
mark('tanki', 'tanki', -6525, -801, w=3.6, d=3.6, r=0.0)
mark('mast', 'mast2', -6464.5, -877, w=3.4, d=3.4, r=0.3, clear_=0.8)
# GUESS: the milk co-operative; Street View shows no board of it
mark('dudh', 'mandali', -6445.2, -1177.3, 'Milk co-operative', 'દૂધ મંડળી', w=9.6, d=6.2, face=['r20'], sg='mandali', front=7)
print('landmarks', len(LM))

tick('landmarks')
# ---- houses: off the roads, a front, a use ----------------------------------
solid = [b for b in B if b.keep]
B = off_roads([b for b in B if not b.keep], [*R, dict(p=RAIL, w=9.0)])
POND = [Polygon(p['p']) for p in load('ponds.json.gz')]
wet = prep(unary_union([p.buffer(1.5) for p in POND]))
B = [b for b in B if b.w * b.d > 7 and not wet.intersects(b.poly())]
RKW = dict(trunk=16, primary=13, secondary=11, tertiary=9, unclassified=7, residential=6, service=5, gap=4, unknown=1, track=1, pmgsy=5)
fronts(B, R, lambda r: RKW[r['c']])
for b in B:  # the front stays where it is when a real size is known
    d = b.d
    b.w, b.d = b.seen.pop('w', b.w), b.seen.pop('d', b.d)
    b.x, b.y = b.local(0, (d - b.d) / 2)
tick('fronts')
VAV, NH = RL['vav'], RL['nh']


def bazaar(b):
    """how likely the front is a shop"""
    if b.road is None or b.w * b.d < 9:
        return 0
    r, e = R[b.road[0]], b.road[1]
    if b.zone in ('sanva', 'vaghpura', 'abala'):
        return 0.10 if r['c'] == 'unclassified' and e < 7 else 0
    if b.zone == 'farm':
        near = math.hypot(b.x - 100, b.y - 250) < 2100
        return 0.55 if near and r['c'] in ('trunk', 'primary') and e < 26 else 0.12 if r['c'] in ('trunk', 'primary', 'tertiary') and e < 16 else 0
    if b.zone != 'town':
        return 0
    if r['c'] in ('trunk', 'primary'):
        return 0.94 if e < 26 else 0.2
    if r['id'] == 'vav':
        return 0.9 if b.y < 1000 and e < 14 else 0.4
    if r['id'] == 'terwada':
        return 0.62 if e < 14 else 0.1
    m = min(math.hypot(b.x - x, b.y - y) / q for x, y, q in ((40, -20, 170), (50, -205, 110), (-150, 80, 130), (-90, 180, 110)))
    if e < 8 and m < 1:
        return 0.9
    if e < 8 and m < 1.7:
        return 0.45
    return 0.07 if e < 5 else 0


for b in B:
    b.sg = 'trade' in b.seen or 't' not in b.seen and bazaar(b) > dice(b.x, b.y, 1).random()
SHOPW = (3.3, 5.2)
B = rows(B, 6.4, SHOPW, lambda b: b.sg and b.d > 2.6)
for b in B:  # what was split keeps its trade
    if b.sg is None:
        b.sg = True
neighbours(B)

TYPES = ['pucca', 'tall', 'tiled', 'shed', 'dukan', 'ghar', 'juno', 'flats', 'godown', 'kuti', 'patra', 'market', 'arcade', 'clinic']
#         what the shop sells, how common
TRADE = [
    ('kirana', 14),
    ('kapad', 11),
    ('dava', 6),
    ('mobile', 9),
    ('farsan', 7),
    ('lokhand', 7),
    ('bij', 8),
    ('soni', 4),
    ('cha', 9),
    ('vaal', 4),
    ('darji', 4),
    ('chappal', 4),
    ('chopdi', 4),
    ('vij', 5),
    ('garage', 7),
    ('dudh', 4),
    ('shak', 4),
    ('lot', 2),
    ('vasan', 4),
    ('photo', 2),
    ('bandh', 12),
]
TN, TW = [t for t, _ in TRADE], np.array([w for _, w in TRADE], float)


def trade(b, rng):
    w = TW.copy()
    r = R[b.road[0]] if b.road else None
    g = lambda n, k: w.__setitem__(TN.index(n), w[TN.index(n)] * k)
    if math.hypot(b.x - 50, b.y + 205) < 95:
        g('soni', 14), g('vasan', 4), g('kapad', 2.5)
    if r and r['c'] in ('trunk', 'primary'):
        g('garage', 3.2), g('cha', 2), g('bij', 2.4), g('soni', 0), g('lokhand', 1.8)
    if math.hypot(b.x - 760, b.y - 300) < 260:
        g('bij', 5), g('cha', 1.6), g('kapad', 0.3)
    if b.zone in ('sanva', 'vaghpura', 'abala', 'farm'):
        for n in TN:
            g(n, 1 if n in ('kirana', 'cha', 'garage', 'lot', 'vaal', 'bandh') else 0.05)
    return int(rng.choice(len(w), p=w / w.sum()))


for b in B:
    rng = dice(b.x, b.y, 3)
    a, h, q = b.w * b.d, b.h if b.h > 0 else 2.6, rng.random()
    b.f = 1 if h < 4.4 else 2 if h < 7.7 else 3 if h < 11.2 else 4
    b.s = 0
    small = min(b.w, b.d)
    if b.sg:
        b.t = 'dukan'
        b.s = trade(b, rng)
        b.f = min(b.f, 3)
        if b.zone == 'farm':
            b.f = min(b.f, 2)
    elif b.zone == 'yard':
        b.t = 'market' if a > 420 else 'godown' if a > 110 else 'patra' if a < 40 else 'ghar'
        b.f = 1 if b.t != 'ghar' else b.f
    elif b.zone == 'gow':
        b.t, b.f = 'market' if a > 130 else 'patra' if q < 0.5 else 'pucca', 1
    elif a < 15 or small < 2.7:
        b.t, b.f = 'kuti' if q < 0.6 else 'patra', 1
    elif a > 330 and b.f < 3:
        b.t, b.f = 'godown', 1
    elif b.zone == 'town':
        if b.f >= 3 and a > 190:
            b.t = 'flats'
        elif b.y > 300 or b.x > 560:
            b.t = 'ghar' if a > 26 else 'patra'
        else:
            b.t = 'ghar' if q < (0.62 if b.f > 1 else 0.36) else 'juno' if q < (0.96 if b.f > 1 else 0.74) else 'tiled' if a > 22 and small > 4.4 else 'patra'
    else:
        if a > 26 and small >= 4.4 and b.f > 1 and q < 0.75:
            b.t = 'tall' if b.w >= 6 else 'ghar'
            b.f = 2
        elif a < 27 or small < 4.2:
            b.t, b.f = ('patra' if q < 0.45 else 'kuti'), 1
        else:
            b.f = 1
            b.t = 'tiled' if q < 0.34 else 'pucca' if q < 0.8 and b.w >= 5.6 and b.d >= 4.6 else 'shed' if q < 0.9 else 'juno'
    b.t, b.f = b.seen.get('t', b.t), b.seen.get('f', b.f)
    b.s = TN.index(b.seen['trade']) if 'trade' in b.seen else b.s
print('houses', len(B), Counter(b.t for b in B), 'floors', Counter(b.f for b in B))

tick('kinds')
ALLB = B + solid
AP = [b.poly() for b in ALLB]
AT = STRtree(AP)
common.room(B, solid, [(g, r['w']) for g, r in zip(ALLG, R)])
tick('room')
# ---- compound walls round schools and offices ----------------------------------


def compound(id, x0, y0, x1, y1, r, gate, h=1.6, c=(214, 196, 170), k=None):
    """a wall round a box turned by r about its middle; gate = (side 0..3, metres along, width)"""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    c_, s_ = math.cos(r), math.sin(r)
    f = lambda x, y: (cx + (x - cx) * c_ - (y - cy) * s_, cy + (x - cx) * s_ + (y - cy) * c_)
    P = [(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)]
    blocked = unary_union(
        [LineString(q['p']).buffer(q['w'] / 2 + 0.4) for q in R if LineString(q['p']).distance(Point(cx, cy)) < 160]
        + [AP[j].buffer(0.25) for j in AT.query(Point(cx, cy).buffer(120))]
    )
    for i in range(4):
        a, b = np.array(P[i], float), np.array(P[i + 1], float)
        L = np.hypot(*(b - a))
        u = (b - a) / L
        parts = [(0, L)]
        if gate and gate[0] == i:
            g0, g1 = gate[1], gate[1] + gate[2]
            parts = [(0, g0), (g1, L)]
            p, q = f(*(a + u * g0)), f(*(a + u * g1))
            WALLS.append(dict(p=[[round(v, 1) for v in p], [round(v, 1) for v in q]], h=h, c=list(c), k='gate'))
        for s, e in parts:
            l = LineString([f(*(a + u * s)), f(*(a + u * e))]).difference(blocked)
            for g in getattr(l, 'geoms', [l]):
                if g.length > 1.5:
                    WALLS.append(dict(p=[[round(v, 1) for v in q] for q in g.coords], h=h, c=list(c), **({'k': k} if k else {})))
    YARDS.append([[round(v, 1) for v in f(*q)] for q in P[:4]])


compound('vidya', -6640, -1668, -6540, -1572, 0.05, (1, 60, 5))
# the painted wall between the road and the pond of Sanva: yellow, with blue edges
for p, q, sg in (
    ((-6511, -763), (-6505.5, -771.5), 'bhint2'),
    ((-6505.5, -771.5), (-6500, -780), 'bhint1'),
    ((-6500, -780), (-6494, -788), 'bhint2'),
    ((-6494, -788), (-6487, -795.5), 'bhint1'),
    ((-6487, -795.5), (-6480, -803), 'bhint2'),
    ((-6480, -803), (-6476.5, -809.5), 'bhint1'),
):
    WALLS.append(dict(p=[list(p), list(q)], h=1.55, c=[246, 200, 40], sg=sg))
compound('model', -180, -1392, 0, -1290, 0.0, (3, 40, 6))
compound('sub', -545, -1096, -480, -1040, 0.05, None, h=2.2, c=(190, 186, 178))
compound('chc', -770, 70, -690, 135, 0.1, (3, 30, 6))

# ---- ponds ----------------------------------------------------------------------
WATERS = [dict(id='sanva' if p['x'] < -6400 and p['y'] > -900 else 'pond%d' % i, p=p['p']) for i, p in enumerate(load('ponds.json.gz'))]
place('talav', 'Sanva pond', 'સનવા તળાવ', -6458, -720)

# ---- trees --------------------------------------------------------------------
t = np.load(os.path.join(HERE, 'data', 'trees.npz'))['t'].astype(float) / [4, 4, 5, 20]
X, Y = t[:, 0], t[:, 1]
pt = shapely.points(X, Y)
u, v, w = np.random.default_rng(1).random((3, len(t)))
bad = np.zeros(len(t), bool)
bt = STRtree([p.buffer(0.45) for p in AP])
bad[bt.query(pt, predicate='within')[0]] = True
rt = STRtree(
    [g.buffer(r['w'] / 2 + (1.1 if r['k'] in ('hwy', 'rural') else 0.45), cap_style=2) for g, r in zip(ALLG, R)]
    + [rail.buffer(6)]
    + [p.buffer(-1) for p in POND]
    + OPEN
)
bad[rt.query(pt, predicate='within')[0]] = True
GROUND = [Polygon(g['ring']) for g in LAND]
for g, q in zip(LAND, GROUND):
    if g.get('clear'):
        bad |= shapely.contains(q, pt)
t, u, v, w = t[~bad], u[~bad], v[~bad], w[~bad]
hh = np.clip(t[:, 2] * 1.32 + 0.6, 2.6, 13)  # the map of heights reads low for small crowns
thick = t[:, 3]
sp = np.where(hh > 11.6, 3, np.where(u < 0.30 + 0.25 * (thick < 0.25), 0, np.where(u < 0.82, 1, 2)))
sp[(sp == 3) & (v > 0.05)] = 1  # banyans are rare
kind_h = np.array([8.5, 10.0, 7.9, 12.2])
size = np.clip(hh / kind_h[sp] * (0.92 + 0.18 * w), 0.36, 1.26)
TREES = np.c_[t[:, :2], sp, size]

# ground that has been seen: nothing else is guessed there, but it has trees and bushes of its own, as many as seen.py says
spots = {}  # where nothing may grow, by the distance to the roads
for e in {g.get('edge', 2.4) for g in LAND}:
    spots[e] = STRtree([Point(q['x'], q['y']).buffer(3.4) for q in STANDS] + [p.buffer(1.6) for p in AP] + [g.buffer(r['w'] / 2 + e) for g, r in zip(ALLG, R)])


def grow(g, ring, many, apart, k):
    """so many places on 100 square metres, not nearer to each other than apart"""
    rng, o, spot = dice(*ring.centroid.coords[0], k), [], spots[g.get('edge', 2.4) if many == 'bushes' else 2.4]
    x0, y0, x1, y1 = ring.bounds
    for _ in range(round(ring.area * g.get(many, 0) / 100) * 4):
        p = x0 + (x1 - x0) * rng.random(), y0 + (y1 - y0) * rng.random()
        if len(o) * 100 < ring.area * g.get(many, 0) and ring.contains(Point(p)) and not len(spot.query(Point(p), predicate='within')):
            if all(math.hypot(p[0] - a[0], p[1] - a[1]) > apart for a in o):
                o.append((*p, *rng.random(2)))
    return o


low_ = [(x, y, 1 if a < 0.5 else 2, 0.36 + 0.3 * b) for g, q in zip(LAND, GROUND) for x, y, a, b in grow(g, q, 'trees', 3.2, 50)]
TALL = (8.5, 10, 7.9, 12.2)  # how high the four kinds of tree are
low_ += [(q['x'], q['y'], q['q'], q['h'] / TALL[q['q']]) for q in STANDS if q['t'] == 'tree']
TREES = np.vstack([TREES, low_])
# kinds from 4 on are the same bushes, dusty and dark as they stand in a thicket by the road
WILD = [(x, y, 4 + (a < 0.72), (g.get('tall', 2.2) / 3.1) * (0.62 + 0.5 * b)) for g, q in zip(LAND, GROUND) for x, y, a, b in grow(g, q, 'bushes', 1.5, 51)]
WILD += [(q['x'], q['y'], q['q'], q['h'] / (3.7, 3.08, 2.67, 2.37)[q['q'] % 4]) for q in STANDS if q['t'] == 'bush']
print('trees', len(TREES), np.bincount(sp), 'on seen ground', len(low_), 'bushes', len(WILD))

# ---- yards: plots, walls, hedges, and what stands in them (GUESS, see yards.py) ---------------------
Y = Yards(
    B, solid, [*[(g, r['w'], r['k']) for g, r in zip(ALLG, R)], (rail, 9.0, 'rail')], [Polygon(y).buffer(0.6) for y in YARDS] + OPEN + GROUND, POND, TREES
)
for q in (q for q in STANDS if q['t'] not in ('tree', 'bush')):
    Y.add(q['t'], q['x'], q['y'], math.pi - math.radians(q.get('front', 0)), q.get('q'))


def margin(lo, hi):
    def f(b, g):
        q = g.random(4)
        return [lo[i] + (hi[i] - lo[i]) * q[i] for i in range(4)]  # front, back, left, right

    return f


def hedge(p):
    def f(b, g):
        v = g.random()
        rich = b.t in ('tall', 'pucca', 'ghar', 'flats') or b.f > 1
        for k, a, c in p:
            v -= c if rich else a
            if v < 0:
                return k
        return None

    return f


HOME = [i for i, b in enumerate(B) if b.t not in ('dukan', 'godown', 'market')]
for v in ('sanva', 'vaghpura', 'abala'):
    P = Y.share([i for i in HOME if B[i].zone == v], margin((4, 1.2, 1.0, 1.0), (9, 5.5, 4.5, 4.5)), ZONE[v].buffer(12))
    #          kind, how common round simple houses, round better ones
    Y.fence(P, hedge([('thorn', 0.27, 0.10), ('mud', 0.30, 0.08), ('brick', 0.07, 0.15), ('block', 0.10, 0.27), ('plaster', 0.02, 0.24)]))
    Y.furnish(P)
P = Y.share([i for i in HOME if B[i].zone == 'farm'], margin((6, 2, 3, 3), (12, 7, 8, 8)))
Y.fence(P, hedge([('thorn', 0.40, 0.30), ('mud', 0.13, 0.05), ('brick', 0.03, 0.05), ('block', 0.06, 0.16), ('plaster', 0.0, 0.08)]))
Y.furnish(P)
Y.shade([(p[0], p[1], p[2], p[3]) for p in TREES], [ZONE['sanva'], ZONE['vaghpura'], ZONE['abala'], TOWN])
for v in ('sanva', 'vaghpura', 'abala'):
    free = Y.open(ZONE[v].buffer(8), 1.3, 1.1, 2.2)
    if v == 'sanva':
        free = Y.games(free, 1)
    Y.scatter(
        free,
        175,
        [
            ('heap', 16, 3.4, 3.0),
            ('thorns', 15, 3.2, 2.4),
            ('hay', 11, 3, 3),
            ('pula', 8, 5.2, 2.4),
            ('chhana', 14, 3.4, 2.0),
            ('wood', 9, 2.4, 1.6),
            ('bricks', 7, 2, 1.6),
            ('sand', 6, 3, 3),
            ('trolley', 4, 2.6, 4.8),
            ('cattle', 10, 4, 4),
            ('goats', 7, 4, 4),
            ('litter', 13, 3, 3),
            ('logs', 5, 4, 1.2),
            ('plough', 3, 2.2, 1.6),
            ('cart', 3, 2.2, 5),
            ('tyres', 2, 1, 1),
            ('pipes', 2, 3, 2.4),
        ],
    )
free = Y.open(TOWN.difference(YARD.buffer(8)), 1.5, 1.6, 3.0)
free = Y.games(free)
Y.scatter(
    free.intersection(Y.roads_near(TOWN, 42)),
    125,
    [
        ('litter', 24, 3, 3),
        ('sand', 9, 3.2, 3.2),
        ('bricks', 11, 2, 1.6),
        ('gravel', 7, 3, 3),
        ('cattle', 11, 4, 4),
        ('goats', 3, 4, 4),
        ('vehicle', 13, 2.4, 4.6),
        ('trolley', 3, 2.6, 4.8),
        ('tanker', 2, 2.4, 5),
        ('logs', 5, 4, 1.2),
        ('pipes', 5, 3.4, 2.6),
        ('thorns', 6, 3, 2.4),
        ('tyres', 3, 1, 1),
        ('heap', 4, 3, 3),
        ('bench', 4, 2, 0.8),
        ('sacks', 2, 1.6, 1),
    ],
)
np.savez_compressed(
    os.path.join(HERE, 'data', 'plots.npz'),
    m=np.array([len(p['g'].exterior.coords) for p in Y.plots]),
    p=np.vstack([np.array(p['g'].exterior.coords) for p in Y.plots]).astype(np.float32),
    k=np.array([p.get('kind') is not None for p in Y.plots]),
)
print('plots', len(Y.plots), 'things', len(Y.things))

tick('yards')
# ---- fields ---------------------------------------------------------------------
F0 = load('fields.json.gz')
cut = (
    [g.buffer(r['w'] / 2 + (4.5 if r['k'] in ('hwy', 'rural') else 2.6), cap_style=2) for g, r in zip(ALLG, R)]
    + [rail.buffer(16, cap_style=2)]
    + [p.buffer(3.6) for p in AP]
    + [p.buffer(7) for p in POND]
    + GROUND
)
cut += (
    [TOWN.simplify(3).buffer(6), Polygon(GOWS).buffer(5)]
    + [z.simplify(2).buffer(8) for v, z in ZONE.items() if v != 'old']
    + [Polygon(y).buffer(1) for y in YARDS]
    + [p['g'].buffer(1.7) for p in Y.plots]
)
CT = STRtree(cut)
FIELDS = []


def whole(q):
    """a field with a farmyard in it gets a footpath from the yard to its edge, so that no piece has a hole"""
    if q.geom_type != 'Polygon':
        return [x for g in getattr(q, 'geoms', []) for x in whole(g)]
    h = [i for i in q.interiors if Polygon(i).area > 25]
    if not h:
        return [Polygon(q.exterior)]
    a, b = nearest_points(h[0], unary_union([LineString(q.exterior.coords)] + [LineString(i.coords) for i in h[1:]]))
    d = np.array([b.x - a.x, b.y - a.y])
    d = d / (np.hypot(*d) or 1)
    return whole(
        Polygon(q.exterior, h).difference(LineString([(a.x - d[0] * 1.5, a.y - d[1] * 1.5), (b.x + d[0] * 1.5, b.y + d[1] * 1.5)]).buffer(0.9, cap_style=2))
    )


bright = np.array([f[4] for f in F0], float)
bq = np.quantile(bright, [0.15, 0.85])
for n, (poly, nd, nj, yel, br) in enumerate(F0):
    rng = np.random.default_rng([2, n])
    p = Polygon(poly)
    p = p if p.is_valid else p.buffer(0)
    j = CT.query(p, predicate='intersects')
    for i in j:
        p = p.difference(cut[i])
    for q in whole(p):
        if q.area < 420:
            continue
        q = q.simplify(0.6)
        if q.buffer(-4).is_empty or not q.is_valid:
            continue
        v = rng.random()
        if nd < 0.27:
            c = 5 if nj > 0.35 or v < 0.72 else 6
        elif nd < 0.40:
            c = 2 if v < 0.62 else 5 if v < 0.8 else 3
        elif nd < 0.52:
            c = 3 if v < 0.40 else 2 if v < 0.55 else 0 if v < 0.85 else 1
        elif nd < 0.66:
            c = 0 if v < 0.46 else 3 if v < 0.66 else 1 if v < 0.88 else 4
        else:
            c = 1 if v < 0.34 or yel > 0.29 else 0 if v < 0.62 else 4 if v < 0.82 else 3
        if q.area < 900 and c == 5 and v < 0.5:
            c = 6
        if c in (0, 4) and rng.random() < 0.05:
            c = 7
        o = np.array(q.exterior.coords)
        e = np.diff(o, axis=0)
        L = np.hypot(e[:, 0], e[:, 1])
        k = int(L.argmax())
        FIELDS.append((c, math.atan2(e[k, 1], e[k, 0]), o[:-1], br, q))
print('fields', len(FIELDS), Counter(f[0] for f in FIELDS))

tick('fields')
# hedges on some field edges, and bushes: along hedges, by the roads, and where the satellite shows low green
HEDGE, BUSH = [], []
block = STRtree(
    [g.buffer(r['w'] / 2 + 1.6, cap_style=2) for g, r in zip(ALLG, R)]
    + [p.buffer(1.2) for p in AP]
    + [rail.buffer(7)]
    + [p.buffer(0.5) for p in POND]
    + [Polygon(y).buffer(0.5) for y in YARDS]
    + [p['g'].buffer(-0.4) for p in Y.plots]
    + OPEN
    + GROUND
    + [Point(CIRCLE).buffer(40)]
)
for c, a, o, br, q in FIELDS:
    rng = dice(*q.centroid.coords[0], 4)
    if rng.random() > 0.42:
        continue
    n = len(o)
    for i in range(n):
        p, s = o[i], o[(i + 1) % n]
        L = float(np.hypot(*(s - p)))
        if L > 26 and rng.random() < 0.5:
            m = np.array([(p + s) / 2])
            HEDGE.append([[round(float(v), 1) for v in p], [round(float(v), 1) for v in s]])
            for _ in range(int(L / 9 * rng.uniform(0.3, 1.2))):
                w = p + (s - p) * rng.random() + rng.normal(0, 0.5, 2)
                BUSH.append((*w, rng.choice(4, p=[0.35, 0.3, 0.2, 0.15]), rng.uniform(0.42, 0.95)))
for r, g in zip(R, ALLG):  # wild growth beside the open roads
    if r['k'] in ('cc', 'lane'):
        continue
    rng = dice(*r['p'][len(r['p']) // 2], 5)
    for s in np.arange(0, g.length, 3.1):
        for q in (-1, 1):
            if rng.random() < 0.40:
                p, z = g.interpolate(s), g.interpolate(min(s + 1, g.length))
                m = g.interpolate(max(s - 1, 0))
                d = np.array([z.x - m.x, z.y - m.y])
                d /= np.hypot(*d) or 1
                e = r['w'] / 2 + rng.uniform(2.3, 5.4)
                BUSH.append((p.x + d[1] * e * q, p.y - d[0] * e * q, rng.choice(4, p=[0.4, 0.3, 0.2, 0.1]), rng.uniform(0.35, 0.9)))
ORCH = []
for c, a, o, br, q in FIELDS:
    if c == 7:  # an orchard (pomegranate, mostly): bushes in rows
        rng = dice(*q.centroid.coords[0], 6)
        c_, s_ = math.cos(a), math.sin(a)
        r = np.array([(x * c_ + y * s_, -x * s_ + y * c_) for x, y in o])
        inn_ = prep(q.buffer(-2))
        for v in np.arange(r[:, 1].min() + 2.5, r[:, 1].max(), 5.2):
            for u in np.arange(r[:, 0].min() + 2.5, r[:, 0].max(), 4.6):
                p = (u * c_ - v * s_, u * s_ + v * c_)
                if inn_.contains(Point(p)):
                    ORCH.append((*p, 2 + (len(ORCH) % 2), rng.uniform(0.6, 0.8)))
low = cv2.imread(os.path.join(HERE, 'data', 'low.png'), 0) / 255.0
rng = np.random.default_rng(3)
i, j = np.nonzero(rng.random(low.shape) < low * 0.095)
for a, b in zip(i, j):
    BUSH.append((EXT[0] + (b + rng.random()) * 5, EXT[3] - (a + rng.random()) * 5, rng.choice(4, p=[0.3, 0.3, 0.25, 0.15]), rng.uniform(0.3, 0.8)))
BUSH = np.array(BUSH)
bp = shapely.points(BUSH[:, 0], BUSH[:, 1])
bad = np.zeros(len(BUSH), bool)
bad[block.query(bp, predicate='within')[0]] = True
inn = STRtree([f[4].buffer(-2.2) for f in FIELDS if f[0] < 5])
bad[inn.query(bp, predicate='within')[0]] = True  # no bushes in the middle of a crop
near = STRtree([TOWN.buffer(-20)])
q = near.query(bp, predicate='within')[0]
bad[q[chance(BUSH[q], 7) < 0.8]] = True
# GUESS: thorn scrub (gando baval) on the plots nobody uses, in clumps, mostly near walls and heaps
VAC, homes = [], STRtree(AP)
for v, zone, n in (('town', TOWN.buffer(-8), 1500), ('sanva', ZONE['sanva'].buffer(12), 130)):
    x0, y0, x1, y1 = zone.bounds
    zp, k = prep(zone), 0
    rng = np.random.default_rng(n)
    while k < n:
        c = np.array([rng.uniform(x0, x1), rng.uniform(y0, y1)])
        if not zp.contains(Point(c)) or not len(homes.query(Point(c).buffer(rng.choice([2.6, 7, 16])))):
            continue
        k += 1
        g = dice(*c, 8)
        for _ in range(g.integers(1, 4)):
            VAC.append((*(c + g.normal(0, 1.5, 2)), g.choice(4, p=[0.5, 0.3, 0.15, 0.05]), g.uniform(0.26, 0.72)))
VAC = np.array(VAC)
off = np.zeros(len(VAC), bool)
off[block.query(shapely.points(VAC[:, 0], VAC[:, 1]), predicate='within')[0]] = True
print('scrub on plots', int((~off).sum()), 'of', len(off))
BUSH = np.vstack([BUSH[~bad], VAC[~off], ORCH, *([WILD] if WILD else [])])
print('bushes', len(BUSH), 'hedges', len(HEDGE))

tick('bushes')
# ---- poles -------------------------------------------------------------------------
POLES = []


def kerbs(r):
    """the kerb down the middle of a road: from and to, in metres along it"""
    g = LineString(r['p'])
    return [sorted(round(g.project(Point(p)), 1) for p in e) for e in r.get('kerb', [])]


NOGO = STRtree([p.buffer(0.35) for p in AP] + [Polygon(y).buffer(0.2) for y in YARDS] + [p['g'].buffer(-0.3) for p in Y.plots] + OPEN)
near_road = lambda p, skip: any(ALLG[j].distance(p) < R[j]['w'] / 2 + 0.25 for j in ALLT.query(p.buffer(8)) if j != skip)


def run(j, k, step, off, s0=6.0, s1=None, side=1):
    """poles along road j; breaks where a pole would stand in a house or on a crossing road"""
    g, cur = ALLG[j], []
    s1 = g.length - 5 if s1 is None else s1
    s = s0
    while s <= s1:
        ok = None
        for ds in (0, 4, -4, 8):
            p, a, b = g.interpolate(s + ds), g.interpolate(max(s + ds - 1, 0)), g.interpolate(s + ds + 1)
            d = np.array([b.x - a.x, b.y - a.y])
            d /= np.hypot(*d) or 1
            q = Point(p.x + d[1] * off * side, p.y - d[0] * off * side)
            if not len(NOGO.query(q, predicate='within')) and not near_road(q, j):
                ok = [round(q.x, 2), round(q.y, 2), round(math.atan2(d[1], d[0]) + (0 if side > 0 else math.pi), 3)]  # the road is on the left
                break
        if ok:
            cur.append(ok)
        elif len(cur):
            if len(cur) > 1:
                POLES.append(dict(k=k, p=cur))
            cur = []
        s += step
    if len(cur) > 1:
        POLES.append(dict(k=k, p=cur))


for j, r in enumerate(R):
    if r.get('loop'):
        continue
    g, w = ALLG[j], r['w'] / 2
    inside = TOWN60.contains(g.centroid)
    if r['id'] == 'nh':  # lamps with two arms on the kerb down the middle, the power line on the north side
        for a, b in kerbs(r):
            run(j, 3, 29, 0, a + 5, b - 4)
        run(j, 0, 46, w + 5.5, 110, side=-1)
    elif r['id'] in ('nhs', 'suigam'):  # up to the circle: lamps on one side, east or north, and the power line across from them
        q = 1 if r['id'] == 'nhs' else -1
        run(j, 4, 37, w + (6.4 if q > 0 else 1.7), g.length - (444 if q > 0 else 431), g.length - (60 if q > 0 else 5), q)
        run(j, 0, 58, w + 6, 6, g.length - 440, 1)
        run(j, 0, 46, w + 6.5, g.length - 430, g.length - (125 if q > 0 else 30), -q)
    elif r['id'] == 'vav':
        s0 = g.project(Point(-64, 195))
        s1 = g.project(Point(40, 1300))
        run(j, 4, 36, w + 1.1, min(s0, s1) + 12, max(s0, s1), 1)
        run(j, 1, 33, w + 1.0, min(s0, s1) + 5, max(s0, s1), -1)
    elif r['k'] == 'hwy':
        run(j, 0, 58, w + 6)
    elif r['k'] == 'rural':
        run(j, 1 if inside else 0, 34 if inside else 56, w + (1.2 if inside else 4.6))
    elif r['k'] == 'village':
        run(j, 1, 40, w + 1.4)
    elif g.length > 34 and (r['k'] == 'cc' or (r['k'] == 'lane' and g.length > 60)):
        run(j, 1, 31, w + 0.32, 8, None, 1 if j % 2 else -1)
for l in LINES:
    d = [(b[0] - a[0], b[1] - a[1]) for a, b in zip([l[0], *l], [*l[1:], l[-1]])]
    POLES.append(dict(k=0, p=[[x, y, round(math.atan2(b, a), 3)] for (x, y), (a, b) in zip(l, d)]))
print('pole runs', len(POLES), sum(len(p['p']) for p in POLES), Counter(p['k'] for p in POLES))
# the big power lines stand where they really stand
TOWERS = []
for q in load('power.json.gz'):
    if q['c'] == 'power_tower' and len(q['p']) == 1:
        TOWERS.append(q['p'][0])
PYLONS, seen = [], set()
for q in sorted((q for q in load('power.json.gz') if q['c'] == 'power_line' and len(q['p']) > 1), key=lambda q: -len(q['p'])):
    g = LineString(q['p'])
    on = sorted((g.project(Point(t)), i) for i, t in enumerate(TOWERS) if i not in seen and g.distance(Point(t)) < 12)
    cur = []
    for n, (s, i) in enumerate(on):
        if cur and math.hypot(TOWERS[i][0] - cur[-1][0], TOWERS[i][1] - cur[-1][1]) > 480:
            PYLONS.append(cur)
            cur = []
        a, b = g.interpolate(max(s - 30, 0)), g.interpolate(min(s + 30, g.length))
        cur.append([round(TOWERS[i][0], 1), round(TOWERS[i][1], 1), round(math.atan2(b.y - a.y, b.x - a.x), 3)])
        seen.add(i)
    PYLONS.append(cur)
PYLONS = [p for p in PYLONS if p]
print('towers', len(TOWERS), 'on lines', [len(p) for p in PYLONS])

tick('poles')
# ---- boards beside the roads --------------------------------------------------------
BOARDS = []


def board(id, road, x, y, to, w, h, y0=1.7):
    """a board on road at the spot nearest to x, y, read by people who ride towards the point to"""
    g = RL[road]
    s = g.project(Point(x, y))
    a, b = g.interpolate(max(s - 4, 0)), g.interpolate(min(s + 4, g.length))
    d = 1 if (b.x - a.x) * (to[0] - x) + (b.y - a.y) * (to[1] - y) > 0 else -1
    p = g.interpolate(s)
    BOARDS.append([road, round(p.x, 1), round(p.y, 1), d, id, w, h, y0])


C_, T_ = CIRCLE, (-6331, -1490)  # the circle; the turn-off for Sanva
for road, x, y in (('nhs', -640, -1330), ('nhe', 2080, 1060), ('suigam', -1560, 520), ('vav', 60, 1420), ('terwada', 1700, -573)):
    board('nbh', road, x, y, (0, 0), 1.7, 0.85)
for road, x, y in (('nhs', -745, 60), ('nh', -600, 330), ('suigam', -1040, 360)):
    board('d' + road, road, x, y, C_, 3.6, 1.8, 2.3)
board('nsa', 'r20', -6364, -1385, (-6478, -852), 1.7, 0.85)
board('nsa', 'sanva', -5900, -560, (-6478, -852), 1.7, 0.85)
board('dtw', 'morwada', -6120, -1478, T_, 2.2, 1.1)
board('dte', 'morwada', -6540, -1500, T_, 2.2, 1.1)
board('dsa', 'suigam', -5010, 1118, (-5088, 1141), 2.2, 1.1)
board('dsb', 'suigam', -5190, 1165, (-5088, 1141), 2.2, 1.1)
board('swachh', 'nh', 420, 330, (900, 455), 3.2, 1.6, 1.5)
board('welcome', 'nhs', -650, -1180, (-700, -400), 4.4, 2.2, 2.4)
board('welcome', 'nhe', 1880, 960, (900, 455), 4.4, 2.2, 2.4)
print('boards', len(BOARDS), {i: round(min(LineString(RL[i]).distance(Point(p)) for p in ((0, 0),))) for i in ('vav', 'nh', 'nhs')})
SIGNS = []  # round and three-cornered road signs: road, x, y, direction, kind
for road, x, y, to, k in (
    ('nh', -330, 215, (0, 205), 's40'),
    ('nhe', 1000, 470, (0, 205), 's40'),
    ('nhs', -655, -1100, (-740, 0), 's40'),
    ('r20', -6380, -1330, (-6478, -852), 's30'),
    ('r20', -6470, -760, (-6478, -852), 's30'),
    ('morwada', -6190, -1484, T_, 'wjn'),
    ('morwada', -6470, -1496, T_, 'wjn'),
    ('suigam', -930, 340, C_, 'wrb'),
    ('nhs', -775, 130, C_, 'wrb'),
    ('nh', -690, 312, C_, 'wrb'),
    ('vav', -20, 700, (0, 300), 'wsc'),
    ('r20', -6450, -1150, (-6478, -852), 'wsc'),
):
    board(k, road, x, y, to, 0, 0)
    SIGNS.append(BOARDS.pop()[:5])

# ---- speed breakers: at the railway gates, by schools, where the big village roads come in (GUESS) ----------------
BUMPS = []


def bump(x, y, off, kinds=('rural', 'village', 'cc')):
    """one on each side of the spot on the nearest such road, off metres away; not where another road joins"""
    c = [(g.distance(Point(x, y)), j) for j, g in enumerate(ALLG) if R[j]['k'] in kinds]
    d, j = min(c)
    if d > 60:
        return
    s = ALLG[j].project(Point(x, y))
    for q in (s - off, s + off):
        p = ALLG[j].interpolate(q)
        if (
            8 < q < ALLG[j].length - 8
            and all(k == j or ALLG[k].distance(p) > R[k]['w'] / 2 + 1.8 for k in ALLT.query(p.buffer(12)))
            and all(r != R[j]['id'] or abs(q - t) > 25 for r, t in BUMPS)
        ):
            BUMPS.append([R[j]['id'], round(q, 1)])


for x, y in ((1638, -1182), (1476, -1730)):
    bump(x, y, 15)
for k in ('adarsh', 'school1', 'sarvodayb', 'model', 'chc', 'vidya', 'panch', 'jalaram'):
    q = next(p for p in PL if p['id'] == k)
    bump(q['x'], q['y'], 24)
for x, y in ((-6372, -1360), (-6470, -790), (1650, -560), (-6462, -1120)):
    bump(x, y, 0.1)
print('speed breakers', len(BUMPS))

# ---- painted walls: blank sides that look at a street (GUESS); in b.side 8 = left, 16 = right, 32 = back ------------
pick_ = []
for i, b in enumerate(B):
    if b.t not in ('ghar', 'dukan', 'flats', 'juno', 'kuti') or b.zone in ('yard', 'gow'):
        continue
    for bit, u, v, ln in ((1, -1, 0, b.d), (2, 1, 0, b.d), (4, 0, -1, b.w)):
        if b.side & bit or ln < 4.4:
            continue
        a = b.local(u * (b.w / 2 + 0.05), v * (b.d / 2 + 0.05))
        z = b.local(u * (b.w / 2 + 26), v * (b.d / 2 + 26))
        l = LineString([a, z])
        rd = [(ALLG[j].intersection(l).distance(Point(a)) - R[j]['w'] / 2, j) for j in ALLT.query(l) if ALLG[j].intersects(l)]
        if not rd or min(rd)[0] < 1.2:
            continue
        d, j = min(rd)
        view = Polygon(
            [b.local(u * (b.w / 2 + 0.05) + s * ln * 0.4 * (u == 0), v * (b.d / 2 + 0.05) + s * ln * 0.4 * (v == 0)) for s in (-1, 1)]
            + [b.local(u * (b.w / 2 + d) + s * ln * 0.4 * (u == 0), v * (b.d / 2 + d) + s * ln * 0.4 * (v == 0)) for s in (1, -1)]
        )
        if any(k != i and AP[k].intersects(view) for k in AT.query(view)):
            continue
        pick_.append((dict(hwy=3, rural=2.4, village=2.1, cc=1.3).get(R[j]['k'], 0.9) * min(1, 12 / max(d, 1)) * min(ln, 8) / 8, i, bit))
done_, n_ = [], Counter()
for q, i, bit in sorted(pick_, reverse=True):
    b = B[i]
    if len(done_) < 190 and n_[b.zone] < dict(town=150, sanva=16).get(b.zone, 8) and all(math.hypot(b.x - x, b.y - y) > 34 for x, y in done_):
        b.side |= bit << 3
        done_.append((b.x, b.y))
        n_[b.zone] += 1
print('painted walls', len(done_), dict(n_), 'of', len(pick_))

# ---- cattle standing about --------------------------------------------------------
HERD = []


def herd(k, x, y, n, r):
    rng = dice(x, y, 9)
    for _ in range(n * 6):
        if n <= 0:
            return
        a, d = rng.random() * 6.28, r * math.sqrt(rng.random())
        p = Point(x + math.cos(a) * d, y + math.sin(a) * d)
        if (
            not len(NOGO.query(p, predicate='within'))
            and not near_road(p, -1)
            and not wet.contains(p)
            and all(math.hypot(p.x - h[1], p.y - h[2]) > 2.1 for h in HERD[-40:])
        ):
            HERD.append([k, round(p.x, 1), round(p.y, 1)])
            n -= 1


herd('buff', -6400, -690, 9, 26)
herd('cow', -6425, -770, 6, 20)
herd('goat', -6530, -760, 10, 14)
for x, y, n in ((-3770, 640, 26), (-3600, 505, 26), (-3870, 760, 24), (-3480, 520, 16), (-3930, 700, 16), (-4230, 930, 20)):
    herd('cow', x, y, n, 34)
herd('cow', -790, 338, 4, 12)
herd('cow', 60, 180, 3, 14)
herd('buff', 520, -455, 6, 22)

# buffaloes cooling off in the ponds, close to the bank that is seen from the road
r2 = np.random.default_rng(31)
for w, at, n in (('sanva', (-6466, -790), 7), ('pond1', None, 4), ('pond5', None, 5)):
    g = Polygon(next(q['p'] for q in WATERS if q['id'] == w))
    at = Point(at) if at else nearest_points(g.exterior, unary_union(ALLG))[0]
    x0, y0, x1, y1 = g.bounds
    m = []
    for _ in range(4000):
        q = Point(r2.uniform(x0, x1), r2.uniform(y0, y1))
        if len(m) < n and g.contains(q) and 3 < g.exterior.distance(q) < 11 and q.distance(at) < 24 and all(q.distance(o) > 2.6 for o in m):
            m.append(q)
    HERD += [['wade', round(q.x, 1), round(q.y, 1)] for q in m]
    print('in the water', w, len(m))

# ---- handcarts, sellers under umbrellas, benches, bins and transformers beside the streets (GUESS)
Y.street([(q[0], q[1]) for p in POLES for q in p['p']] + [(b[1], b[2]) for b in BOARDS + SIGNS], [b for b in B if b.t == 'dukan'], TOWN60, ZONE)
FENCES_, THINGS_, GATES_ = pack(Y, EXT)

tick('herd')
# ---- pack and write ---------------------------------------------------------------


def even(p, step=5.0):
    """points at even steps: the height of a road is worked out at each of them"""
    g = LineString(p)
    n = max(2, int(math.ceil(g.length / step)) + 1)
    return np.array([g.interpolate(s).coords[0] for s in np.linspace(0, g.length, n)])


ROADS = []
for r in R:
    p = np.round(even(r['p'], 1.3 if r.get('loop') else 5.0) * 100).astype(int)
    ROADS.append(
        dict(
            id=r['id'],
            k=r['k'],
            w=round(r['w'], 1),
            en=r['en'],
            gu=r['gu'],
            o=p[0].tolist(),
            p=b64(np.diff(p, axis=0), '<i2'),
            **({'loop': 1} if r.get('loop') else {}),
            **({'bare': 1} if r.get('bare') else {}),
            **({'med': kerbs(r), 'mw': 0.5} if r.get('kerb') else {}),
        )
    )
# what is only painted on the ground: all fields, also bare and wild ones, and trodden yards
# cutting out the roads and yards leaves thin tongues of crop: take them off
tidy = []
for c, a, o, br, q in FIELDS:
    q = q.buffer(0)
    g = q.buffer(-2.5, join_style=2).buffer(2.5, join_style=2, mitre_limit=2).buffer(0).intersection(q).simplify(0.4)
    tidy += [(c, a, np.array(x.exterior.coords)[:-1], br, x) for x in getattr(g, 'geoms', [g]) if x.geom_type == 'Polygon' and x.area > 150 and not x.interiors]
FIELDS = tidy
print('fields without their thin corners', len(FIELDS))
np.savez_compressed(
    os.path.join(HERE, 'data', 'paint.npz'),
    c=np.array([f[0] for f in FIELDS], np.uint8),
    a=np.array([f[1] for f in FIELDS]),
    bright=np.array([f[3] for f in FIELDS]),
    m=np.array([len(f[2]) for f in FIELDS]),
    p=np.vstack([f[2] for f in FIELDS]).astype(np.float32),
    ym=np.array([len(q) for q in YARDS]),
    yp=np.vstack(YARDS),
)
turned = lambda a: np.c_[a[:, 2], a[:, :2], a[:, 3], chance(a, 10)]
V = dict(
    ext=list(EXT),
    roads=ROADS,
    houses=common.houses(B, EXT, TYPES, TN),
    b=LM,
    places=PL,
    trees=common.plants(turned(TREES)),
    bushes=common.plants(turned(BUSH)),
    fields=common.fields([f for f in FIELDS if f[0] != 7]),
    hedges=common.hedges(HEDGE),
    poles=[dict(k=p['k'], p=p['p']) for p in POLES],
    pylons=PYLONS,
    waters=[dict(id=w['id'], p=w['p']) for w in WATERS],
    canals=[],
    walls=WALLS,
    fences=FENCES_,
    things=THINGS_,
    gates=GATES_,
    herd=HERD,
    boards=BOARDS,
    signs=SIGNS,
    bumps=BUMPS,
    rail=[[round(float(v), 2) for v in p] for p in even(RAIL, 8)],
    zones={
        v: [[round(x), round(y)] for x, y in z.simplify(6).exterior.coords[:-1]]
        for v, z in {**{k: q for k, q in ZONE.items() if k != 'old'}, 'town': TOWN}.items()
    },
)
for b in LM:
    if b['t'] in ('cowcirc', 'toran2', 'stonegate'):
        continue
    q = Box(b['x'], b['y'], b['w'], b['d'], b['r'], 4).poly()
    for j in ALLT.query(q.buffer(8)):
        e = ALLG[j].distance(q) - R[j]['w'] / 2
        if e < 0.2:
            print('STANDS ON A ROAD', b['t'], b['x'], b['y'], R[j]['id'], round(e, 2))
common.write('bhabhar', V)
