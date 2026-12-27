"""Step 2a. Real roads and the lanes between the houses -> a clean net that can be ridden.

Real: every road in data/roads.json.gz (OpenStreetMap, TomTom through Overture, PMGSY).
Worked out: the inner lanes of Sanva, Vaghpura, Abala and the old town, which no open map has. They
follow the middle of the real gaps between the real houses.
"""

import gzip, json, os
from collections import defaultdict
import numpy as np, cv2
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union, linemerge
from shapely.strtree import STRtree
from skimage.morphology import skeletonize

HERE = os.path.dirname(os.path.abspath(__file__))
EXT = (-8000, -1940, 2240, 1580)
BX = box(*EXT)
load = lambda n: json.load(gzip.open(os.path.join(HERE, 'data', n), 'rt', encoding='utf-8'))
RANK = dict(trunk=0, primary=1, secondary=2, tertiary=3, unclassified=4, pmgsy=4, residential=5, service=6, unknown=7, track=8, gap=9)


def smooth(p, step=5.0, it=2):
    q = np.array(p, float)
    if len(q) > 2:
        for _ in range(it):
            a, b = q[:-1] * 0.75 + q[1:] * 0.25, q[:-1] * 0.25 + q[1:] * 0.75
            m = np.empty((2 * len(a), 2))
            m[0::2], m[1::2] = a, b
            q = np.vstack([q[:1], m, q[-1:]])
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    n = max(int(round(s[-1] / step)), 1)
    t = np.linspace(0, s[-1], n + 1)
    return np.stack([np.interp(t, s, q[:, i]) for i in (0, 1)], 1)


def ends_snap(L, d=4.0):
    """pull road ends that nearly touch onto one point or onto the road they run into"""
    P = [[list(map(float, q)) for q in l['p']] for l in L]
    keys = [(i, e) for i in range(len(P)) for e in (0, -1)]
    pts = np.array([P[i][e] for i, e in keys])
    done = {}
    for k, (i, e) in enumerate(keys):
        if k in done:
            continue
        near = np.where(np.hypot(*(pts - pts[k]).T) < d)[0]
        c = pts[near].mean(0)
        for j in near:
            if j not in done:
                done[j] = 1
                P[keys[j][0]][keys[j][1]] = [float(c[0]), float(c[1])]
    G = [LineString(p) for p in P]
    T = STRtree(G)
    for i, e in keys:
        p = Point(P[i][e])
        best = None
        for j in T.query(p.buffer(d)):
            if j != i and G[j].distance(p) < d and min(p.distance(Point(P[j][0])), p.distance(Point(P[j][-1]))) > 0.01:
                q = G[j].interpolate(G[j].project(p))
                if best is None or p.distance(q) < best[0]:
                    best = (p.distance(q), q)
        if best:
            P[i][e] = [best[1].x, best[1].y]
    return [dict(l, p=p) for l, p in zip(L, P)]


def net(L):
    """cut everything where it meets, then join the pieces that run straight on"""
    G = [LineString(l['p']) for l in L]
    T = STRtree(G)
    U = unary_union([g.buffer(0) if g.is_empty else g for g in G])
    E = []
    for g in U.geoms if U.geom_type == 'MultiLineString' else [U]:
        if g.length < 0.3:
            continue
        m = g.interpolate(0.5, normalized=True)
        c = [j for j in T.query(m.buffer(1.0)) if G[j].distance(m) < 0.6]
        j = min(c, key=lambda j: RANK[L[j]['c']])
        E.append(dict(L[j], p=list(g.coords)))
    node = defaultdict(list)
    key = lambda p: (round(p[0], 1), round(p[1], 1))
    for i, e in enumerate(E):
        node[key(e['p'][0])].append((i, 0))
        node[key(e['p'][-1])].append((i, 1))
    link = {}

    def out(i, e):  # direction in which piece i leaves its end e
        p = E[i]['p'] if e == 0 else E[i]['p'][::-1]
        q = LineString(p).interpolate(min(18, LineString(p).length))
        a = np.array([q.x - p[0][0], q.y - p[0][1]])
        return a / (np.hypot(*a) or 1)

    for k, v in node.items():
        pair = []
        for a in range(len(v)):
            for b in range(a + 1, len(v)):
                if v[a][0] == v[b][0]:
                    continue
                ra, rb = RANK[E[v[a][0]]['c']], RANK[E[v[b][0]]['c']]
                bend = float(out(*v[a]) @ out(*v[b]))  # -1 = straight on
                if len(v) == 2 and ra == rb or ra == rb and bend < -0.72:
                    pair.append((min(ra, rb), bend, v[a], v[b]))
        used = set()
        for _, _, a, b in sorted(pair, key=lambda q: q[:2]):
            if a not in used and b not in used:
                used |= {a, b}
                link[a], link[b] = b, a
    seen, R = set(), []
    for i in range(len(E)):
        if i in seen:
            continue
        a = (i, 0)  # walk back to the start of the chain
        st = i
        while a in link and link[a][0] not in (st,):
            j, e = link[a]
            a = (j, 1 - e)
        chain, cur = [], a
        while True:
            j, e = cur
            if j in seen:
                break
            seen.add(j)
            p = E[j]['p'] if e == 0 else E[j]['p'][::-1]
            chain += p if not chain else p[1:]
            nx = link.get((j, 1 - e))
            if not nx:
                break
            cur = nx
        R.append(dict(E[i], p=chain))
    return R


