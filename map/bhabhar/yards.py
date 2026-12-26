"""The ground round the houses: which ground belongs to which house, its wall or hedge with a gate, and what stands
about there. layout.py calls this.

All of it is GUESSED. Open data knows the houses, the roads and the trees; it does not know a single yard wall,
charpoy or handcart. Only the room is real: nothing stands in a house, on a road or in water.
"""

import math
from collections import Counter, defaultdict
import numpy as np, shapely
from shapely.geometry import LineString, MultiPoint, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from common import b64, chance, dice

FENCES = ['mud', 'thorn', 'brick', 'block', 'plaster']
THINGS = [
    'khatlo', 'chhana', 'cakes', 'hay', 'pula', 'wood', 'tie', 'pump', 'drum', 'line', 'cart', 'trolley', 'plough', 'bricks', 'sand', 'gravel', 'chulo', 'tulsi', 'cutter', 'chhapri', 'tub', 'sacks', 'heap', 'thorns', 'litter',
    'cattle', 'goats', 'pipes', 'logs', 'laari', 'bin', 'dp', 'bench', 'umbrella', 'cricket', 'vehicle', 'otlo', 'tyres', 'tanker', 'mandap', 'gate',
    'stall', 'rubble', 'hoarding', 'trough', 'net', 'irongate', 'bougain',
    'van', 'pickup', 'car', 'jeep', 'bike', 'scooter', 'rick', 'chhakdo', 'tractor', 'truck',
]  # fmt: skip
big = lambda g: max(g.geoms, key=lambda q: q.area) if hasattr(g, 'geoms') and len(g.geoms) else g
polys = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and not q.is_empty]
lines = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > 0]


def rect(x, y, a, w, d):
    c, s = math.cos(a), math.sin(a)
    return Polygon([(x + u * c + v * s, y + u * s - v * c) for u, v in ((-w / 2, d / 2), (w / 2, d / 2), (w / 2, -d / 2), (-w / 2, -d / 2))])


