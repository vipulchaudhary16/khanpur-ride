"""What the layouts of all villages share: a house as a box, what surrounds it, and how a layout is written for the page.

Distances are metres from the village's own middle point: x = east, y = north.
Long lists go into site/<village>/village.json as base64 numbers, which keeps the file small; b64() in site/js/core.js reads them.
"""

import base64, json, math, os
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
b64 = lambda a, t: base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()


def dice(x, y, k=0):
    """random numbers that belong to a spot: what is guessed there stays the same when another place is corrected.
    k keeps the questions apart that are asked about the same spot"""
    return np.random.default_rng([round(x * 2) + 10**6, round(y * 2) + 10**6, k])


def chance(P, k=0):
    """the same for many spots at once: one number from 0 to 1 for each x, y"""
    q = np.round(np.asarray(P, float)[:, :2] * 4).astype(np.int64).astype(np.uint64)
    h = q[:, 0] * np.uint64(0x9E3779B97F4A7C15) ^ q[:, 1] * np.uint64(0xC2B2AE3D27D4EB4F) ^ np.uint64(k * 0x165667B19E3779F9 & 0xFFFFFFFFFFFFFFFF)
    for n in (33, 29, 32):
        h = (h ^ h >> np.uint64(n)) * np.uint64(0xBF58476D1CE4E5B9)
    return (h >> np.uint64(11)) / 2.0**53


class Box:
    """a house: middle x, y; w along the front, d deep; r = turn, front looks towards (sin r, -cos r); h = height"""

    __slots__ = 'x y w d r h t f s side zone road area sg keep free seen'.split()

    def __init__(s, x, y, w, d, r, h=0):
        s.x, s.y, s.w, s.d, s.r, s.h = x, y, w, d, r, h
        s.t, s.f, s.s, s.side, s.zone, s.road, s.sg, s.keep, s.free = None, 1, 0, 0, '', None, None, False, 12.0
        s.seen = {}

    def local(s, u, v):  # u along the front, v towards the front
        c, k = math.cos(s.r), math.sin(s.r)
        return s.x + c * u + k * v, s.y + k * u - c * v

    def poly(s, e=0.0):
        a, b = s.w / 2 + e, s.d / 2 + e
        return Polygon([s.local(-a, -b), s.local(a, -b), s.local(a, b), s.local(-a, b)])

    def turn(s, k):  # make another side the front, k quarter turns
        for _ in range(k % 4):
            s.r += math.pi / 2
            s.w, s.d = s.d, s.w


def neighbours(B):
    """which walls are hidden by the house next door: 1 left, 2 right, 4 back"""
    P = [b.poly() for b in B]
    T = STRtree(P)
    for i, b in enumerate(B):
        b.side = 0
        for bit, (u, v) in ((1, (-1, 0)), (2, (1, 0)), (4, (0, -1))):
            n = 0
            for t in (-0.38, 0, 0.38):
                q = b.local(u * (b.w / 2 + 0.55) + t * b.w * (u == 0), v * (b.d / 2 + 0.55) + t * b.d * (v == 0))
                n += any(j != i and B[j].f >= b.f and P[j].contains(Point(q)) for j in T.query(Point(q)))
            if n == 3:
                b.side |= bit


def room(B, others, roads):
    """b.free = open ground in front of the door in metres, up to the next building or the edge of the road, 12 at most.
    others = landmarks as boxes; roads = lines with their width"""
    P = [b.poly() for b in B + others]
    T = STRtree(P)
    G = STRtree([g for g, _ in roads])
    for i, b in enumerate(B):
        nx, ny = math.sin(b.r), -math.cos(b.r)
        b.free = 12.0
        for u in (-0.35, 0, 0.35):
            a = b.local(u * b.w, b.d / 2 + 0.03)
            l = LineString([a, (a[0] + nx * 12, a[1] + ny * 12)])
            for j in T.query(l):
                if j != i and P[j].intersects(l):
                    b.free = min(b.free, P[j].distance(Point(a)))
            for j in G.query(l.buffer(12)):
                g, w = roads[j]
                if g.distance(l) < w / 2:
                    b.free = min(b.free, max(g.distance(Point(a)) - w / 2, 0))


def houses(H, ext, types, trades=(), seeds=False):
    """ordinary buildings: t = type, f = floors, side = walls that are hidden or painted (8 left, 16 right, 32 back), s = trade.
    With seeds, s is the number that decides colours and details; otherwise the page makes one from the spot.
    own = colours and signboards that are known"""
    H = sorted(H, key=lambda b: (int((b.x - ext[0]) // 80), int((b.y - ext[1]) // 80)))  # the page builds squares of 80 m
    o = dict(
        n=len(H),
        types=list(types),
        trades=list(trades),
        t=b64([types.index(b.t) for b in H], 'u1'),
        f=b64([b.f for b in H], 'u1'),
        s=b64([b.side for b in H], 'u1'),
        q=b64([0 if seeds else b.s for b in H], 'u1'),
        e=b64([min(int(b.free * 10), 250) for b in H], 'u1'),
        p=b64(np.round([[b.x * 100, b.y * 100] for b in H]), '<i4'),
        m=b64(np.round([[b.w * 100, b.d * 100] for b in H]), '<u2'),
        r=b64(np.round([b.r * 1e4 for b in H]), '<i2'),
    )
    own = {i: {k: v for k, v in b.seen.items() if k in ('wall', 'trim', 'band', 'col', 'board')} for i, b in enumerate(H) if b.seen}
    return {**o, **({'k': b64([b.s for b in H], '<u4')} if seeds else {}), **({'own': {i: q for i, q in own.items() if q}} if any(own.values()) else {})}


def plants(P):
    """trees or bushes, each as kind, x, y, size, turn (0 to 1)"""
    a = np.asarray(P, float)
    a = a[np.lexsort((a[:, 2] // 60, a[:, 1] // 60))]
    return dict(n=len(a), p=b64(np.round(a[:, 1:3] * 4), '<i2'), d=b64(np.round(np.c_[a[:, 0], a[:, 3] * 200, a[:, 4] * 255]).clip(0, 255), 'u1'))


def fields(F):
    """crop, direction of the rows, corners. Only crops 0 to 4 stand up; the others are painted on the ground and not needed here"""
    F = [f for f in F if f[0] < 5]
    P = [np.round(np.asarray(f[2], float) * 4).astype(int) for f in F]
    return dict(
        n=len(F),
        c=b64([f[0] for f in F], 'u1'),
        a=b64([round((f[1] % math.pi) * 40) for f in F], 'u1'),
        m=b64([len(p) for p in P], 'u1'),
        p=b64(np.vstack(P), '<i2'),
    )


def hedges(H):
    """thorn hedges, each a straight piece from one point to another"""
    return b64(np.round(np.asarray(H, float).reshape(-1, 4) * 4), '<i2')


def write(village, V):
    out = os.path.join(SITE, village, 'village.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(V, f, separators=(',', ':'), ensure_ascii=False)
    print(os.path.normpath(out), os.path.getsize(out) // 1024, 'KB;', {k: len(json.dumps(v)) // 1024 for k, v in V.items()})
