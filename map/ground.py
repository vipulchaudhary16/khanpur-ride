"""Paints the ground from site/data/village.json. Run it after every change to the layout.

Writes site/tex/ground.webp (soil and field colours), site/tex/mask.png (what grows where),
site/tex/relief.png (red: depth below the ground, 85 per metre; green: how flat the land is)
and site/tex/map.webp (the map in the page and behind the loading screen).
"""

import base64, json, math, os, numpy as np, cv2
from PIL import Image
from shapely.geometry import LineString, Polygon

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..', 'site')
tex = lambda n: os.path.join(SITE, 'tex', n)
kb = lambda n: os.path.getsize(tex(n)) // 1024
V = json.load(open(os.path.join(SITE, 'data', 'village.json'), encoding='utf-8'))


def unpack(d):  # trees and bushes: kind, x, y, size, random
    a = np.frombuffer(base64.b64decode(d['p']), '<i2').reshape(-1, 2) / 8
    b = np.frombuffer(base64.b64decode(d['d']), 'u1').reshape(-1, 3)
    return [(int(k), x, y, s / 200, q / 255) for (x, y), (k, s, q) in zip(a, b)]


L = dict(
    EXT=V['ext'],
    FD=[(f['c'], Polygon(f['p']), f['a']) for f in V['fields']],
    core=Polygon(V['core']),
    WATER=[Polygon(w['p']) for w in V['waters']],
    CAN=[(np.array(c['p']), c['hw']) for c in V['canals']],
    SAND=Polygon(V['sand']),
    R=[dict(id=q['id'], p=np.array(q['p']), w=q['w'], k=q['k']) for q in V['roads']],
    TR=unpack(V['trees']),
    BU=unpack(V['bushes']),
    B=[dict(b) for b in V['b']],
)
X0, Y0, X1, Y1 = L['EXT']
S = 4096  # pixels from north to south
k = S / (Y1 - Y0)
WD = round((X1 - X0) * k)  # and from west to east
rng = np.random.default_rng(8)
px = lambda p, s=1.0: np.round(
    np.stack([(np.asarray(p)[:, 0] - X0) * k * s, (Y1 - np.asarray(p)[:, 1]) * k * s], 1) * 16
).astype(np.int32)


def noise(n, sig, seed):
    g = np.random.default_rng(seed).normal(size=(n, n)).astype(np.float32)
    g = cv2.GaussianBlur(g, (0, 0), sig)
    return (g - g.mean()) / g.std()


