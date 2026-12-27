"""Step 2b. Real house outlines -> simple boxes with a front, a height and a kind.

Real: where every house stands, its size, the way it is turned and roughly how high it is.
Guessed: which side is the front, what it is used for and everything about its look.
"""

import math
import numpy as np
from shapely.geometry import Point, LineString, box
from shapely.strtree import STRtree
from shapely import affinity
from common import Box, dice


def boxes(poly, h):
    """one outline -> one or more rectangles that follow it"""
    c = np.array(poly.minimum_rotated_rectangle.exterior.coords)
    e = c[1] - c[0]
    a = math.degrees(math.atan2(e[1], e[0]))
    o = poly.centroid
    P = affinity.rotate(poly, -a, origin=o)
    out = []

    def cut(p, n):
        x0, y0, x1, y1 = p.bounds
        W, D = x1 - x0, y1 - y0
        fill = p.area / max(W * D, 1e-6)
        if fill < 0.8 and p.area > 60 and n < 3:
            best = None
            for ax in (0, 1):
                L = W if ax == 0 else D
                for t in np.arange(0.2, 0.81, 0.1):
                    if min(t, 1 - t) * L < 3.2:
                        continue
                    m = (x0 if ax == 0 else y0) + L * t
                    A = p.intersection(box(x0 - 1, y0 - 1, m if ax == 0 else x1 + 1, y1 + 1 if ax == 0 else m))
                    B = p.intersection(box(m if ax == 0 else x0 - 1, y0 - 1 if ax == 0 else m, x1 + 1, y1 + 1))
                    k = sum((lambda b: (b[2] - b[0]) * (b[3] - b[1]))(q.bounds) for q in (A, B) if not q.is_empty)
                    if best is None or k < best[0]:
                        best = (k, A, B)
            if best and best[0] < W * D * 0.88:
                for q in best[1:]:
                    for g in getattr(q, 'geoms', [q]):
                        if g.geom_type == 'Polygon' and g.area > 9:
                            cut(g, n + 1)
                return
        k = math.sqrt(min(max(fill, 0.7), 1.0))
        m = p.centroid if fill < 0.93 else Point((x0 + x1) / 2, (y0 + y1) / 2)
        q = affinity.rotate(m, a, origin=o)
        out.append((q.x, q.y, W * k, D * k))

    cut(P, 0)
    return [Box(x, y, w, d, math.radians(a), h) for x, y, w, d in out if min(w, d) > 1.7]


def off_roads(B, roads, gap=0.55):
    """trim or move houses that stand on a road (the maps do not fit each other to the metre)"""
    G = [LineString(r['p']) for r in roads]
    C = [g.buffer(r['w'] / 2 + gap, cap_style=2) for g, r in zip(G, roads)]
    T = STRtree(C)
    keep, cutn, moved = [], 0, 0
    for b in B:
        ok = True
        for _ in range(4):
            p = b.poly()
            hit = [j for j in T.query(p) if C[j].intersection(p).area > 0.15]
            if not hit:
                break
            j = max(hit, key=lambda j: C[j].intersection(p).area)
            i = C[j].intersection(p)
            f = i.area / p.area
            if f > 0.62:
                ok = False
                break
            # how far does the road reach in from each side?
            q = np.array([v for g in getattr(i, 'geoms', [i]) if g.geom_type == 'Polygon' for v in g.exterior.coords])
            c, k = math.cos(b.r), math.sin(b.r)
            U, V = (q[:, 0] - b.x) * c + (q[:, 1] - b.y) * k, (q[:, 0] - b.x) * k - (q[:, 1] - b.y) * c
            m = G[j].interpolate(G[j].project(Point(b.x, b.y)))
            du, dv = (m.x - b.x) * c + (m.y - b.y) * k, (m.x - b.x) * k - (m.y - b.y) * c
            opts = []
            opts.append((b.w / 2 - U.min(), 0, 1) if du > 0 else (U.max() + b.w / 2, 0, -1))
            opts.append((b.d / 2 - V.min(), 1, 1) if dv > 0 else (V.max() + b.d / 2, 1, -1))
            e, ax, sg = min(opts)
            e += 0.03
            size = b.w if ax == 0 else b.d
            if size - e >= max(2.4, 0.5 * size) or e < 1.2:
                if e >= size - 1.8:
                    ok = False
                    break
                if ax == 0:
                    b.x, b.y = b.local(-sg * e / 2, 0)
                    b.w -= e
                else:
                    b.x, b.y = b.local(0, -sg * e / 2)
                    b.d -= e
                cutn += 1
            else:
                mv = min(e, 4.0)
                b.x, b.y = b.local(-sg * mv, 0) if ax == 0 else b.local(0, -sg * mv)
                moved += 1
        else:
            ok = C[j].intersection(b.poly()).area < 1.0
        if ok:
            keep.append(b)
    print('houses on roads: trimmed', cutn, 'moved', moved, 'left out', len(B) - len(keep))
    return keep


