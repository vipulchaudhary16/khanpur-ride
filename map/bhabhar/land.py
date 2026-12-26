"""Step 1b. Fields, ponds and trees from the open satellite data -> map/bhabhar/data/.

    python3 map/bhabhar/land.py FOLDER_WITH_THE_DOWNLOADS

Fields: Sentinel-2 pictures of 19 January and 15 December 2026, cut where the colour changes.
Ponds: where either picture shows water. Trees: Meta/WRI map of tree heights, one point per crown.
Also saves the December picture in soft, small form to give the ground its real colours.
"""

import gzip, json, os, sys
import numpy as np, cv2, rasterio
from rasterio import features
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
from pyproj import Transformer
from scipy import ndimage as ndi
from shapely.geometry import Polygon, shape
from skimage.segmentation import felzenszwalb

SRC = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'data')
LON, LAT, KX, KY = 71.59761, 24.07015, 101640, 110780
EXT = (-8000, -1940, 2240, 1580)
R = 5
W, H = (EXT[2] - EXT[0]) // R, (EXT[3] - EXT[1]) // R


def save(n, o):
    with gzip.GzipFile(os.path.join(OUT, n), 'wb', 9, mtime=0) as f:
        f.write(json.dumps(o, separators=(',', ':')).encode())
    print(n, len(o), os.path.getsize(os.path.join(OUT, n)) // 1024, 'KB')


# both pictures on one 5 m grid
T = Transformer.from_crs(4326, 32642, always_xy=True)
X, Y = np.meshgrid(EXT[0] + (np.arange(W) + 0.5) * R, EXT[3] - (np.arange(H) + 0.5) * R)
U, V = T.transform(X / KX + LON, Y / KY + LAT)
im = []
for f in ('s2__2026121.tif', 's2__2026011.tif'):
    with rasterio.open(os.path.join(SRC, 'geo', 'ras', f)) as d:
        a, tr = d.read().astype('float32'), d.transform
    c, r = ((U - tr.c) / tr.a - 0.5).astype('float32'), ((V - tr.f) / tr.e - 0.5).astype('float32')
    im.append(np.stack([cv2.remap(b, c, r, cv2.INTER_CUBIC) for b in a], -1))
D, J = im  # red, green, blue, infrared
ndvi = lambda q: (q[..., 3] - q[..., 0]) / (q[..., 3] + q[..., 0])
ndwi = lambda q: (q[..., 1] - q[..., 3]) / (q[..., 1] + q[..., 3])
tr = from_origin(EXT[0], EXT[3], R, R)

# ponds
wet = np.maximum(ndwi(D), ndwi(J))
wm = cv2.morphologyEx((cv2.GaussianBlur(wet, (0, 0), 0.8) > -0.06).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
P = []
for g, v in features.shapes(wm, wm > 0, transform=tr):
    g = shape(g)
    g = Polygon(g.exterior).buffer(6).buffer(-4).simplify(2.5)
    if g.geom_type == 'Polygon' and g.area > 1400:
        c = g.centroid
        i, j = int((EXT[3] - c.y) / R), int((c.x - EXT[0]) / R)
        P.append(dict(x=round(c.x), y=round(c.y), dec=round(float(ndwi(D)[i, j]), 2), p=[[round(a, 1), round(b, 1)] for a, b in g.exterior.coords[:-1]]))
        print('pond', P[-1]['x'], P[-1]['y'], round(g.area), 'm2, wet in December' if P[-1]['dec'] > -0.1 else 'm2')
save('ponds.json.gz', P)

# fields
S = np.array([2500, 1900, 1300, 5200])
f = np.dstack([D / S, J / S, ndvi(D) * 1.2, ndvi(J) * 1.2]).astype('float32')
lab = felzenszwalb(f, scale=28, sigma=0.6, min_size=60, channel_axis=-1).astype(np.int32)
n = lab.max() + 1
idx = np.arange(n)
mean = lambda a: ndi.mean(a, lab, idx)
nd, nj = mean(ndvi(D)), mean(ndvi(J))
yel = mean((D[..., 1] - D[..., 2]) / (D[..., 1] + D[..., 2]))  # mustard flowers make a field yellow
bri = mean(D[..., :3].sum(-1))
F = []
for g, v in features.shapes(lab, transform=tr):
    g = shape(g)
    if g.area < 900:
        continue
    v = int(v)
    p = g.simplify(5.5).buffer(-1.7, join_style=2)
    for q in getattr(p, 'geoms', [p]):
        if q.geom_type == 'Polygon' and q.area > 600:
            q = Polygon(q.exterior).simplify(1.5)
            F.append([[[round(a, 1), round(b, 1)] for a, b in q.exterior.coords[:-1]], *(round(float(z[v]), 3) for z in (nd, nj, yel)), int(bri[v])])
save('fields.json.gz', F)
q = np.array([[a[1], a[2], a[3], a[4]] for a in F])
print(
    'field ndvi dec',
    np.percentile(q[:, 0], [5, 25, 50, 75, 95]).round(2),
    'jan',
    np.percentile(q[:, 1], [5, 50, 95]).round(2),
    'yellow',
    np.percentile(q[:, 2], [5, 25, 50, 75, 95]).round(3),
)

# trees: the highest point of every crown
w = Transformer.from_crs(4326, 3857, always_xy=True)
with rasterio.open(os.path.join(SRC, 'geo', 'ras', 'trees.tif')) as d:
    x0, y0 = w.transform(EXT[0] / KX + LON, EXT[1] / KY + LAT)
    x1, y1 = w.transform(EXT[2] / KX + LON, EXT[3] / KY + LAT)
    a = d.read(1, window=from_bounds(x0, y0, x1, y1, d.transform))
g = cv2.resize(a, (EXT[2] - EXT[0], EXT[3] - EXT[1]), interpolation=cv2.INTER_LINEAR).astype('float32')
s = cv2.GaussianBlur(g, (0, 0), 1.2)
i, j = np.nonzero((ndi.maximum_filter(s, size=7) == s) & (s > 2.3))
cov = cv2.boxFilter((g > 2).astype('float32'), -1, (11, 11))[i, j]  # how much of the ground around is under leaves
A = np.stack([EXT[0] + j + 0.5, EXT[3] - i - 0.5, g[i, j], cov * 20], 1)
np.savez_compressed(os.path.join(OUT, 'trees.npz'), t=(A * [4, 4, 5, 1]).round().astype(np.int16))
print('trees', len(A), os.path.getsize(os.path.join(OUT, 'trees.npz')) // 1024, 'KB')
low = ((g >= 1) & (g < 2.5)).astype('float32')
cv2.imwrite(os.path.join(OUT, 'low.png'), (cv2.resize(low, (W, H), interpolation=cv2.INTER_AREA) * 255).astype(np.uint8))

# the ground's real colours, softened
c = np.stack([D[..., 2] / 1450, D[..., 1] / 1850, D[..., 0] / 2450], -1)
c = np.clip(c, 0, 1) ** 0.75
cv2.imwrite(os.path.join(OUT, 'colour.jpg'), (c * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 86])
print('colour', os.path.getsize(os.path.join(OUT, 'colour.jpg')) // 1024, 'KB, low', os.path.getsize(os.path.join(OUT, 'low.png')) // 1024, 'KB')
