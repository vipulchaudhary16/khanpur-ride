"""Turns Khanpur's layout into what the page loads: map/khanpur/village.json -> site/khanpur/village.json.

village.json next to this file is the layout itself: every house, tree and field with its place in metres. To move a building, change its
x and y there and run this, then ground.py.

    python3 map/khanpur/pack.py      then      python3 map/khanpur/ground.py
"""

import base64, json, math, os, sys
import numpy as np
from shapely.geometry import LineString, Point

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from common import Box, fields, hedges, houses, neighbours, plants, room, write

V = json.load(open(os.path.join(HERE, 'village.json'), encoding='utf-8'))
LINE = {r['id']: LineString([p[:2] for p in r['p']]) for r in V['roads']}
WIDE = {r['id']: r['w'] for r in V['roads']}


def unpack(o):  # trees and bushes: kind, x, y, size, turn
    p = np.frombuffer(base64.b64decode(o['p']), '<i2').reshape(-1, 2) / 8
    d = np.frombuffer(base64.b64decode(o['d']), 'u1').reshape(-1, 3)
    return np.c_[d[:, 0], p, d[:, 1] / 200, d[:, 2] / 255]


def beside(road, s, side, d):
    """a thing d metres from the middle of a road, s metres along it (side 1 = left), looking at the road"""
    l = LINE[road]
    p, q = l.interpolate(s), l.interpolate(s + 0.5)
    dx, dy = (q.x - p.x) / math.dist((p.x, p.y), (q.x, q.y)), (q.y - p.y) / math.dist((p.x, p.y), (q.x, q.y))
    r = math.atan2(dx, -dy) - side * math.pi / 2
    return dict(x=round(p.x - dy * side * d, 2), y=round(p.y + dx * side * d, 2), r=round(math.atan2(math.sin(r), math.cos(r)), 4))


def along(run):
    """poles turned so that the road is on their left, because their lamps hang over that side"""
    left = 0
    for x, y, a in run:
        l = min(LINE.values(), key=lambda l: l.distance(Point(x, y)))
        q = l.interpolate(l.project(Point(x, y)))
        left += math.sin(a) * (q.y - y) + math.cos(a) * (q.x - x)
    return [[x, y, round(a + (-math.pi / 2 if left > 0 else math.pi / 2), 3)] for x, y, a in run]


# ---- houses and landmarks ----
FLOORS = dict(shed=1, tiled=1, pucca=1, tall=2)  # the ordinary kinds
H, LM = [], []
for q in V['b']:
    b = Box(q['x'], q['y'], q['w'], q['d'], q['r'])
    b.t, b.s = q['t'], q['s']
    if b.t in FLOORS:
        b.f = FLOORS[b.t]
        H.append(b)
    else:
        LM.append(q)
LM += [
    dict(t='banyan', x=V['banyan'][0], y=V['banyan'][1], r=0, w=5.1, d=5.1, s=1),
    dict(t='trough', **beside('bazaar', 17, 1, 5.6), w=5.2, d=1.4, s=2),
    dict(t='pipe', **beside('app', 34, -1, 6.2), w=3.8, d=1.1, s=3),
    dict(t='handpump', **beside('app', 604, 1, 4.6), w=1.8, d=1.8, s=4),
]
neighbours(H)
room(H, [Box(q['x'], q['y'], q['w'], q['d'], q['r']) for q in LM], [(LINE[k], WIDE[k]) for k in LINE])

# ---- plants: young fruit trees in rows on the orchards close to a road ----
BUSH = [tuple(b) for b in unpack(V['bushes'])]
n = 0
for f in V['fields']:
    mid = np.mean(f['p'], axis=0)
    if f['c'] != 7 or min(LINE[k].distance(Point(mid)) for k in ('main', 'app', 'farm', 'west', 'southtrk', 'nh')) > 170:
        continue
    c, s = math.cos(f['a']), math.sin(f['a'])
    P = np.array([(x * c + y * s, -x * s + y * c) for x, y in f['p']])
    for v in np.arange(P[:, 1].min() + 2.3, P[:, 1].max(), 4.6):
        X = sorted(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0]) for a, b in zip(P, np.roll(P, -1, 0)) if (a[1] > v) != (b[1] > v))
        for a, b in zip(X[::2], X[1::2]):
            for u in np.arange(a + 2, b, 3.9) if b - a > 2 else ():
                BUSH.append((2 + n % 2, u * c - v * s, u * s + v * c, 0.62 + (n * 37 % 20) / 100, n * 0.381 % 1))
                n += 1
print('houses', len(H), 'landmarks', len(LM), 'young fruit trees', n)

write(
    'khanpur',
    dict(
        ext=V['ext'],
        roads=V['roads'],
        houses=houses(H, V['ext'], list(FLOORS), seeds=True),
        b=LM,
        places=V['places'],
        trees=plants(unpack(V['trees'])),
        bushes=plants(BUSH),
        fields=fields([(f['c'], f['a'], f['p']) for f in V['fields']]),
        hedges=hedges([[*a, *b] for l in V['hedges'] for a, b in zip(l, l[1:])]),
        poles=[dict(k=l['k'], p=along(l['p'])) for l in V['poles']],
        waters=V['waters'],
        canals=V['canals'],
        walls=V['walls'],
        herd=V['herd'],
        banks=V['banks'],
        mesh=V['mesh'],
        nets=V['nets'],
        work=V['work'],
    ),
)