def apart(B):
    """no house may stand inside another one"""
    for turn in range(3):
        P = [b.poly() for b in B]
        T = STRtree(P)
        gone, n = set(), 0
        for i, b in enumerate(B):
            for j in T.query(P[i]):
                if j <= i or i in gone or j in gone:
                    continue
                a = P[i].intersection(P[j]).area
                if a < 0.12:
                    continue
                k, o = (i, j) if P[i].area < P[j].area else (j, i)
                s = B[k]
                if a > 0.55 * P[k].area:
                    gone.add(k)
                    continue
                I = P[i].intersection(P[j])
                q = np.array(I.exterior.coords) if I.geom_type == 'Polygon' else None
                if q is None:
                    continue
                c, z = math.cos(s.r), math.sin(s.r)
                U, V = (q[:, 0] - s.x) * c + (q[:, 1] - s.y) * z, (q[:, 0] - s.x) * z - (q[:, 1] - s.y) * c
                e, ax, sg = min((s.w / 2 - U.min(), 0, 1), (U.max() + s.w / 2, 0, -1), (s.d / 2 - V.min(), 1, 1), (V.max() + s.d / 2, 1, -1))
                e = min(e + 0.04, 4)
                if (s.w if ax == 0 else s.d) - e < 1.9:
                    gone.add(k)
                    continue
                if ax == 0:
                    s.x, s.y = s.local(-sg * e / 2, 0)
                    s.w -= e
                else:
                    s.x, s.y = s.local(0, -sg * e / 2)
                    s.d -= e
                P[k] = s.poly()
                n += 1
        B = [b for i, b in enumerate(B) if i not in gone]
        print('overlaps: trimmed', n, 'left out', len(gone))
        if not n:
            break
    return B


def fronts(B, roads, weight):
    """choose the side that looks at a road or at the most open ground"""
    P = [b.poly() for b in B]
    T = STRtree(P)
    G = [LineString(r['p']) for r in roads]
    RT = STRtree(G)
    for i, b in enumerate(B):
        best = None
        for k in range(1 if 'front' in b.seen else 4):
            q = Box(b.x, b.y, b.w, b.d, b.r, b.h)
            q.turn(k)
            nx, ny = math.sin(q.r), -math.cos(q.r)
            cx, cy = q.local(0, q.d / 2)
            free = 16.0
            for u in (-0.3, 0, 0.3):
                a = q.local(u * q.w, q.d / 2 + 0.05)
                l = LineString([a, (a[0] + nx * 16, a[1] + ny * 16)])
                for j in T.query(l):
                    if j != i and P[j].intersects(l):
                        free = min(free, P[j].distance(Point(a)))
            sc = free * 0.55 + min(q.w, 14) * 0.18
            if free < 1.3:
                sc -= 25
            rd = None
            for j in RT.query(Point(cx, cy).buffer(26)):
                s = G[j].project(Point(cx, cy))
                m = G[j].interpolate(s)
                dx, dy = m.x - cx, m.y - cy
                D = math.hypot(dx, dy) or 0.01
                if D > 26:
                    continue
                al = (dx * nx + dy * ny) / D
                if al > 0.55 and free > D - roads[j]['w'] / 2 - 1.2:
                    e = max(D - roads[j]['w'] / 2, 0)
                    v = (26 - e) * al * 0.55 + weight(roads[j]) * max(0, 1 - e / 18)
                    if rd is None or v > rd[0]:
                        rd = (v, j, e)
            if rd:
                sc += rd[0]
            if best is None or sc > best[0]:
                best = (sc, k, rd)
        b.turn(best[1])
        b.r = math.atan2(math.sin(b.r), math.cos(b.r))
        b.road = (best[2][1], best[2][2]) if best[2] else None


def rows(B, long, unit, test):
    """a long building on a street is really a row of narrower ones"""
    out = []
    for b in B:
        row = b.seen.pop('row', None)
        if row or b.w > long and test(b):
            g = dice(b.x, b.y, 2)
            n = len(row) if row else max(2, int(round(b.w / g.uniform(*unit))))
            c = np.r_[0, np.cumsum([q.pop('w', 1) for q in row] if row else g.uniform(0.75, 1.25, n))]
            c = c / c[-1] * b.w - b.w / 2
            for i, (a, z) in enumerate(zip(c[:-1], c[1:])):
                x, y = b.local((a + z) / 2, 0)
                q = Box(x, y, z - a - 0.03, b.d, b.r, b.h * g.uniform(0.86, 1.1))
                q.zone, q.road, q.seen = b.zone, b.road, {**b.seen, **(row[i] if row else {})}
                out.append(q)
        else:
            out.append(b)
    return out