def gaps(houses, roads, zone, lo=2.6, res=0.5):
    """lanes along the middle of the open ground between houses, inside zone"""
    x0, y0, x1, y1 = zone.bounds
    W, H = int((x1 - x0) / res), int((y1 - y0) / res)
    px = lambda c: np.round((np.asarray(c, float) - [x0, y0]) / res * 16).astype(np.int32)
    block = np.zeros((H, W), np.uint8)
    for h in houses:
        if h.intersects(zone):
            cv2.fillPoly(block, [px(h.exterior.coords)], 1, 8, 4)
    zm = np.zeros((H, W), np.uint8)
    cv2.fillPoly(zm, [px(zone.exterior.coords)], 1, 8, 4)
    dist = cv2.distanceTransform(1 - block, cv2.DIST_L2, 5) * res
    free = ((dist > lo / 2) & (zm > 0)).astype(np.uint8)
    sk = skeletonize(free > 0)
    # pixels -> graph; junction pixels that touch count as one meeting point
    ys, xs = np.nonzero(sk)
    S = set(zip(xs.tolist(), ys.tolist()))
    nb = lambda p: [(p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and (p[0] + a, p[1] + b) in S]
    N = {p: nb(p) for p in S}
    J = {p for p in S if len(N[p]) != 2}
    home, mid = {}, []
    for p in J:
        if p in home:
            continue
        grp, todo = [], [p]
        home[p] = len(mid)
        while todo:
            q = todo.pop()
            grp.append(q)
            for t in N[q]:
                if t in J and t not in home:
                    home[t] = len(mid)
                    todo.append(t)
        mid.append(tuple(np.mean(grp, 0)))
    seen, L = set(), []
    at = lambda q: (x0 + (q[0] + 0.5) * res, y0 + (q[1] + 0.5) * res)
    for p in J:
        for q in N[p]:
            if (p, q) in seen or q in J:
                continue
            path, a, b = [q], p, q
            seen.add((p, q))
            while b not in J:
                n = [t for t in N[b] if t != a and not (len(path) == 1 and t in J and home[t] == home[p])] or [t for t in N[b] if t != a]
                if not n:
                    break
                a, b = b, n[0]
                path.append(b)
            if b not in J:
                continue
            seen.add((b, a))
            L.append([at(mid[home[p]]), *[at(v) for v in path[1:-1]], at(mid[home[b]])])
    wide = lambda p: float(dist[min(max(int((p[1] - y0) / res), 0), H - 1), min(max(int((p[0] - x0) / res), 0), W - 1)]) * 2
    return L, wide


def prune(L, fixed, short):
    """take off dead ends shorter than `short`, again and again"""
    while True:
        deg = defaultdict(int)
        k = lambda p: (round(p[0]), round(p[1]))
        for l in L:
            deg[k(l[0])] += 1
            deg[k(l[-1])] += 1
        keep = []
        for l in L:
            free = [e for e in (0, -1) if deg[k(l[e])] == 1 and fixed.distance(Point(l[e])) > 7]
            if free and LineString(l).length < short:
                continue
            keep.append(l)
        if len(keep) == len(L):
            return L
        M = linemerge([LineString(l) for l in keep])
        L = [list(g.coords) for g in (M.geoms if M.geom_type == 'MultiLineString' else [M])]


def clear(p, half, reach, tree, G, step=0.5):
    """slide a road sideways, as little as possible, until it runs between the houses and not through them"""
    p = np.asarray(p, float)
    if len(p) < 3:
        return p
    d = np.gradient(p, axis=0)
    d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    nrm = np.c_[d[:, 1], -d[:, 0]]
    off = np.arange(-reach, reach + step / 2, step)
    import shapely

    Q = p[:, None, :] + nrm[:, None, :] * off[None, :, None]
    pts = shapely.points(Q.reshape(-1, 2))
    (ia, _), ds = tree.query_nearest(pts, max_distance=half + 3, return_distance=True, all_matches=False)
    dist = np.full(len(pts), half + 3.0)
    dist[ia] = ds
    dist = dist.reshape(len(p), len(off))
    cost = 1.6 * np.maximum(0, half + 0.6 - dist) ** 2 + 0.012 * off[None] ** 2
    K = 3  # at most three steps sideways from one point to the next
    A = cost[0].copy()
    back = np.zeros((len(p), len(off)), int)
    for i in range(1, len(p)):
        best = np.full(len(off), 1e18)
        for k in range(-K, K + 1):
            s = np.full(len(off), 1e18)
            if k < 0:
                s[:k] = A[-k:]
            elif k > 0:
                s[k:] = A[:-k]
            else:
                s = A.copy()
            s = s + 0.22 * k * k
            m = s < best
            best[m] = s[m]
            back[i][m] = -k
        A = best + cost[i]
    j = int(np.argmin(A))
    o = np.zeros(len(p))
    for i in range(len(p) - 1, -1, -1):
        o[i] = off[j]
        j = min(max(j + back[i][j], 0), len(off) - 1)
    k = np.array([1, 3, 4, 3, 1.0])
    o = np.convolve(np.pad(o, 2, mode='edge'), k / k.sum(), 'valid')
    return p + nrm * o[:, None]


def flows(L, wide, homes, fixed, rng, pairs=2500):
    """how many people would use each gap to get to a road or to each other's houses"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra

    k = lambda p: (round(p[0], 1), round(p[1], 1))
    id, E = {}, []
    for i, l in enumerate(L):
        a, b = (id.setdefault(k(l[e]), len(id)) for e in (0, -1))
        g = LineString(l)
        w = np.median([wide(q) for q in l[:: max(1, len(l) // 12)]])
        on = np.mean([fixed.distance(Point(q)) for q in l[:: max(1, len(l) // 6)]]) < 3.2
        E.append((a, b, g.length * (0.35 if on else 1 + 2.2 * max(0, 4.2 - w) / 2), on, w))
    P = np.array(list(id))
    n = len(P)
    best = {}
    for i, (a, b, c, *_) in enumerate(E):
        for q in ((a, b), (b, a)):
            if a != b and (q not in best or E[best[q]][2] > c):
                best[q] = i
    I, J_, C = zip(*[(a, b, E[i][2]) for (a, b), i in best.items()])
    M = coo_matrix((C, (I, J_)), shape=(n, n)).tocsr()
    H = np.array([int(np.argmin(np.hypot(*(P - [h.x, h.y]).T))) for h in homes])
    F = np.zeros(len(E))
    tgt = [i for i in range(n) if fixed.distance(Point(P[i])) < 4]

    def walk(pred, s, t):
        while t != s and pred[t] >= 0:
            F[best[(pred[t], t)]] += 1
            t = pred[t]

    if tgt:
        D, pred, src = dijkstra(M, indices=tgt, return_predecessors=True, min_only=True)
        for h in H:
            t = h
            while pred[t] >= 0:
                F[best[(pred[t], t)]] += 1
                t = pred[t]
    src = rng.choice(H, 60)
    D, pred = dijkstra(M, indices=src, return_predecessors=True)
    for i, s in enumerate(src):
        for t in rng.choice(H, pairs // 60):
            if D[i][t] < 420:
                walk(pred[i], s, t)
    return F, [e[3] for e in E], [e[4] for e in E]