up = lambda a: np.pad(cv2.resize(a, (S, S), interpolation=cv2.INTER_LINEAR), ((0, 0), (WD - S, 0)), 'reflect')
big = up(noise(512, 14, 1))
mid = up(noise(1024, 5, 2))
fine = up(noise(2048, 1.6, 3))
C = lambda *c: np.array(c, np.float32) / 255
img = np.empty((S, WD, 3), np.float32)
img[:] = C(182, 152, 112)
img *= (1 + 0.05 * big + 0.035 * mid + 0.03 * fine)[..., None]
mask = np.full((S // 2, WD // 2), 9, np.uint8)
COL = [
    (98, 112, 68),
    (178, 164, 74),
    (150, 142, 98),
    (100, 122, 66),
    (84, 112, 62),
    (160, 134, 104),
    (168, 152, 114),
    (112, 120, 76),
]
ROW = [2.4, 0, 0, 0, 0, 1.6, 0, 4.2]
yy, xx = np.mgrid[0:S, 0:WD].astype(np.float32)
wx = X0 + (xx + 0.5) / k
wy = Y1 - (yy + 0.5) / k
for c, q, a in L['FD']:
    P = np.array(q.exterior.coords)
    lo, hi = P.min(0), P.max(0)
    x0, x1 = int((lo[0] - X0) * k) - 1, int((hi[0] - X0) * k) + 2
    y0, y1 = int((Y1 - hi[1]) * k) - 1, int((Y1 - lo[1]) * k) + 2
    x0, y0 = max(x0, 0), max(y0, 0)
    x1, y1 = min(x1, WD), min(y1, S)
    if x1 <= x0 or y1 <= y0:
        continue
    m = np.zeros((y1 - y0, x1 - x0), np.uint8)
    cv2.fillPoly(m, [px(P) - np.array([x0, y0]) * 16], 255, cv2.LINE_AA, 4)
    m = cv2.GaussianBlur(m, (0, 0), 1.1).astype(np.float32)[..., None] / 255
    b = C(*COL[c]) * (1 + rng.normal() * 0.07) * np.array([1 + rng.normal() * 0.03, 1, 1 + rng.normal() * 0.03])
    sub = slice(y0, y1), slice(x0, x1)
    u = wx[sub] * math.cos(a) + wy[sub] * math.sin(a)
    v = -wx[sub] * math.sin(a) + wy[sub] * math.cos(a)
    t = np.ones_like(u) + 0.07 * mid[sub] + 0.05 * fine[sub] + 0.05 * big[sub]
    if ROW[c]:
        t += 0.13 * np.sin(v * 2 * np.pi / ROW[c])
    t += 0.035 * np.sin(v * 2 * np.pi / (9 + rng.random() * 6) + rng.random() * 6)
    patch = np.clip(mid[sub] * 0.5 + big[sub] * 0.6 - 1.15, 0, 1)[..., None] * 0.5
    col = b * t[..., None]
    col = col * (1 - patch) + C(182, 154, 118) * patch
    img[sub] = img[sub] * (1 - m) + col * m
    cv2.fillPoly(mask, [px(P, 0.5)], c + 1, cv2.LINE_8, 4)


def poly(P, col, blur=1.5, a=1.0, tex=0.05):
    m = np.zeros((S, WD), np.uint8)
    cv2.fillPoly(m, [px(P)], 255, cv2.LINE_AA, 4)
    m = cv2.GaussianBlur(m, (0, 0), blur).astype(np.float32)[..., None] / 255 * a
    img[:] = img * (1 - m) + C(*col) * (1 + tex * mid + tex * fine)[..., None] * m
    return m


def line(p, w, col, a=1.0, blur=1.0, rough=0.0):
    m = np.zeros((S, WD), np.uint8)
    cv2.polylines(m, [px(p)], False, 255, max(int(round(w * k)), 1), cv2.LINE_AA, 4)
    m = cv2.GaussianBlur(m, (0, 0), blur).astype(np.float32) / 255
    if rough:
        m = np.clip(m * (1 + rough * mid + rough * fine), 0, 1)
    m = (m * a)[..., None]
    img[:] = img * (1 - m) + C(*col) * (1 + 0.04 * fine)[..., None] * m


core = np.array(L['core'].exterior.coords)
poly(core, (190, 156, 116), 9.0, 0.95, 0.06)
cv2.fillPoly(mask, [px(core, 0.5)], 0, cv2.LINE_8, 4)
poly(np.array(L['SAND'].exterior.coords), (214, 188, 146), 7.0, 0.95, 0.05)
cv2.fillPoly(mask, [px(np.array(L['SAND'].exterior.coords), 0.5)], 0, cv2.LINE_8, 4)
for q in V['yards']:  # trodden ground in front of the shop and the temple by the road
    poly(np.array(q), (196, 158, 114), 4.0, 0.95, 0.06)
    cv2.fillPoly(mask, [px(np.array(q), 0.5)], 0, cv2.LINE_8, 4)
for q in V.get('trod', []):  # 11 = sand with footprints and litter
    poly(np.array(q), (194, 156, 114), 3.0, 0.9, 0.07)
    cv2.fillPoly(mask, [px(np.array(q), 0.5)], 11, cv2.LINE_8, 4)
ring = lambda g: [np.array(q.exterior.coords) for q in (g.geoms if g.geom_type == 'MultiPolygon' else [g])]
for w, v in zip(L['WATER'], V['waters']):
    for q in ring(w.buffer(3 if v.get('l') else 7)):
        poly(q, (150, 130, 100), 4.0)
        cv2.fillPoly(mask, [px(q, 0.5)], 0, cv2.LINE_8, 4)
for w in L['WATER']:
    for q in ring(w):
        poly(q, (62, 74, 70), 2.0)
for c, hw in L['CAN']:
    for q in ring(LineString(c).buffer(hw + 11, cap_style=2)):
        poly(q, (178, 156, 122), 3.0)
        cv2.fillPoly(mask, [px(q, 0.5)], 0, cv2.LINE_8, 4)
    line(c, hw * 2, (206, 200, 186), 1.0, 0.8)
    line(c, hw * 2 - 5, (72, 98, 98), 1.0, 0.8)
pieces = []
for r in L['R']:
    p = r['p'][:, :2]
    if 'sand' in r:  # tar first, sand from there on
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        i = int(np.searchsorted(s, r['sand']))
        pieces += [(p[: i + 1], r['w'], r['k']), (p[i:], r['w'], 'dirt')]
    else:
        pieces.append((p, r['w'], r['k']))
for p, w, kd in pieces:
    if kd in ('hwy', 'rural', 'village'):
        line(p, w + 4.5, (198, 172, 138), 0.75, 3.0, 0.35)
        line(p, w, {'hwy': (104, 102, 99), 'rural': (118, 114, 109), 'village': (128, 123, 116)}[kd], 0.96, 0.9, 0.05)
    elif kd in ('cc', 'lane'):
        line(p, w + 3, (194, 164, 126), 0.6, 3.0)
        line(p, w, (172, 158, 140) if kd == 'cc' else (196, 166, 128), 0.85, 1.0)
    else:
        line(p, w + 1.5, (204, 178, 140), 0.85, 2.0, 0.25)
for r in L['R']:
    for a, b in r.get('med', []):
        l = LineString(r['p'][:, :2])
        line(np.array([l.interpolate(t).coords[0] for t in np.arange(a, b, 8)]), 2.4, (176, 158, 116), 0.9, 0.6)
img = np.clip(img, 0, 1)
g2 = cv2.resize(img, (WD // 2, S // 2), interpolation=cv2.INTER_AREA)
Image.fromarray((g2 * 255 + 0.5).astype(np.uint8)).save(tex('ground.webp'), quality=84, method=6)
Image.open(tex('ground.webp')).resize((WD // 4, S // 4), Image.LANCZOS).save(tex('s/ground.webp'), quality=90, method=6)  # for weak phones
m1 = mask.copy()
for r in L['R']:  # 10 = made road, nothing grows there
    if r['k'] != 'dirt':
        cv2.polylines(
            m1, [px(r['p'][:, :2], 0.5)], False, 10, max(int(math.ceil((r['w'] + 0.5) * k / 2)), 2), cv2.LINE_8, 4
        )
Image.fromarray(m1).save(tex('mask.png'))
# height picture: water beds and banks, flat land round water, canals and the village
fill = lambda polys: cv2.resize(cv2.fillPoly(np.zeros((S, WD), np.uint8), polys, 255, cv2.LINE_AA, 4), (WD // 2, S // 2), interpolation=cv2.INTER_AREA)
m = fill([px(q) for w in L['WATER'] for q in ring(w)])
lined = fill([px(ring(Polygon(w['p']).buffer(2.4))[0]) for w in V['waters'] if w.get('l')])  # a farm pond with straight sides, its lining is a mesh
m[lined > 0] = 0
mpp = 2 / k
far = lambda a: cv2.distanceTransform(np.where(a > 127, 0, 255).astype(np.uint8), cv2.DIST_L2, 5) * mpp
ins = cv2.distanceTransform(np.where(m > 127, 255, 0).astype(np.uint8), cv2.DIST_L2, 5) * mpp
out = far(m)
dig = np.interp(ins - out, [-6, 0, 3, 11], [0, 0.6, 1.0, 2.3])
dig = np.maximum(dig, np.interp(cv2.distanceTransform(np.where(lined > 127, 255, 0).astype(np.uint8), cv2.DIST_L2, 5) * mpp, [0, 1.2, 4], [0, 1.2, 2.0]))
ease = lambda d, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((b - d) / (b - a), 0, 1))
can = np.zeros((S, WD), np.uint8)
for c, hw in L['CAN']:
    cv2.polylines(can, [px(c)], False, 255, int(2 * hw * k), cv2.LINE_8, 4)
can = far(cv2.resize(can, (WD // 2, S // 2), interpolation=cv2.INTER_AREA))
flat = np.maximum.reduce([ease(out, 25, 130), ease(can, 22, 110), 0.72 * ease(far(fill([px(core)])), 0, 240), ease(far(fill([px(np.array(q)) for q in V['level']])), 0, 50)])
rel = np.stack([dig * 85, flat * 255, np.zeros_like(dig)], 2)
rel = cv2.resize(rel.astype(np.float32), (WD // 4, S // 4), interpolation=cv2.INTER_AREA)
Image.fromarray((rel + 0.5).clip(0, 255).astype(np.uint8)).save(tex('relief.png'), optimize=True)
print('relief', kb('relief.png'), 'KB')
print('ground', os.path.getsize(tex('ground.webp')) // 1024, 'KB mask', os.path.getsize(tex('mask.png')) // 1024, 'KB')
# map picture with roofs and trees, slightly bigger village detail
M = img.copy()
sh = np.zeros((S, WD), np.uint8)
RC = dict(
    pucca=(208, 200, 186),
    tall=(214, 206, 194),
    tiled=(164, 96, 66),
    shed=(150, 148, 142),
    temple=(232, 214, 178),
    school=(222, 196, 120),
    panchayat=(206, 190, 150),
    dairy=(196, 206, 214),
    tank=(210, 214, 216),
    samadhi=(236, 226, 206),
    vijay=(176, 172, 168),
    genset=(170, 166, 162),
    purano=(232, 196, 140),
    kutir=(196, 170, 150),
    garage=(214, 190, 176),
    huti=(210, 200, 190),
    chai=(170, 104, 78),
    haveli=(240, 222, 192),
    chabutro=(244, 228, 206),
    blockghar=(166, 104, 80),
    pilu=(226, 188, 130),
    anganwadi=(226, 186, 140),
    shelter=(222, 206, 160),
    parlour=(196, 210, 214),
    mandir=(226, 176, 152),
    toran=(226, 180, 158),
    goga=(232, 226, 212),
    dehri=(236, 222, 186),
    hall=(236, 220, 180),
    niche=(236, 200, 170),
    stall=(150, 148, 142),
    mast=(150, 148, 142),
    tile=(196, 182, 168),
    barn=(176, 178, 176),
    sikotar=(238, 206, 176),
    mandap=(196, 188, 178),
    chhatri=(244, 238, 224),
    minar=(232, 196, 178),
    dhaba=(170, 140, 100),
    home=(228, 214, 196),
    ghar=(198, 164, 122),
    chamunda=(240, 206, 188),
    dwar=(236, 214, 206),
    bench=(236, 226, 210),
    kothar=(170, 172, 172),
    thambh=(190, 172, 150),
    kanta=(156, 120, 88),
    dhag=(140, 104, 78),
    thor=(120, 134, 78),
    aakdo=(134, 146, 112),
    thunth=(110, 90, 70),
    falka=(120, 150, 170),
    jhampo=(170, 90, 60),
    padoshi=(236, 190, 160),
    vahan=(176, 176, 172),
    khetar=(226, 224, 214),
    varando=(222, 214, 202),
    angan=(226, 210, 194),
    kaman=(244, 214, 170),
    deri=(246, 236, 222),
    kundi=(150, 170, 170),
    kuvo=(120, 124, 116),
    athkon=(240, 236, 228),
    bor=(196, 160, 140),
)


def foot(x, y, w, d, ry):  # the four corners of a building
    c, s = math.cos(ry), math.sin(ry)
    return [
        (x + c * a * w / 2 + s * b * d / 2, y + s * a * w / 2 - c * b * d / 2)
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))
    ]


T = np.array([(t[1], t[2], t[3], t[0]) for t in L['TR']])
rr = np.array([4.6, 4.4, 3.6, 9.0])
for t in T:
    cv2.circle(
        sh,
        tuple(px([t[:2] + np.array([2.2, -2.2]) * t[2]])[0]),
        int(rr[int(t[3])] * t[2] * k * 16),
        150,
        -1,
        cv2.LINE_AA,
        4,
    )
for b in L['B']:
    cv2.fillPoly(sh, [px(np.array(foot(b['x'] + 2, b['y'] - 2, b['w'], b['d'], b['r'])))], 150, cv2.LINE_AA, 4)
M *= (1 - 0.5 * cv2.GaussianBlur(sh, (0, 0), 1.0).astype(np.float32) / 255)[..., None]
M8 = (np.clip(M, 0, 1) * 255).astype(np.uint8)
B2 = []
# roofs of the house: middle, size and colour, as in T.home
HOME = [(-16.8, -7.2, 11.6, 6.6, (164, 158, 146)), (-6.6, -2.6, 14.6, 4.4, (176, 172, 160)), (-5.2, -7.4, 7.6, 7.0, (206, 204, 196)), (5.8, -7.4, 12.4, 6.4, (224, 196, 104)), (16.8, -5.4, 10, 12.6, (188, 192, 192)), (15, 6.2, 12.6, 5.6, (150, 140, 128))]
# and round the old house by the road, as in vado.js: striped paving, marble court, red tiles, grey sheets
VADO = [(-14.3, -5.7, 4.6, 11.2, (206, 176, 170)), (-8.0, -3.5, 7.8, 6.8, (214, 212, 206)), (-8.05, -9.1, 8.4, 5.2, (170, 86, 64)), (0.4, -3.8, 8.6, 7.8, (168, 164, 156))]
GHAR = [(-3.9, -4.8, 9.6, 7.0, (164, 96, 66)), (6.0, -3.4, 5.4, 9.8, (150, 148, 142))]  # and of the house of the game
for b in L['B']:
    if b['t'] == 'school':
        q = foot(b['x'], b['y'], b['w'], b['d'], b['r'])
        cv2.polylines(M8, [px(np.array(q))], True, (226, 214, 190), 2, cv2.LINE_AA, 4)
        c_, s_ = math.cos(b['r']), math.sin(b['r'])
        for lx, lz, w_, d_ in ((-8, 1.5, 18, 9), (-6, -b['d'] / 2 + 5.2, 18, 8)):  # its two blocks
            B2.append({**b, 'x': b['x'] + c_ * lx + s_ * lz, 'y': b['y'] + s_ * lx - c_ * lz, 'w': w_, 'd': d_})
        continue
    if b['t'] in ('home', 'vado', 'khetar', 'ghar'):  # the roofs one by one; the banks of the pond are painted below
        c_, s_ = math.cos(b['r']), math.sin(b['r'])
        for lx, lz, w_, d_, q, *a_ in dict(home=HOME, vado=VADO, ghar=GHAR).get(b['t'], []):
            B2.append({**b, 'x': b['x'] + c_ * lx + s_ * lz, 'y': b['y'] + s_ * lx - c_ * lz, 'w': w_, 'd': d_, 'rc': q, 'r': b['r'] + sum(a_)})
        continue
    B2.append(b)
L['B'] = B2
for b in L['B']:
    c = np.array(b.get('rc') or RC[b['t']]) * (1 + rng.normal() * 0.06)
    cv2.fillPoly(
        M8,
        [px(np.array(foot(b['x'], b['y'], b['w'], b['d'], b['r'])))],
        tuple(int(min(max(v, 0), 255)) for v in c),
        cv2.LINE_AA,
        4,
    )
for x, y, s in [(b[1], b[2], b[3]) for b in L['BU']]:
    cv2.circle(M8, tuple(px([(x, y)])[0]), int(1.3 * s * k * 16), (98, 108, 66), -1, cv2.LINE_AA, 4)
for t in T:
    c = np.array([(96, 108, 66), (66, 92, 48), (86, 112, 72), (60, 84, 44)][int(t[3])]) * (1 + rng.normal() * 0.09)
    cv2.circle(
        M8,
        tuple(px([t[:2]])[0]),
        int(rr[int(t[3])] * t[2] * 0.8 * k * 16),
        tuple(int(v) for v in np.clip(c, 0, 255)),
        -1,
        cv2.LINE_AA,
        4,
    )
Image.fromarray(cv2.resize(M8, (round(WD * 0.375), 1536), interpolation=cv2.INTER_AREA)).save(tex('map.webp'), quality=80, method=6)
print('map', os.path.getsize(tex('map.webp')) // 1024, 'KB')
