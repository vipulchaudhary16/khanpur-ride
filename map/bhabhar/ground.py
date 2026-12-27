"""Step 3. Paints the ground from site/bhabhar/village.json and map/bhabhar/data/. Run it after layout.py.

Writes into site/bhabhar/: ground.webp (soil and field colours), mask.png (what grows where) and
relief.png (red: depth below the ground, 85 per metre; green: how flat the land is).
"""

import base64, json, math, os, time
import numpy as np, cv2
from PIL import Image
from shapely.geometry import Polygon
from seen import LAND

T0 = time.time()
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'site', 'bhabhar')
tex = lambda n: os.path.join(OUT, n)
V = json.load(open(tex('village.json'), encoding='utf-8'))
X0, Y0, X1, Y1 = V['ext']
k = 0.8  # pixels per metre while painting
W, H = int((X1 - X0) * k), int((Y1 - Y0) * k)
rng = np.random.default_rng(8)
raw = lambda s, t, n: np.frombuffer(base64.b64decode(s), t).reshape(-1, n)
px = lambda p, s=1.0: np.round(np.stack([(np.asarray(p, float)[:, 0] - X0) * k * s, (Y1 - np.asarray(p, float)[:, 1]) * k * s], 1) * 16).astype(np.int32)
say = lambda n: print('%-9s %4.1f s' % (n, time.time() - T0), {f: os.path.getsize(tex(f)) // 1024 for f in (n + '.webp', n + '.png') if os.path.exists(tex(f))})


def noise(n, sig, seed):
    g = np.random.default_rng(seed).normal(size=(max(8, n * H // W), n)).astype(np.float32)
    g = cv2.GaussianBlur(g, (0, 0), sig)
    return cv2.resize((g - g.mean()) / g.std(), (W, H), interpolation=cv2.INTER_LINEAR)


big, mid, fine = noise(700, 7, 1), noise(2048, 4, 2), noise(5120, 1.6, 3)
C = lambda *c: np.array(c, np.float32) / 255
SOIL = C(182, 152, 112)

# the real colours, brought to the same brightness as the painted ones
sat = cv2.imread(os.path.join(HERE, 'data', 'colour.jpg'))[..., ::-1].astype(np.float32) / 255
sat = sat**1.15
gain = np.array([0.560, 0.505, 0.350], np.float32) / sat.reshape(-1, 3).mean(0)
sat = np.clip(sat * gain, 0.12, 0.92)
satb = cv2.resize(cv2.GaussianBlur(sat, (0, 0), 1.2), (W, H), interpolation=cv2.INTER_CUBIC)
img = SOIL * 0.45 + satb * 0.55
img *= (1 + 0.05 * big + 0.035 * mid + 0.03 * fine)[..., None]
mask = np.full((H, W), 9, np.uint8)
COL = [(98, 112, 68), (178, 164, 74), (150, 142, 98), (100, 122, 66), (84, 112, 62), (160, 134, 104), (168, 152, 114), (112, 120, 76)]
ROW = [2.4, 0, 0, 0, 0, 1.6, 0, 4.2]

# ---- fields
D = dict(np.load(os.path.join(HERE, 'data', 'paint.npz')).items())
o = np.r_[0, np.cumsum(D['m'])]
f32 = np.float32
GR = (1 + 0.07 * mid + 0.05 * fine + 0.04 * big).astype(f32)
BARE = (np.clip(mid * 0.5 + big * 0.6 - 1.15, 0, 1) * 0.5).astype(f32)
EARTH = C(182, 154, 118)
img = img.astype(f32)
say('start')
for i, (c, a) in enumerate(zip(D['c'], D['a'])):
    P = D['p'][o[i] : o[i + 1]]
    lo, hi = P.min(0), P.max(0)
    x0, x1 = max(int((lo[0] - X0) * k) - 4, 0), min(int((hi[0] - X0) * k) + 5, W)
    y0, y1 = max(int((Y1 - hi[1]) * k) - 4, 0), min(int((Y1 - lo[1]) * k) + 5, H)
    if x1 - x0 < 2 or y1 - y0 < 2:
        continue
    m = np.zeros((y1 - y0, x1 - x0), np.uint8)
    cv2.fillPoly(m, [px(P) - np.array([x0, y0]) * 16], 255, cv2.LINE_AA, 4)
    s = slice(y0, y1), slice(x0, x1)
    w = m > 127
    real = satb[s][w].mean(0) if w.any() else SOIL
    b = (C(*COL[c]) * 0.6 + real * 0.4) * (1 + rng.normal() * 0.05) * np.array([1 + rng.normal() * 0.02, 1, 1 + rng.normal() * 0.02])
    v = (np.arange(y0, y1, dtype=np.float32) * f32(-math.cos(a) / k))[:, None] - (np.arange(x0, x1, dtype=np.float32) * f32(math.sin(a) / k))[None]
    t = GR[s] + f32(0.035) * np.sin(v * f32(2 * np.pi / (9 + rng.random() * 6)) + f32(rng.random() * 6))
    if ROW[c]:
        t += f32(0.10) * np.sin(v * f32(2 * np.pi / max(ROW[c], 2.9)))
    m = cv2.GaussianBlur(m, (3, 3), 0.7).astype(np.float32) * f32(1 / 255)
    bare = BARE[s] * m
    t *= m - bare
    b = b.astype(np.float32)
    for j in range(3):
        q = img[s][..., j]
        q *= 1 - m
        q += b[j] * t + EARTH[j] * bare
    cv2.fillPoly(mask, [px(P)], int(c) + 1, cv2.LINE_8, 4)
say('fields')


def lay(m, col, blur, a=1.0, t=0.05, rough=0.0):
    """colour everything in the 0/255 picture m"""
    m = cv2.GaussianBlur(m, (0, 0), blur).astype(np.float32) / 255
    if rough:
        m = np.clip(m * (1 + rough * mid + rough * fine), 0, 1)
    ys, xs = np.nonzero(cv2.resize(m, (W // 16, H // 16), interpolation=cv2.INTER_AREA) > 1e-4)
    if not len(ys):
        return
    s = slice(max(ys.min() * 16 - 16, 0), ys.max() * 16 + 32), slice(max(xs.min() * 16 - 16, 0), xs.max() * 16 + 32)
    m = m[s] * f32(a)
    g = (1 + f32(t) * (mid[s] + fine[s])) * m
    for j in range(3):  # only the part of the picture that changes
        q = img[s][..., j]
        q *= 1 - m
        q += C(*col)[j] * g


blank = lambda: np.zeros((H, W), np.uint8)
fill = lambda polys, v=255, m=None, how=cv2.LINE_AA: cv2.fillPoly(blank() if m is None else m, polys, v, how, 4)

# ---- houses
HS = V['houses']
pos, siz, turn = raw(HS['p'], '<i4', 2) / 100, raw(HS['m'], '<u2', 2) / 100, raw(HS['r'], '<i2', 1)[:, 0] / 1e4
kind = [HS['types'][i] for i in raw(HS['t'], 'u1', 1)[:, 0]]
lm = V['b']
pos = np.vstack([pos, [[b['x'], b['y']] for b in lm]])
siz = np.vstack([siz, [[b['w'], b['d']] for b in lm]])
turn = np.r_[turn, [b['r'] for b in lm]]
kind += [b['t'] for b in lm]
c, s = np.cos(turn), np.sin(turn)


def feet(e=0.0):
    w, d = siz[:, 0] / 2 + e, siz[:, 1] / 2 + e
    f = lambda a, b: np.c_[pos[:, 0] + c * a * w + s * b * d, pos[:, 1] + s * a * w - c * b * d]
    return np.stack([f(-1, -1), f(1, -1), f(1, 1), f(-1, 1)], 1)


zones = {n: np.array(p, float) for n, p in V['zones'].items()}
yard = feet(5.5)
m = fill([px(p) for p in yard])
lay(m, (196, 163, 121), 3.2, 0.9)  # trodden earth round every house
mask[fill([px(p) for p in feet(4.0)], how=cv2.LINE_8) > 0] = 0
for n, p in zones.items():
    m = fill([px(p)])
    lay(m, (178, 160, 136) if n == 'town' else (202, 170, 127), 6.0, 0.9 if n != 'town' else 0.82, 0.055)
    mask[m > 127] = 11 if n == 'town' else 0  # 11: open ground in the town, with weeds, stones and litter
for q in np.split(D['yp'], np.cumsum(D['ym'])[:-1]):
    m = fill([px(q)])
    lay(m, (198, 166, 124), 2.0, 0.9)
    mask[m > 127] = 0
# ---- yards: swept and trodden bare, dark where the cattle stand
Z_ = dict(np.load(os.path.join(HERE, 'data', 'plots.npz')).items())
o = np.r_[0, np.cumsum(Z_['m'])]
PL_ = [px(Z_['p'][o[i] : o[i + 1]]) for i in range(len(Z_['m']))]
lay(fill([p for p, k_ in zip(PL_, Z_['k']) if not k_]), (200, 170, 130), 2.2, 0.5, 0.05, 0.3)
lay(fill([p for p, k_ in zip(PL_, Z_['k']) if k_]), (206, 178, 139), 1.0, 0.86, 0.045, 0.12)
mask[fill(PL_, how=cv2.LINE_8) > 0] = 0
TH = V['things']
at_, kd_ = raw(TH['p'], '<i4', 2) / 100, [TH['kinds'][i] for i in raw(TH['t'], 'u1', 1)[:, 0]]
for names, R_, col, a_ in (
    (('tie', 'chhapri', 'cattle', 'goats'), 2.7, (146, 118, 88), 0.6),
    (('heap', 'chhana', 'cakes'), 2.0, (138, 112, 84), 0.5),
    (('pump', 'tub', 'havado'), 1.9, (142, 122, 98), 0.55),
    (('hay', 'pula'), 2.6, (222, 198, 142), 0.55),
):
    m = blank()
    for (x, y), t_ in zip(at_, kd_):
        if t_ in names:
            cv2.circle(m, tuple(int(v) for v in px([[x, y]])[0]), int(R_ * k * 16), 255, -1, cv2.LINE_AA, 4)
    lay(m, col, 1.1, a_, 0.08, 0.5)
say('houses')

# ---- ponds
ring = lambda g: [np.array(q.exterior.coords) for q in (g.geoms if g.geom_type == 'MultiPolygon' else [g])]
WA = [Polygon(w['p']) for w in V['waters']]
m = fill([px(q) for w in WA for q in ring(w.buffer(8))])
lay(m, (166, 142, 108), 4.0, 0.9)
mask[m > 127] = 0
lay(fill([px(q) for w in WA for q in ring(w)]), (62, 74, 70), 2.0)


# ---- roads
def road(r):
    p = np.vstack([[r['o']], raw(r['p'], '<i2', 2)]).cumsum(0) / 100
    return p, r['w'], r['k']


RD = [road(r) for r in V['roads']]


def strokes(kinds, more):
    m = blank()
    for p, w, kd in RD:
        if kd in kinds:
            cv2.polylines(m, [px(p)], False, 255, max(int(round((w + more) * k)), 1), cv2.LINE_AA, 4)
    return m


rail = np.array(V['rail'])
m = blank()
cv2.polylines(m, [px(rail)], False, 255, int(9 * k), cv2.LINE_AA, 4)
lay(m, (128, 118, 108), 1.0, 0.95)
mask[m > 100] = 10
lay(strokes(('hwy', 'rural', 'village'), 4.5), (198, 172, 138), 2.4, 0.75, 0.04, 0.35)
lay(strokes(('cc', 'lane'), 2.5), (190, 164, 130), 2.0, 0.6, 0.04)
for g in LAND:  # ground that has been seen: its own colour, litter and stones but no grass
    if 'earth' in g:
        m = fill([px(g['ring'])])
        lay(m, g['earth'], 2.6, 0.88, 0.075, 0.12)
        mask[m > 127] = 11
lay(strokes(('dirt',), 1.6), (204, 178, 140), 1.4, 0.85, 0.04, 0.25)
for kd, col in (('cc', (168, 157, 142)), ('lane', (200, 170, 130)), ('village', (128, 123, 116)), ('rural', (118, 114, 109)), ('hwy', (104, 102, 99))):
    lay(strokes((kd,), 0), col, 0.7, 0.93, 0.03)
mask[strokes(('hwy', 'rural', 'village', 'cc', 'lane'), 0.6) > 110] = 10
mask[(strokes(('dirt',), 0.4) > 110)] = 0
say('roads')
img = np.clip(img, 0, 1)
g2 = cv2.resize(img, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
Image.fromarray((g2 * 255 + 0.5).astype(np.uint8)).save(tex('ground.webp'), quality=80, method=4)
Image.fromarray((cv2.resize(g2, (W // 4, H // 4), interpolation=cv2.INTER_AREA) * 255 + 0.5).astype(np.uint8)).save(
    tex('ground_s.webp'), quality=84, method=4
)  # for weak phones
Image.fromarray(cv2.resize(mask, (6144, 2112), interpolation=cv2.INTER_NEAREST)).save(tex('mask.png'))
say('ground')
say('mask')

# ---- height picture: water beds and banks, flat land round water, the railway, towns
q = 2 / k
half = lambda m: cv2.resize(m, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
m = half(fill([px(r) for w in WA for r in ring(w)]))
far = lambda a: cv2.distanceTransform(np.where(a > 127, 0, 255).astype(np.uint8), cv2.DIST_L2, 5) * q
ins = cv2.distanceTransform(np.where(m > 127, 255, 0).astype(np.uint8), cv2.DIST_L2, 5) * q
out = far(m)
dig = np.interp(ins - out, [-6, 0, 3, 11], [0, 0.6, 1.0, 2.3])
ease = lambda d, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((b - d) / (b - a), 0, 1))
rl = blank()
cv2.polylines(rl, [px(rail)], False, 255, 9, cv2.LINE_8, 4)
bare = blank()
for g in LAND:
    if 'earth' in g:
        fill([px(g['ring'])], 255, bare)
flat = np.maximum.reduce(
    [ease(far(half(bare)), 0, 60), ease(out, 25, 130), ease(far(half(rl)), 14, 110), 0.74 * ease(far(half(fill([px(p) for p in zones.values()]))), 0, 240)]
)
rel = np.stack([dig * 85, flat * 255, np.zeros_like(dig)], 2)
rel = cv2.resize(rel.astype(np.float32), (W // 4, H // 4), interpolation=cv2.INTER_AREA)
Image.fromarray((rel + 0.5).clip(0, 255).astype(np.uint8)).save(tex('relief.png'), optimize=True)
say('relief')