class Yards:
    def __init__(self, houses, solid, roads, nogo, ponds, trees):
        """houses, solid: boxes with .poly(); roads: [(line, width, kind)]; nogo: polygons nothing may stand in"""
        self.H = houses
        self.HP = [b.poly() for b in houses]
        self.S = [b.poly() for b in solid]
        self.AP = self.HP + self.S
        self.AT = STRtree(self.AP)
        self.RG = [g for g, _, _ in roads]
        self.RW = np.array([w for _, w, _ in roads])
        self.RK = [k for _, _, k in roads]
        self.RT = STRtree(self.RG)
        self.nogo = nogo + [p.buffer(2.5) for p in ponds]
        self.NT = STRtree(self.nogo) if self.nogo else None
        self.TP = [Point(x, y).buffer(0.55 if s < 1 else 0.8, 3) for x, y, _, s in trees]
        self.TT = STRtree(self.TP)
        self.fences, self.things, self.plots, self.gates = [], [], [], []

    # ---- helpers
    def roads_near(self, g, more):
        """the ground of all roads near g, each made wider by more"""
        return unary_union(
            [self.RG[j].buffer(self.RW[j] / 2 + more) for j in self.RT.query(g.buffer(9 + more)) if self.RG[j].distance(g) < self.RW[j] / 2 + more]
        )

    def edge(self, p):
        """how far a point is from the edge of the nearest road"""
        c = [self.RG[j].distance(p) - self.RW[j] / 2 for j in self.RT.query(p.buffer(40))]
        return min(c) if c else 40.0

    def away(self, g, houses=0.35, roads=0.7):
        """g without houses, roads and other places that must stay free"""
        b = [self.AP[j].buffer(houses, join_style=2) for j in self.AT.query(g)]
        b += [self.nogo[j] for j in self.NT.query(g)] if self.NT else []
        b += [self.TP[j] for j in self.TT.query(g)]
        r = self.roads_near(g, roads)
        return g.difference(unary_union(b + [r]))

    def open(self, zone, houses, roads, wide):
        """ground in a zone that is no yard, house or road, and nowhere narrower than twice wide"""
        g = self.away(zone, houses, roads)
        T = STRtree([p['g'] for p in self.plots]) if self.plots else None
        if T:
            g = g.difference(unary_union([self.plots[j]['g'].buffer(1.0) for j in T.query(g)]))
        if self.things:
            pts = shapely.points([(t[1], t[2]) for t in self.things])
            g = g.difference(shapely.union_all(shapely.buffer(pts[shapely.intersects(g, pts)], 2.6)))
        return g.buffer(-wide).buffer(wide * 0.92)

    def add(self, t, x, y, r=0.0, q=None):
        self.things.append((THINGS.index(t), x, y, r % (2 * math.pi), int(dice(x, y).integers(0, 256)) if q is None else q))

    def fit(self, rng, free, t, w, d, a=None, near=None, reach=5.0, tries=9, pad=0.25, q=None):
        """puts one thing of w by d metres somewhere in the free ground; returns what is left of it"""
        if free.is_empty:
            return free, False
        r = min(w, d) / 2 + pad
        c = free.buffer(-r)
        if near is not None:
            c = c.intersection(near.buffer(reach))
        if c.is_empty:
            return free, False
        x0, y0, x1, y1 = c.bounds
        shapely.prepare(c)
        n = 0
        for _ in range(60):
            p = Point(x0 + (x1 - x0) * rng.random(), y0 + (y1 - y0) * rng.random())
            if not c.contains(p):
                continue
            n += 1
            b = rng.random() * 6.283 if a is None else a + rng.normal() * 0.07
            s = rect(p.x, p.y, b, w + 2 * pad, d + 2 * pad)
            if free.contains(s):
                self.add(t, p.x, p.y, b, q)
                return free.difference(s.buffer(0.35, join_style=2)), True
            if n >= tries:
                break
        return free, False

    # ---- plots: every bigger house gets the ground round it, sheds and huts close by belong to it
    def share(self, idx, margin, limit=None):
        H, HP = self.H, self.HP
        d = np.full(len(HP), 1e9)
        if self.RG:  # nobody comes near the farthest farms, so their yards stay empty
            a, q = self.RT.query_nearest(np.array(HP, dtype=object)[idx], return_distance=True, all_matches=False)
            d[np.array(idx)[a[0]]] = q
        idx = [i for i in idx if not HP[i].is_empty and d[i] < 110]
        main = [i for i in idx if H[i].w * H[i].d >= 24]
        T = STRtree([HP[i] for i in main])
        own = {i: [i] for i in main}
        for i in idx:
            if i in own:
                continue
            c = [(HP[main[j]].distance(HP[i]), main[j]) for j in T.query(HP[i].buffer(7))]
            c = [q for q in c if q[0] < 6]
            if c:
                own[min(c)[1]].append(i)
            else:
                own[i] = [i]
        pts, who = [], []
        for m, L in own.items():
            for i in L:
                rng = dice(H[i].x, H[i].y, 20)
                e = HP[i].buffer(-0.12, join_style=2).exterior
                n = max(8, int(e.length / 1.1))
                for s in np.linspace(0, e.length, n, endpoint=False):
                    q = e.interpolate(s)
                    pts.append((q.x + rng.normal() * 0.01, q.y + rng.normal() * 0.01))
                    who.append(m)
        cells = shapely.get_parts(shapely.voronoi_polygons(MultiPoint(pts), ordered=True))
        by = defaultdict(list)
        for c, m in zip(cells, who):
            by[m].append(c)
        out = []
        for m, L in own.items():
            b = H[m]
            f, k, l, r = margin(b, dice(b.x, b.y, 21))
            u0, u1, v0, v1 = -b.w / 2 - l, b.w / 2 + r, -b.d / 2 - k, b.d / 2 + f
            g = Polygon([b.local(u, v) for u, v in ((u0, v1), (u1, v1), (u1, v0), (u0, v0))])
            if len(L) > 1:
                g = unary_union([g, unary_union([HP[i] for i in L]).convex_hull.buffer(1.1, join_style=2)])
            g = g.intersection(shapely.union_all(by[m]))
            if limit is not None:
                g = g.intersection(limit)
            g = g.difference(self.roads_near(g, 0.75))
            no = [self.nogo[j] for j in self.NT.query(g)] if self.NT else []
            if no:
                g = g.difference(unary_union(no))
            g = big(g.buffer(-0.8, join_style=2).buffer(0.8, join_style=2))
            if g.is_empty or g.geom_type != 'Polygon' or g.area < 30:
                continue
            g = Polygon(g.exterior).simplify(0.45)
            if g.geom_type == 'Polygon' and g.is_valid and g.area > 30:
                out.append(dict(m=m, own=L, g=g))
        self.plots += out
        return out

    def fence(self, P, kind):
        """walls and hedges along the plots; a wall between two neighbours is built once"""
        H = self.H
        if not P:
            return
        T = STRtree([p['g'] for p in P])
        done = defaultdict(list)
        cell = lambda x, y: (int(x // 24), int(y // 24))
        for i in chance([(H[p['m']].x, H[p['m']].y) for p in P], 22).argsort():
            p = P[i]
            b, g = H[p['m']], p['g']
            rng = dice(b.x, b.y, 23)
            p['kind'] = k = kind(b, rng)
            ring = LineString(g.exterior.coords)
            door = Point(b.local(0, b.d / 2))
            # the gate: close to a road and to the door, and not into a neighbour's yard
            S = np.arange(0, ring.length, 0.7)
            pt = shapely.line_interpolate_point(ring, S)
            u, v = (
                shapely.get_coordinates(shapely.line_interpolate_point(ring, np.maximum(S - 0.5, 0))),
                shapely.get_coordinates(shapely.line_interpolate_point(ring, np.minimum(S + 0.5, ring.length))),
            )
            c = shapely.get_coordinates(pt)
            t = (v - u) / np.maximum(np.hypot(*(v - u).T), 1e-6)[:, None]
            out = c + np.c_[t[:, 1], -t[:, 0]] * (1.6 if shapely.is_ccw(g.exterior) else -1.6)
            out = shapely.points(out)
            e = np.full(len(S), 40.0)
            for j in self.RT.query(g.buffer(40)):
                e = np.minimum(e, shapely.distance(self.RG[j], pt) - self.RW[j] / 2)
            cost = e + 0.3 * shapely.distance(door, pt)
            for j in T.query(g.buffer(2)):
                if j != i:
                    cost += 14 * shapely.contains(P[j]['g'], out)
            for j in self.AT.query(g.buffer(2)):
                cost += 30 * (shapely.distance(self.AP[j], pt) < 1.5)
            n = int(cost.argmin())
            q, a = pt[n], math.atan2(t[n, 1], t[n, 0])
            p['gate'] = q
            if k is None:
                continue
            w = 1.25 + rng.random() * (0.9 if g.area < 160 else 1.4)
            # neither post may stand in the lane: at a corner the gate is narrower
            while w > 0.9 and any(
                self.RG[j].distance(Point(q.x + math.cos(a) * w * e_, q.y + math.sin(a) * w * e_)) < self.RW[j] / 2 + 0.2
                for e_ in (-1, 1)
                for j in self.RT.query(q.buffer(w + 4))
            ):
                w -= 0.15
            cut = [q.buffer(w)] + [self.AP[j].buffer(0.3, join_style=2) for j in self.AT.query(g.buffer(1))]
            near = {id(f): f for x, y in g.exterior.coords for dx in (-1, 0, 1) for dy in (-1, 0, 1) for f in done[(cell(x, y)[0] + dx, cell(x, y)[1] + dy)]}
            cut += [f.buffer(0.8, cap_style=2) for f in near.values()]
            if rng.random() < 0.26:  # open towards the street
                n = (math.sin(b.r), -math.cos(b.r))
                cut.append(rect(door.x + n[0] * 14, door.y + n[1] * 14, b.r, b.w + 9, 27))
            h = {
                'mud': 0.95 + rng.random() * 0.55,
                'thorn': 0.95 + rng.random() * 0.4,
                'brick': 1.1 + rng.random() * 0.6,
                'block': 1.2 + rng.random() * 0.6,
                'plaster': 1.25 + rng.random() * 0.6,
            }[k]
            c = int(rng.integers(0, 256))
            left = ring.difference(unary_union(cut))
            left = shapely.line_merge(left) if left.geom_type == 'MultiLineString' else left
            for l in lines(left):
                l = l.simplify(0.2)
                if l.length < 1.6:
                    continue
                self.fences.append((k, h, c, list(l.coords)))
                for x, y in l.coords:
                    done[cell(x, y)].append(l)
                for s in np.arange(12, l.length, 12):
                    z = l.interpolate(s)
                    done[cell(z.x, z.y)].append(l)
            if not self.AT.query(q.buffer(w + 0.4), predicate='intersects').size:
                self.gates.append((k, h, c, q.x, q.y, a, w))

    # ---- what stands in the yards of a village
    def furnish(self, P):
        H = self.H
        for p in P:
            b, g, a = H[p['m']], p['g'], H[p['m']].r
            rng = dice(b.x, b.y, 24)
            door = Point(b.local(0, b.d / 2 + 0.6))
            free = self.away(g.buffer(-0.45), 0.4, 1.0)
            free = free.difference(unary_union([LineString([door, p['gate']]).buffer(1.0), p['gate'].buffer(1.9)]))
            A = free.area
            if A < 6:
                continue
            big_, farm, R = b.w * b.d >= 24, b.zone == 'farm', rng.random
            wall = self.HP[p['m']]
            todo = []
            if big_ and R() < 0.62 and A > 34:
                todo.append(('tie', 3.4, 4.2, None, 99))
            if R() < 0.15 and A > 80:
                todo.append(('chhapri', 4.4, 3.4, a + math.pi / 2 * rng.integers(0, 4), 99))
            if R() < 0.62 and big_:
                todo.append(('khatlo', 1.1, 2.1, a + (math.pi / 2 if R() < 0.6 else 0.2), 7))
            if R() < 0.30 and big_:
                todo.append(('tulsi', 0.8, 0.8, a, 6))
            if R() < 0.42 and A > 26:
                todo.append(('chhana', 3.2, 1.8, a + (math.pi / 2 if R() < 0.4 else 0), 99))
            if R() < 0.34 and A > 45:
                todo.append(('hay', 2.9, 2.9, None, 99))
            if R() < 0.17 and A > 90:
                todo.append(('pula', 5.2, 2.4, a + (math.pi / 2 if R() < 0.5 else 0), 99))
            if R() < 0.44:
                todo.append(('wood', 2.1, 1.3, a + rng.normal() * 0.2, 99))
            if R() < 0.42:
                todo.append(('drum', 1.3, 0.8, a, 2.2))
            if R() < 0.30 and big_:
                todo.append(('tub', 1.9, 1.4, a, 3.2))
            if R() < 0.26:
                todo.append(('chulo', 1.2, 0.8, a, 3.0))
            if R() < 0.27 and A > 24:
                todo.append(('line', 4.2, 0.5, a, 99))
            if R() < 0.22 and A > 24:
                todo.append(('cakes', 2.6, 2.0, a, 99))
            for t, k, w, d in (
                ('bricks', 0.13, 1.7, 1.1),
                ('sand', 0.08, 2.8, 2.8),
                ('plough', 0.10, 1.9, 1.3),
                ('cutter', 0.10, 1.4, 1.2),
                ('cart', 0.055, 2.0, 4.6),
                ('trolley', 0.07, 2.4, 4.6),
                ('sacks', 0.07, 1.4, 0.8),
                ('pump', 0.035, 2.2, 1.8),
                ('tyres', 0.05, 0.9, 0.9),
                ('logs', 0.08, 3.6, 0.9),
                ('goats', 0.10, 3.6, 3.0),
            ):
                if R() < k * (1.5 if farm and t in ('trolley', 'plough', 'cart', 'pump') else 1) and A > w * d * 5:
                    todo.append((t, w, d, None if t in ('sand', 'goats') else a + math.pi / 2 * rng.integers(0, 4), 99))
            for t, w, d, r, reach in todo:
                free, _ = self.fit(rng, free, t, w, d, r, wall if reach < 99 else None, reach, 8)

    # ---- a platform to sit on round some of the big trees that stand in the open near a road
    def shade(self, trees, zones, gap=75):
        for z in zones:
            shapely.prepare(z)
        c = [(x, y, s) for x, y, k, s in trees if k in (1, 3) and (s > 0.8 or k == 3) and any(z.contains(Point(x, y)) for z in zones)]
        put, QT = [], STRtree([q['g'] for q in self.plots])
        for i in chance(c, 25).argsort():
            x, y, s = c[i]
            p = Point(x, y)
            if any(math.hypot(x - a, y - b) < gap for a, b in put) or not 3.4 < self.edge(p) < 16:
                continue
            if any(self.AP[j].distance(p) < 3.6 for j in self.AT.query(p.buffer(3.6))) or (
                self.NT and self.NT.query(p.buffer(2.6), predicate='intersects').size
            ):
                continue
            if len(put) > 46 or QT.query(p.buffer(1.6), predicate='intersects').size:
                continue
            put.append((x, y))
            self.add('otlo', x, y, dice(x, y, 26).random() * 6.283)

    def games(self, ground, most=10):
        """a cricket pitch on some of the big open grounds, with the children who play there"""
        n = 0
        took = []
        for q in sorted((q for g in polys(ground) for q in polys(g.buffer(-11))), key=lambda q: -q.area):
            p = q.representative_point()
            rng = dice(p.x, p.y, 27)
            if q.area < 8 or n >= most or (most > 1 and rng.random() < 0.35):
                continue
            self.add('cricket', p.x, p.y, rng.random() * 6.283)
            took.append(p.buffer(11))
            n += 1
        return ground.difference(unary_union(took))

    # ---- the edges of the streets
    def street(self, posts, shops, town, zones):
        PT = STRtree([Point(p).buffer(0.75) for p in posts])
        SP = np.array([(b.x, b.y) for b in shops])
        TH = defaultdict(list)
        cell = lambda x, y: (int(x // 8), int(y // 8))
        for t in self.things:
            TH[cell(t[1], t[2])].append((t[1], t[2]))
        F = [LineString(f[3]) for f in self.fences]
        FT = STRtree(F)

        def ok(s, me, e=0.45):
            if PT.query(s, predicate='intersects').size or any(self.AP[j].distance(s) < e for j in self.AT.query(s.buffer(e))):
                return False
            if any(F[j].distance(s) < 0.5 for j in FT.query(s.buffer(0.5))) or self.NT.query(s, predicate='intersects').size:
                return False
            if any(self.RG[j].distance(s) < self.RW[j] / 2 + (0.05 if j == me else 0.6) for j in self.RT.query(s.buffer(9))):
                return False
            x, y = s.centroid.x, s.centroid.y
            k = cell(x, y)
            return all(math.hypot(x - a, y - b) > 2.7 for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in TH[(k[0] + i, k[1] + j)])

        def side(j, s, q, off):
            g = self.RG[j]
            p, a, b = g.interpolate(s), g.interpolate(max(s - 1.5, 0)), g.interpolate(min(s + 1.5, g.length))
            d = np.array([b.x - a.x, b.y - a.y])
            d /= np.hypot(*d) or 1
            n = np.array([d[1], -d[0]]) * q  # away from the road
            c = np.array([p.x, p.y]) + n * (self.RW[j] / 2 + off)
            return c, math.atan2(-n[0], n[1])  # front towards the road

        def put(t, c, r):
            self.add(t, c[0], c[1], r)
            TH[cell(*c)].append((c[0], c[1]))

        for j, g in enumerate(self.RG):
            if self.RK[j] in ('rail', 'dirt') or g.length < 14:
                continue
            wide = self.RK[j] == 'hwy'
            m = g.interpolate(0.5, normalized=True)
            for q in (-1, 1):
                rng = dice(m.x, m.y, 30 + q)
                s = 4 + rng.random() * 9
                while s < g.length - 4:
                    c, r = side(j, s, q, 2.3 if wide else 0.95)
                    n = int((np.hypot(SP[:, 0] - c[0], SP[:, 1] - c[1]) < 26).sum()) if len(SP) else 0
                    a, b, e = rng.random(3)
                    if n >= 2 and a < min(0.62, n / 15) and ok(rect(c[0], c[1], r, 2.1, 1.3), j):
                        put('umbrella' if b < 0.2 else 'laari', c, r)
                    s += 6.5 + e * 9
        # further apart: bins, benches, transformers. Ten tries on each road with dice of its own, so that a new road elsewhere moves none
        for t, gap, w, d, off in (('dp', 210, 3.0, 1.0, 1.1), ('bin', 90, 1.4, 0.8, 0.7), ('bench', 120, 1.8, 0.7, 0.8)):
            tries = []
            for j, g in enumerate(self.RG):
                if self.RK[j] not in ('rail', 'dirt') and g.length >= 20:
                    m = g.interpolate(0.5, normalized=True)
                    rng = dice(m.x, m.y, gap)
                    tries += [(rng.random(), j, 5 + rng.random() * (g.length - 10), 1 if rng.random() < 0.5 else -1) for _ in range(10)]
            seen = []
            for _, j, s, q in sorted(tries):
                c, r = side(j, s, q, off + d / 2)
                p = Point(c)
                if any(math.hypot(c[0] - a, c[1] - b) < gap for a, b in seen):
                    continue
                if not (town.contains(p) or any(z.contains(p) for n, z in zones.items() if n != 'old' and t != 'bin')):
                    continue
                if ok(rect(c[0], c[1], r, w, d), j, 0.7):
                    put(t, c, r)
                    seen.append(tuple(c))

    # ---- open ground that belongs to nobody in particular
    def scatter(self, ground, per, mix, step=6.5):
        """ground: polygon(s); per: square metres for one thing; mix: [(kind, how common, width, depth)]"""
        W = np.array([m[1] for m in mix], float)
        W /= W.sum()
        G = [g for g in polys(ground) if g.area >= 30]
        x0, y0, x1, y1 = (int(v // 3) for v in unary_union(G).bounds)
        c = np.stack(np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)), -1).reshape(-1, 2) * 3.0
        c += np.c_[chance(c, 40), chance(c, 41)] * 3
        c = c[chance(c, 42) < 2.2 * 9 / per]
        put = defaultdict(list)
        near = STRtree(G)
        shapely.prepare(near.geometries)
        for i in chance(c, 43).argsort():
            x, y = c[i]
            k = int(x // step), int(y // step)
            if any(math.hypot(x - a, y - b) < step for u in (-1, 0, 1) for v in (-1, 0, 1) for a, b in put[(k[0] + u, k[1] + v)]):
                continue
            rng = dice(x, y, 44)
            t, _, w, d = mix[int(rng.choice(len(mix), p=W))]
            b = rng.random() * 6.283
            s = rect(x, y, b, w, d)
            if len(near.query(s, predicate='within')):
                self.add(t, x, y, b)
                put[k].append((x, y))


def pack(Y, ext):
    """the fences and things as short lists for village.json, sorted by the square of 80 m they stand in"""
    key = lambda x, y: (int((x - ext[0]) // 80), int((y - ext[1]) // 80))
    F = sorted(Y.fences, key=lambda f: key(*f[3][0]))
    P = [np.round(np.array(f[3]) * 100).astype(int) for f in F]
    assert all(len(p) < 256 and (np.abs(np.diff(p, axis=0)) < 32767).all() for p in P)
    fences = dict(
        n=len(F), kinds=FENCES, k=b64([FENCES.index(f[0]) for f in F], 'u1'), h=b64([round(f[1] * 50) for f in F], 'u1'), c=b64([f[2] for f in F], 'u1'), m=b64([len(p) for p in P], 'u1'),
        o=b64([p[0] for p in P], '<i4'), p=b64(np.vstack([np.diff(p, axis=0) for p in P]), '<i2'),
    )  # fmt: skip
    T = sorted(Y.things, key=lambda t: key(t[1], t[2]))
    things = dict(
        n=len(T), kinds=THINGS, t=b64([t[0] for t in T], 'u1'), q=b64([t[4] for t in T], 'u1'), r=b64([round(t[3] / (2 * math.pi) * 256) % 256 for t in T], 'u1'), p=b64(np.round([[t[1] * 100, t[2] * 100] for t in T]), '<i4'),
    )  # fmt: skip
    G = Y.gates
    gates = [[FENCES.index(g[0]), round(g[1], 2), g[2], round(g[3], 2), round(g[4], 2), round(g[5], 3), round(g[6], 2)] for g in G]
    print('fences', len(F), Counter(f[0] for f in F), round(sum(LineString(f[3]).length for f in F) / 1000, 1), 'km; gates', len(G))
    print('things', len(T), dict(Counter(THINGS[t[0]] for t in T).most_common()))
    return fences, things, gates
