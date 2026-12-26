"""Step 1. Cuts the open map data down to the ride's own rectangle and saves it in map/bhabhar/data/.

You need this only to refresh the data. It reads files that are too big for the project; the
README next to this script says where each one comes from. Everything is saved in metres from the
Bhabhar map point: x = east, y = north.

    python3 map/bhabhar/cut.py FOLDER_WITH_THE_DOWNLOADS
"""

import gzip, json, os, sys
import numpy as np, pyarrow.parquet as pq, shapely
from pyproj import Transformer
from shapely.geometry import LineString, box
from shapely.ops import unary_union
from shapely.affinity import affine_transform

SRC = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'data')
os.makedirs(OUT, exist_ok=True)
LON, LAT, KX, KY = 71.59761, 24.07015, 101640, 110780
EXT = (-8000, -1940, 2240, 1580)
AFF = [KX, 0, 0, KY, -LON * KX, -LAT * KY]
BOX = box(*EXT)
near = BOX.buffer(60)
src = lambda *p: os.path.join(SRC, *p)
rows = lambda n: pq.read_table(src('geo', n + '.parquet')).to_pylist()
geom = lambda r: affine_transform(shapely.from_wkb(r['geometry']), AFF)
rnd = lambda c: [[round(x, 1), round(y, 1)] for x, y in c]
name = lambda r: (r.get('names') or {}).get('primary') if r.get('names') else None


def save(n, o):
    s = json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    with gzip.GzipFile(os.path.join(OUT, n), 'wb', 9, mtime=0) as f:
        f.write(s.encode())
    print(n, len(o), os.path.getsize(os.path.join(OUT, n)) // 1024, 'KB')


# roads and railway
seg, known = [], []
for r in rows('seg'):
    g = geom(r)
    if not g.intersects(near):
        continue
    known.append(g)
    for q in getattr(g.intersection(near), 'geoms', [g.intersection(near)]):
        if q.geom_type == 'LineString' and q.length > 1:
            seg.append(dict(c=r['class'], n=name(r), s=r['sources'][0]['dataset'], p=rnd(q.coords)))
have = unary_union(known).buffer(22)
for r in json.load(open(src('geo', 'pmroads.json'))):  # government roads that nobody else has
    for L in r['L']:
        g = affine_transform(LineString(L), AFF)
        if g.intersects(near):
            new = g.intersection(near).difference(have)
            for q in getattr(new, 'geoms', [new]):
                if q.geom_type == 'LineString' and q.length > 120:
                    seg.append(dict(c='pmgsy', n=r['d']['RoadName'], s='PMGSY', p=rnd(q.coords)))
save('roads.json.gz', seg)

# houses: outline from the map data, height from Google's open 2.5D buildings (2023)
meta = json.load(open(src('geo', 'ras', 'obt.json')))
bx = meta['bounds'] if isinstance(meta, dict) else meta
HT = np.load(src('geo', 'ras', 'obt2.npy'), mmap_mode='r')
utm = Transformer.from_crs(4326, 32642, always_xy=True)
B = []
for r in rows('bld'):
    g = geom(r)
    if g.is_empty or not BOX.contains(g.centroid):
        continue
    for q in getattr(g, 'geoms', [g]):
        q = q.simplify(0.35)
        if q.area < 5 or q.geom_type != 'Polygon':
            continue
        c = np.array(q.exterior.coords)
        X, Y = utm.transform(c[:, 0] / KX + LON, c[:, 1] / KY + LAT)
        i0, i1 = int(X.min() - bx[0]), int(X.max() - bx[0]) + 1
        j0, j1 = int(bx[3] - Y.max()), int(bx[3] - Y.min()) + 1
        h = 0.0
        if 0 <= i0 and i1 < HT.shape[1] and 0 <= j0 and j1 < HT.shape[0]:
            a = np.asarray(HT[j0 : j1 + 1, i0 : i1 + 1], np.float32)
            a = a[a > 0.8]
            h = float(np.percentile(a, 72)) if a.size else 0.0
        B.append([rnd(c[:-1]), round(h, 1)])
save('houses.json.gz', B)

# towers, canal, ponds on the map, named places, public buildings
P = []
for r in rows('infra'):
    g = geom(r)
    if g.intersects(near) and r['subtype'] in ('power', 'transit'):
        c = g.coords if g.geom_type in ('Point', 'LineString') else g.exterior.coords if g.geom_type == 'Polygon' else []
        P.append(dict(c=r['class'], n=name(r), p=rnd(c)))
save('power.json.gz', P)
F = []
for a, b, d in json.load(open(src('geo', 'fac.json'))):
    x, y = (a - LON) * KX, (b - LAT) * KY
    if near.contains(shapely.Point(x, y)):
        F.append(dict(x=round(x, 1), y=round(y, 1), n=d.get('FAC_DESC'), k=d.get('FAC_CATEGO')))
save('public.json.gz', F)
