// Landmarks that only Bhabhar and Sanva have, and what stands beside their roads.
// Where they stand is real for most of them (map/bhabhar/README.md says which); how they look is a guess until photos arrive.
// One builder per type, called as T.type(mesher, building, random, sign, flag, cattle); axes as in mesher.js.
import { L, WHITE, pick, dim } from '../js/mesher.js';
import {
  IRON,
  shutter,
  CEM,
  windowAt,
  doorAt,
  hole,
  pillar,
  wallRun,
  parapet,
  tankOn,
  kalash,
  dome,
  tower,
  metalGate,
  shrineRoom,
  overhead,
  mala,
  diya,
  floor,
  stop,
  bell,
  leaves,
} from '../js/parts.js';
import { T, SOLID } from '../js/buildings.js';
import { beside, milestone } from '../js/roadside.js';

const MARBLE = [252, 248, 240],
  GREY = [196, 200, 206];
const letters = { ao0: 0.8, skip: 'b' };
const STEEL = [196, 202, 208],
  dung = (m, x, z, R, t) =>
    m.lathe(
      [
        [R, 0.012],
        [R * 0.96, 0.032],
        [0, 0.038],
      ],
      x,
      z,
      7,
      L.flat,
      t,
    );

/* ---------- offices, hospitals, library, post office ---------- */
const HOUSE = {
  nagar: { wall: [250, 232, 200], band: [150, 66, 50], trim: [252, 246, 232] },
  chc: { wall: [244, 246, 244], band: [70, 120, 160], trim: [226, 236, 242] },
  eye: { wall: [222, 238, 226], band: [60, 130, 104], trim: [250, 250, 244] },
  library: { wall: [252, 230, 176], band: [120, 74, 52], trim: [250, 244, 230] },
  post: { wall: [250, 238, 220], band: [190, 40, 36], trim: [250, 210, 70] },
};
T.govt = (m, b, r, S) => {
  const c = { ...(HOUSE[b.sg] || HOUSE.nagar), col: [70, 90, 110] },
    w = b.w / 2,
    d = b.d / 2,
    p = 0.55,
    fh = 3.3,
    H_ = p + b.f * fh,
    face = (len, z, f) => {
      // one wall: windows on every floor under long shade slabs, painted posts between them
      const n = Math.max(1, Math.round((2 * len) / 3.1)),
        xs = Array.from({ length: n }, (_, i) => -len + ((i + 0.5) * 2 * len) / n);
      for (let k = 0; k < b.f; k++) {
        const y = p + k * fh,
          door = f && k === 0,
          hs = xs.filter(x => !door || Math.abs(x) > 1.7).map(x => hole(x, y + 0.95, 1.35, 1.3));
        if (door) hs.push(hole(0, y, 1.7, 2.3));
        m.wall(-len, len, k ? y : 0, y + fh, z, L.plaster, c.wall, hs, { u: r(), band: k ? 0 : p + 0.75, bt: c.band });
        for (const h of hs) {
          const x = (h.x0 + h.x1) / 2;
          if (door && Math.abs(x) < 0.1) doorAt(m, 0, y, 1.7, 2.3, z, r, { ...c, open: true });
          else windowAt(m, x, h.y0, 1.35, 1.3, z, r, { ...c, shade: false });
        }
        m.box(-len, len, y + 2.4, y + 2.5, z, z + 0.55, L.concrete, c.trim, { skip: 'b', ao0: 0.7 });
      }
      for (let i = 0; i <= n; i++) {
        const x = -len + (i * 2 * len) / n;
        m.box(Math.max(-len, x - 0.14), Math.min(len, x + 0.14), p, H_, z, z + 0.12, L.plaster, c.trim, letters);
      }
    };
  face(w, d, 1);
  m.sub(w, 0, 0, Math.PI / 2, () => face(d, 0));
  m.sub(-w, 0, 0, -Math.PI / 2, () => face(d, 0));
  m.sub(0, 0, -d, Math.PI, () => face(w, 0));
  m.box(-w - 0.35, w + 0.35, H_, H_ + 0.18, -d - 0.35, d + 0.6, L.concrete, c.trim, { ao0: 0.8 });
  parapet(m, -w - 0.1, w + 0.1, -d - 0.1, d + 0.2, H_ + 0.18, 0.7, c.wall, c.band, r);
  // porch
  const q = Math.min(3.2, w - 0.3),
    o = 2.6;
  m.box(-q, q, 0, p, d, d + o, L.floor, [226, 220, 212], { ao0: 0.6 });
  for (let i = 0; i < 3; i++) m.box(-1.5, 1.5, 0, p * (0.75 - i * 0.25), d + o + i * 0.32, d + o + (i + 1) * 0.32, L.floor, [220, 214, 206], { ao0: 0.6 });
  for (const s of [-1, 1]) pillar(m, s * (q - 0.25), d + o - 0.3, p, p + 3.0, c.trim, c.band, true);
  m.box(-q - 0.25, q + 0.25, p + 3.0, p + 3.75, d - 0.05, d + o + 0.15, L.plaster, c.wall, { ao0: 0.75 });
  m.box(-q - 0.35, q + 0.35, p + 3.75, p + 3.87, d - 0.05, d + o + 0.25, L.plaster, c.band);
  const W = Math.min(q * 2, 5.4),
    h = W * 0.2;
  m.box(-W / 2 - 0.08, W / 2 + 0.08, p + 3.8, p + 3.95 + h, d + o - 0.02, d + o + 0.1, L.plaster, c.band);
  S(b.sg, 0, p + 3.88 + h / 2, d + o + 0.11, W, h, m);
  tankOn(m, w * 0.5, H_ + 0.18, -d * 0.4, r);
  tankOn(m, w * 0.5 - 1.9, H_ + 0.18, -d * 0.4, r);
  // flag post in the yard
  m.box(w - 1.6, w - 0.8, 0, 0.35, d + 2.4, d + 3.2, L.concrete, WHITE);
  m.pole([w - 1.2, 0.3, d + 2.8], [w - 1.2, 7.5, d + 2.8], 0.035, L.flat, [226, 228, 230], 6);
  floor(m, -q, q, d, d + o, p);
  floor(m, -1.5, 1.5, d + o, d + o + 0.96, p, 0);
};

/* ---------- schools: a passage with pillars along every floor ---------- */
const SCHOOL = {
  adarsh: { wall: [250, 226, 176], band: [146, 62, 48], trim: [250, 246, 236] },
  school1: { wall: [250, 214, 130], band: [60, 110, 150], trim: [250, 250, 244] },
  sarvodayb: { wall: [236, 214, 226], band: [120, 60, 96], trim: [252, 248, 244] },
  model: { wall: [246, 236, 220], band: [196, 92, 48], trim: [250, 250, 246] },
  vidya: { wall: [214, 232, 236], band: [50, 104, 140], trim: [250, 248, 240] },
};
T.sch = (m, b, r, S) => {
  const c = { ...(SCHOOL[b.sg] || pick(r, Object.values(SCHOOL))), col: [70, 96, 120] },
    long = b.w >= b.d,
    w = (long ? b.w : b.d) / 2,
    d = (long ? b.d : b.w) / 2,
    p = 0.5,
    fh = 3.35,
    o = Math.min(2.2, d * 0.5),
    oz = d - o,
    H_ = p + b.f * fh,
    n = Math.max(2, Math.round((2 * w) / 6.4)),
    q = (2 * w) / n;
  m.sub(0, 0, 0, long ? 0 : Math.PI / 2, () => {
    m.box(-w, w, 0, p, oz, d, L.floor, [226, 220, 210], { ao0: 0.6 });
    for (let k = 0; k < b.f; k++) {
      const y = p + k * fh,
        hs = [];
      for (let i = 0; i < n; i++) {
        const x = -w + i * q;
        hs.push(hole(x + 1.1, y, 1.05, 2.1), hole(x + q * 0.5 + 0.5, y + 1, 1.3, 1.2));
      }
      m.wall(-w, w, k ? y : p, y + fh, oz, L.plaster, c.wall, hs, { u: r(), shade: 0.84, eave: 0.4, band: k ? 0 : p + 0.8, bt: c.band });
      hs.forEach((h, i) =>
        i % 2 ? windowAt(m, (h.x0 + h.x1) / 2, h.y0, 1.3, 1.2, oz, r, { ...c, shade: false }) : doorAt(m, (h.x0 + h.x1) / 2, h.y0, 1.05, 2.1, oz, r, c),
      );
      // slab of the passage above, a painted beam and a low wall
      m.box(-w, w, y + fh - 0.14, y + fh, oz, d + 0.12, L.concrete, c.trim, { skip: 'b', ao0: 0.75, lt: L.floor });
      m.box(-w, w, y + fh - 0.5, y + fh - 0.14, d - 0.2, d + 0.02, L.plaster, c.wall, { skip: 'u' });
      m.box(-w, w, y + fh - 0.16, y + fh + 0.02, d + 0.12, d + 0.16, L.plaster, c.band, { skip: 'b' });
      if (k) {
        m.box(-w, w, y, y + 0.9, d - 0.12, d, L.plaster, c.wall, { ao0: 0.8 });
        m.box(-w, w, y + 0.9, y + 0.97, d - 0.16, d + 0.04, L.plaster, c.band);
      }
      const N = n * 2;
      for (let i = 0; i <= N; i++) {
        const x = Math.min(Math.max(-w + (i * 2 * w) / N, -w + 0.15), w - 0.15);
        m.box(x - 0.15, x + 0.15, y, y + fh - 0.14, d - 0.3, d, L.plaster, c.trim, { skip: 'u', ao0: 0.75 });
        m.box(x - 0.18, x + 0.18, y, y + 0.9, d - 0.33, d + 0.03, L.plaster, c.band, { skip: 'u' });
      }
    }
    for (const [x, f] of [
      [w, Math.PI / 2],
      [-w, -Math.PI / 2],
    ])
      m.sub(x, 0, (oz - d) / 2, f, () => {
        const h = (oz + d) / 2;
        for (let k = 0; k < b.f; k++) {
          const hs = h > 1.6 ? [hole(0, p + k * fh + 1, 1.2, 1.2)] : [];
          m.wall(-h, h, k ? p + k * fh : 0, p + (k + 1) * fh, 0, L.plaster, c.wall, hs, { u: r(), band: k ? 0 : p + 0.8, bt: c.band });
          hs.forEach(g => windowAt(m, 0, g.y0, 1.2, 1.2, 0, r, c));
        }
      });
    m.sub(0, 0, -d, Math.PI, () => {
      for (let k = 0; k < b.f; k++) {
        const y = p + k * fh,
          hs = Array.from({ length: n * 2 }, (_, i) => hole(-w + ((i + 0.5) * w) / n, y + 1, 1.25, 1.2));
        m.wall(-w, w, k ? y : 0, y + fh, 0, L.plaster, c.wall, hs, { u: r(), band: k ? 0 : p + 0.8, bt: c.band });
        hs.forEach(g => windowAt(m, (g.x0 + g.x1) / 2, g.y0, 1.25, 1.2, 0, r, c));
      }
    });
    m.box(-w - 0.25, w + 0.25, H_, H_ + 0.16, -d - 0.25, d + 0.3, L.concrete, c.trim, { ao0: 0.8 });
    parapet(m, -w - 0.1, w + 0.1, -d - 0.1, d + 0.15, H_ + 0.16, 0.65, c.wall, c.band, r);
    // stair tower at one end
    const x = -w + 1.7;
    m.box(x - 1.6, x + 1.6, H_ + 0.16, H_ + 2.7, -d + 0.2, -d + 3.2, L.plaster, c.wall);
    m.box(x - 1.8, x + 1.8, H_ + 2.7, H_ + 2.84, -d, -d + 3.4, L.concrete, c.trim);
    tankOn(m, w * 0.6, H_ + 0.16, -d * 0.4, r);
    if (long && b.sg) name(0, d);
    floor(m, -w, w, oz, d, p);
  });
  function name(x, z) {
    const W = Math.min(long ? b.w * 0.5 : b.w - 0.6, 7),
      h = W * 0.2;
    m.box(x - W / 2 - 0.14, x + W / 2 + 0.14, H_ + 0.2, H_ + 0.46 + h, z + 0.12, z + 0.26, L.plaster, c.band);
    S(b.sg, x, H_ + 0.33 + h / 2, z + 0.27, W, h, m);
  }
  if (!long && b.sg) name(0, b.d / 2);
};

/* ---------- Jain derasar: white marble on a high plinth ---------- */
T.derasar = (m, b, r, S) => {
  const w = b.w / 2,
    d = b.d / 2,
    k = Math.min(b.w / 15, b.d / 15, 1.3),
    P = 1.7,
    A = MARBLE,
    B = [240, 230, 214],
    C = [250, 240, 222],
    X = Math.min(w - 1.2, 5.6 * k),
    zf = d - 1.4,
    st = 1.7;
  // railed plinth with a flight of steps
  m.box(-w, w, 0, P, -d, d, L.sandstone, [250, 244, 236], { ao0: 0.65, lt: L.floor, tt: [246, 244, 238] });
  for (const [y, e] of [
    [0.25, 0.14],
    [P - 0.28, 0.1],
  ])
    m.box(-w - e, w + e, y, y + 0.2, -d - e, d + e, L.plaster, B);
  const n = 8;
  for (let i = 0; i < n; i++) m.box(-st, st, 0, P - (i * P) / n, d + i * 0.3, d + (i + 1) * 0.3, L.floor, [246, 242, 236], { skip: 'bu' });
  for (const s of [-1, 1]) {
    m.box(s > 0 ? st : -st - 0.45, s > 0 ? st + 0.45 : -st, 0, P + 0.15, d, d + 0.9, L.plaster, A);
    m.box(s > 0 ? st : -st - 0.45, s > 0 ? st + 0.45 : -st, 0, P * 0.6, d + 0.9, d + 1.9, L.plaster, A);
    // a pair of stone elephants beside the steps
    m.sub(s * (st + 0.23), P * 0.6, d + 1.4, 0, () => {
      m.lathe(
        [
          [0.05, 0.28],
          [0.26, 0.34],
          [0.32, 0.56],
          [0.24, 0.78],
          [0, 0.84],
        ],
        0,
        -0.1,
        10,
        L.plaster,
        A,
      );
      m.box(-0.15, 0.15, 0.5, 0.86, 0.12, 0.42, L.plaster, A);
      m.pole([0, 0.62, 0.42], [0, 0.08, 0.5], 0.06, L.plaster, A, 6);
      for (const q of [-1, 1]) for (const z of [-0.28, 0.12]) m.box(q * 0.16 - 0.07, q * 0.16 + 0.07, 0, 0.42, z - 0.08, z + 0.08, L.plaster, A, { skip: 'u' });
    });
  }
  const rail = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0),
      N = Math.max(1, Math.round(len / 1.3));
    m.sub(x0, P, z0, Math.atan2(-(z1 - z0), x1 - x0), () => {
      m.box(0, len, 0.78, 0.9, -0.1, 0.1, L.plaster, A);
      m.box(0, len, 0, 0.12, -0.1, 0.1, L.plaster, A, { skip: 'u' });
      for (let i = 0; i <= N; i++) m.box((i * len) / N - 0.1, (i * len) / N + 0.1, 0, 1.02, -0.1, 0.1, L.plaster, C);
      m.fine(() => {
        for (let x = 0.24; x < len - 0.1; x += 0.24) m.box(x - 0.045, x + 0.045, 0.12, 0.78, -0.045, 0.045, L.plaster, A, { skip: 'tu' });
      });
    });
  };
  rail(-w + 0.12, d - 0.12, -st, d - 0.12);
  rail(st, d - 0.12, w - 0.12, d - 0.12);
  rail(w - 0.12, d - 0.12, w - 0.12, -d + 0.12);
  rail(-w + 0.12, -d + 0.12, -w + 0.12, d - 0.12);
  rail(w - 0.12, -d + 0.12, -w + 0.12, -d + 0.12);
  // carved pillars and beams of the open hall
  const top = P + 3.5,
    zm = zf - 6.2 * k,
    xs = [-X, -X * 0.36, X * 0.36, X],
    zs_ = [zf, (zf + zm) / 2, zm];
  for (const x of xs)
    for (const z of zs_) {
      m.box(x - 0.28, x + 0.28, P, P + 0.4, z - 0.28, z + 0.28, L.plaster, B);
      m.lathe(
        [
          [0.2, P + 0.4],
          [0.24, P + 0.5],
          [0.17, P + 0.62],
          [0.17, P + 1.5],
          [0.23, P + 1.58],
          [0.17, P + 1.68],
          [0.16, top - 0.9],
          [0.24, top - 0.78],
          [0.17, top - 0.68],
          [0.3, top - 0.42],
          [0.34, top - 0.3],
        ],
        x,
        z,
        10,
        L.plaster,
        A,
      );
      m.box(x - 0.42, x + 0.42, top - 0.3, top, z - 0.16, z + 0.16, L.plaster, C);
      m.box(x - 0.16, x + 0.16, top - 0.3, top, z - 0.42, z + 0.42, L.plaster, C);
    }
  // pointed arches between the front pillars
  for (let i = 0; i < 3; i++) {
    const a = xs[i] + 0.2,
      e = xs[i + 1] - 0.2,
      N = 10;
    for (let j = 0; j < N; j++) {
      const u = j / N,
        v = (j + 1) / N,
        y = q => top - 0.35 - 0.75 * Math.pow(Math.abs(q * 2 - 1), 1.6),
        [p0, p1] = [a + (e - a) * u, a + (e - a) * v];
      m.quad([p0, y(u), zf + 0.12], [p1, y(v), zf + 0.12], [p1, top, zf + 0.12], [p0, top, zf + 0.12], L.plaster, C, 0.95);
      m.quad([p1, y(v), zf - 0.02], [p0, y(u), zf - 0.02], [p0, top, zf - 0.02], [p1, top, zf - 0.02], L.plaster, C, 0.8);
      m.quad([p0, y(u), zf - 0.02], [p1, y(v), zf - 0.02], [p1, y(v), zf + 0.12], [p0, y(u), zf + 0.12], L.plaster, C, 0.6);
    }
  }
  m.box(-X - 0.45, X + 0.45, top, top + 0.42, zm - 0.45, zf + 0.45, L.plaster, A, { ao0: 0.75 });
  m.box(-X - 0.95, X + 0.95, top + 0.42, top + 0.56, zm - 0.95, zf + 0.95, L.plaster, B, { ao0: 0.7 });
  m.fine(() => {
    for (let x = -X; x <= X; x += 0.42) m.box(x - 0.12, x + 0.12, top + 0.08, top + 0.34, zf + 0.45, zf + 0.5, L.plaster, C, letters);
  });
  for (let i = 0; i < 11; i++) {
    const x = -X + (i * 2 * X) / 10;
    m.lathe(
      [
        [0.16, top + 0.56],
        [0.2, top + 0.72],
        [0.1, top + 0.9],
        [0.02, top + 1.12],
      ],
      x,
      zf + 0.6,
      6,
      L.plaster,
      A,
    );
  }
  dome(m, 0, (zf + zm) / 2, top + 0.56, 2.5 * k, 1.7 * k, L.plaster, A, { ribs: [24, 0.02] });
  m.lathe(
    [
      [2.75 * k, top + 0.54],
      [2.8 * k, top + 0.74],
      [2.55 * k, top + 0.8],
    ],
    0,
    (zf + zm) / 2,
    24,
    L.plaster,
    B,
  );
  kalash(m, 0, (zf + zm) / 2, top + 0.5 + 1.7 * k, 1.1 * k);
  // name over the entrance
  const W = Math.min(X * 1.5, 5.6);
  m.box(-W / 2 - 0.1, W / 2 + 0.1, top + 0.6, top + 0.8 + W * 0.2, zf + 0.85, zf + 0.98, L.plaster, C);
  S(b.sg, 0, top + 0.7 + W * 0.1, zf + 0.99, W, W * 0.2, m);
  // shrine with three towers
  const s0 = 2.5 * k,
    zs = zm - 0.4 - s0,
    y0 = top + 0.5;
  shrineRoom(m, s0, P, y0, zs, 0.75, P + 2.4, L.plaster, A, [252, 246, 232], { floor: [240, 236, 228] });
  for (const y of [P + 0.5, P + 1.7, y0 - 0.4])
    for (const s of [-1, 1]) m.box(s > 0 ? s0 : -s0 - 0.1, s > 0 ? s0 + 0.1 : -s0, y, y + 0.14, zs - s0, zs + s0, L.plaster, C);
  {
    // seated figure in white marble, hands in the lap, on a stepped seat (a plain guess)
    const z = zs - s0 + 0.95,
      G = [252, 250, 246];
    m.quad(
      [-1.4, P + 0.5, zs - s0 + 0.24],
      [1.4, P + 0.5, zs - s0 + 0.24],
      [1.4, P + 2.9, zs - s0 + 0.24],
      [-1.4, P + 2.9, zs - s0 + 0.24],
      L.lamp,
      [80, 52, 14],
      0.8,
    );
    m.box(-0.95, 0.95, P, P + 0.42, z - 0.5, z + 0.5, L.plaster, G);
    m.box(-0.75, 0.75, P + 0.42, P + 0.72, z - 0.4, z + 0.4, L.plaster, C);
    const y = P + 0.72;
    m.lathe(
      [
        [0.5, y],
        [0.54, y + 0.1],
        [0.4, y + 0.22],
        [0.2, y + 0.26],
      ],
      0,
      z + 0.05,
      14,
      L.lamp,
      [120, 116, 108],
    );
    m.lathe(
      [
        [0.2, y + 0.2],
        [0.24, y + 0.4],
        [0.3, y + 0.62],
        [0.24, y + 0.74],
        [0.08, y + 0.78],
        [0.08, y + 0.84],
      ],
      0,
      z - 0.04,
      12,
      L.lamp,
      [120, 116, 108],
    );
    m.lathe(
      [
        [0.07, y + 0.82],
        [0.14, y + 0.9],
        [0.15, y + 1.02],
        [0.1, y + 1.14],
        [0.04, y + 1.2],
        [0, y + 1.24],
      ],
      0,
      z - 0.02,
      12,
      L.lamp,
      [120, 116, 108],
    );
    for (const s of [-1, 1]) m.pole([s * 0.29, y + 0.66, z], [s * 0.3, y + 0.3, z + 0.12], 0.06, L.lamp, [120, 116, 108], 6);
    diya(m, -0.6, P + 0.42, z + 0.42);
    diya(m, 0.6, P + 0.42, z + 0.42);
    mala(m, [-0.8, P + 0.4, z + 0.52], [0.8, P + 0.4, z + 0.52], 0.12, 18);
  }
  tower(m, 0, zs, s0, y0, 6.2 * k, A, C, B);
  for (const s of [-1, 1])
    if (w > s0 + 2.6) {
      const x = s * (s0 + 1.5 * k);
      m.box(x - 1.15 * k, x + 1.15 * k, P, y0 - 0.6, zs - 1.2 * k, zs + 1.2 * k, L.plaster, A, { ao0: 0.7 });
      m.quad(
        [x - 0.5, P, zs + 1.2 * k + 0.02],
        [x + 0.5, P, zs + 1.2 * k + 0.02],
        [x + 0.5, P + 2, zs + 1.2 * k + 0.02],
        [x - 0.5, P + 2, zs + 1.2 * k + 0.02],
        L.planks,
        [150, 110, 60],
        0.8,
      );
      tower(m, x, zs, 1.15 * k, y0 - 0.6, 3.4 * k, A, C, B);
      kalash(m, x, zs, y0 - 0.6 + 3.4 * k, 0.7 * k);
      stop(m, x - 1.15 * k, x + 1.15 * k, zs - 1.2 * k, zs + 1.2 * k);
    }
  const yt = y0 + 6.2 * k;
  m.lathe(
    [
      [0.4 * k, yt - 0.1],
      [0.62 * k, yt + 0.1],
      [0.62 * k, yt + 0.24],
      [0.3 * k, yt + 0.38],
    ],
    0,
    zs,
    22,
    L.plaster,
    B,
    { ribs: [22, 0.1] },
  );
  kalash(m, 0, zs, yt + 0.36, 1.2 * k);
  // white and red flag, as on every derasar
  m.pole([0.4, yt - 0.6, zs - 0.5], [0.4, yt + 3.2, zs - 0.5], 0.04, L.flat, [190, 170, 110], 6);
  for (const [u, t] of [
    [0, [240, 240, 236]],
    [1, [196, 40, 36]],
    [2, [240, 240, 236]],
  ])
    for (const s of [1, -1]) {
      const q = [
        [0.4 + u * 0.5, yt + 2.3 - u * 0.06, zs - 0.5],
        [0.9 + u * 0.5, yt + 2.24 - u * 0.06, zs - 0.42 + u * 0.05],
        [0.9 + u * 0.5, yt + 2.94 - u * 0.14, zs - 0.42 + u * 0.05],
        [0.4 + u * 0.5, yt + 3.1 - u * 0.14, zs - 0.5],
      ];
      m.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), L.flat, t);
    }
  // feet: plinth, steps, railing, pillars, bell
  floor(m, -w, w, -d, d, P);
  floor(m, -st, st, d, d + n * 0.3, P, 0);
  for (const [a, e, z0, z1] of [
    [-w, -w + 0.25, -d, d],
    [w - 0.25, w, -d, d],
    [-w, w, -d, -d + 0.25],
    [-w, -st, d - 0.25, d],
    [st, w, d - 0.25, d],
    [-st - 0.45, -st, d, d + 1.9],
    [st, st + 0.45, d, d + 1.9],
  ])
    stop(m, a, e, z0, z1, { thin: 1 });
  for (const x of xs) for (const z of zs_) stop(m, x - 0.24, x + 0.24, z - 0.24, z + 0.24, { thin: 1 });
  bell(m, 0, top, zf - 0.7, P + 2.02, 1.1);
};
SOLID.derasar = (b, solid) => solid(b.w, b.d, 0, 0, 1);

/* ---------- a gate over a road ---------- */
T.toran2 = (m, b, r, S) => {
  const w = b.w / 2,
    A = [250, 236, 210],
    B = [176, 78, 56],
    h = 5.2;
  for (const s of [-1, 1]) {
    const x = s * (w - 0.75);
    m.box(x - 0.75, x + 0.75, 0, h, -0.75, 0.75, L.plaster, A, { ao0: 0.65 });
    m.box(x - 0.85, x + 0.85, 0, 0.7, -0.85, 0.85, L.plaster, B, { ao0: 0.6 });
    for (const y of [1.6, 3.2, h - 0.35]) m.box(x - 0.82, x + 0.82, y, y + 0.16, -0.82, 0.82, L.plaster, B);
    for (const z of [1, -1])
      m.sub(x, 0, 0, z > 0 ? 0 : Math.PI, () => {
        m.quad([-0.45, 1.95, 0.76], [0.45, 1.95, 0.76], [0.45, 3.0, 0.76], [-0.45, 3.0, 0.76], L.plaster, [226, 196, 150]);
        m.box(-0.5, 0.5, 1.88, 1.96, 0.75, 0.8, L.plaster, B, letters);
      });
    m.box(x - 0.55, x + 0.55, h + 1.7, h + 2.1, -0.55, 0.55, L.plaster, B);
    dome(m, x, 0, h + 2.1, 0.55, 0.6, L.plaster, A, {});
    kalash(m, x, 0, h + 2.6, 0.6);
    for (const y of [2.6, 4.2])
      m.box(s > 0 ? x - 1.15 : x + 0.75, s > 0 ? x - 0.75 : x + 1.15, h - 0.9 + (y - 2.6) * 0.3, h - 0.45 + (y - 2.6) * 0.3, -0.4, 0.4, L.plaster, A);
  }
  m.box(-w, w, h, h + 1.6, -0.6, 0.6, L.plaster, A, { ao0: 0.7 });
  m.box(-w - 0.2, w + 0.2, h + 1.6, h + 1.78, -0.85, 0.85, L.plaster, B);
  m.box(-w - 0.1, w + 0.1, h - 0.12, h + 0.02, -0.72, 0.72, L.plaster, B);
  const W = Math.min(b.w - 2.4, 6.6);
  S(b.sg, 0, h + 0.82, 0.61, W, W * 0.2, m);
  m.sub(0, 0, 0, Math.PI, () => S(b.sg, 0, h + 0.82, 0.61, W, W * 0.2, m));
  for (const s of [-0.5, 0, 0.5]) kalash(m, s * W, 0, h + 1.78, 0.7);
};
SOLID.toran2 = (b, solid) => {
  for (const s of [-1, 1]) solid(1.7, 1.7, s * (b.w / 2 - 0.75), 0);
};

// carved sandstone: two round-cut pillars in steps, a beam with a dark plaque, on top two small gables and an open scalloped arch
T.stonegate = (m, b, r, S) => {
  const w = b.w / 2,
    A = [214, 160, 138],
    B = [192, 136, 116],
    C = [226, 176, 152],
    h = 6.4;
  for (const s of [-1, 1]) {
    const x = s * (w - 0.6),
      ring = (y, t, k, c = B) => m.box(x - k, x + k, y, y + t, -k, k, L.plaster, c, { ao0: 0.75 });
    ring(0, 0.5, 0.75);
    ring(0.5, 0.9, 0.62, A);
    ring(1.4, 0.14, 0.7);
    ring(1.54, 0.5, 0.52, C);
    ring(2.04, 0.12, 0.62);
    m.lathe(
      [
        [0.46, 2.16],
        [0.4, 2.4],
        [0.42, 3.5],
        [0.5, 3.66],
        [0.5, 3.74],
      ],
      x,
      0,
      8,
      L.plaster,
      A,
    );
    ring(3.74, 0.16, 0.68);
    ring(3.9, 0.3, 0.5, C);
    m.lathe(
      [
        [0.44, 4.2],
        [0.38, 4.4],
        [0.38, 5.1],
        [0.5, 5.3],
      ],
      x,
      0,
      8,
      L.plaster,
      A,
    );
    ring(5.3, 0.14, 0.62);
    ring(5.44, 0.3, 0.74, C);
    ring(5.74, 0.3, 0.9);
    ring(6.04, 0.36, 1.05, A);
    // the step from the pillar out under the beam
    m.box(s > 0 ? x - 1.5 : x + 0.7, s > 0 ? x - 0.7 : x + 1.5, h - 0.4, h, -0.4, 0.4, L.plaster, C);
    // little pavilion at the end of the beam
    m.box(x - 0.5, x + 0.5, h + 0.75, h + 1.75, -0.4, 0.4, L.plaster, B);
    m.box(x - 0.8, x + 0.8, h + 1.75, h + 1.9, -0.75, 0.75, L.plaster, C);
    // stepped gable
    for (const [k, y] of [
      [0.75, 0],
      [0.55, 0.22],
      [0.34, 0.44],
      [0.14, 0.66],
    ])
      m.box(s * w * 0.55 - k, s * w * 0.55 + k, h + 2.1 + y, h + 2.32 + y, -0.3, 0.3, L.plaster, y ? A : B);
  }
  m.box(-w - 0.35, w + 0.35, h, h + 0.22, -0.8, 0.8, L.plaster, B);
  m.box(-w, w, h + 0.22, h + 0.75, -0.55, 0.55, L.plaster, A);
  m.box(-w + 0.2, w - 0.2, h + 0.75, h + 1.9, -0.4, 0.4, L.plaster, A);
  m.box(-w - 0.1, w + 0.1, h + 1.9, h + 2.1, -0.7, 0.7, L.plaster, C);
  // the open arch on top, scalloped
  const n = 9,
    R = 1.05;
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * Math.PI,
      x = -Math.cos(a) * R,
      y = h + 2.25 + Math.sin(a) * 1.15,
      k = i % 2 ? 0.2 : 0.27;
    m.box(x - k, x + k, y - k, y + k, -0.18, 0.18, L.plaster, i % 2 ? C : A);
  }
  kalash(m, 0, 0, h + 3.65, 0.45);
  const W = Math.min(b.w - 3, 4.6);
  for (const g of [0, Math.PI]) m.sub(0, 0, 0, g, () => S(b.sg, 0, h + 1.33, 0.42, W, W * 0.2, m));
};
// the gram panchayat of Sanva: two floors of faded pink plaster, an outside stair with a solid parapet, a low painted wall and a big
// grey board with the works of the village before it
T.panch2 = (m, b, r, S) => {
  const w = b.w / 2,
    d = b.d / 2,
    P = [250, 204, 188],
    E = [234, 172, 152],
    h = 3.25,
    X0 = -w + 1.2,
    zf = d - 4.2; // front of the house
  const q = [hole(2.6, 0.3, 1.1, 2.1), hole(4.6, 1.2, 1.2, 1.2), hole(-3.6, h + 0.25, 1, 2.1), hole(3.6, h + 1.0, 1.4, 1.5)];
  m.wall(X0, w, 0, h * 2, zf, L.plaster, P, q, { shade: 0.86, eave: 0.2 });
  q.forEach((o, i) =>
    (i % 2 ? windowAt : doorAt)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zf, r, {
      wall: P,
      col: i === 3 ? [214, 140, 40] : [112, 62, 44],
      shade: false,
    }),
  );
  for (const o of [q[2], q[3]]) m.box(o.x0 - 0.3, o.x1 + 0.3, o.y1 + 0.12, o.y1 + 0.24, zf, zf + 0.65, L.plaster, E);
  const hz = (zf + d) / 2;
  m.sub(w, 0, (zf - d) / 2, Math.PI / 2, () => m.wall(-hz, hz, 0, h * 2, 0, L.plaster, P));
  m.sub(X0, 0, (zf - d) / 2, -Math.PI / 2, () => m.wall(-hz, hz, 0, h * 2, 0, L.plaster, P));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, -X0, 0, h * 2, 0, L.plaster, P));
  m.box(X0 - 0.06, w + 0.06, h - 0.1, h + 0.06, zf, zf + 0.08, L.plaster, E);
  m.box(X0, w, h * 2, h * 2 + 0.12, -d, zf, L.concrete, CEM);
  parapet(m, X0, w, -d, zf, h * 2 + 0.12, 0.55, P, E, r);
  // the stair climbs along the front, from the middle to the landing on the left
  const n = 14,
    x1 = 1.4,
    x0 = -2.9,
    z0 = zf + 0.05,
    z1 = zf + 1.25;
  for (let i = 0; i < n; i++) {
    const a = x1 - ((x1 - x0) * (i + 1)) / n,
      y = ((i + 1) * (h + 0.2)) / n;
    m.box(a, a + (x1 - x0) / n, 0, y, z0, z1, L.concrete, [206, 178, 164], { skip: 'd' });
    m.box(a, a + (x1 - x0) / n, 0, y + 0.85, z1, z1 + 0.14, L.plaster, P, { skip: 'd', ao0: 0.7 });
  }
  m.box(X0, x0, h, h + 0.2, z0, z1, L.concrete, CEM);
  m.box(X0, x0, h - 0.05, h + 1.1, z1, z1 + 0.14, L.plaster, P);
  m.box(X0 - 0.14, X0, h - 0.05, h + 1.1, z0, z1 + 0.14, L.plaster, P);
  m.box(X0 - 0.14, X0 + 0.2, 0, h, z1 - 0.1, z1 + 0.14, L.plaster, E);
  // low wall along the road, a painted line on it
  const W = [238, 212, 184];
  m.box(-w + 1.6, w, 0, 1.15, d - 0.2, d, L.plaster, W, { ao0: 0.6 });
  m.box(-w + 1.55, w + 0.05, 1.15, 1.22, d - 0.25, d + 0.05, L.plaster, E);
  m.box(w - 0.2, w, 0, 1.15, zf, d - 0.2, L.plaster, W, { ao0: 0.6 });
  for (const x of [-3.2, -0.6]) S('sutra', x, 0.78, d + 0.02, 2.3, 0.25, m);
  // the board on three posts
  for (const x of [1.0, 3.6, 6.1]) m.pole([x, 0, d + 0.5], [x, 3.1, d + 0.5], 0.045, L.flat, [120, 116, 112], 5);
  m.box(0.8, 6.3, 1.05, 3.1, d + 0.52, d + 0.57, L.flat, [70, 70, 74], { skip: 'f' });
  S('yojna', 3.55, 2.07, d + 0.59, 5.5, 1.95, m);
  // a tin kiosk on legs at the corner
  m.box(-w - 0.4, -w + 1.4, 0.5, 2.0, d - 1.6, d - 0.1, L.tin, [150, 108, 88], { ao0: 0.8 });
  m.box(-w - 0.6, -w + 1.6, 2.0, 2.08, d - 1.8, d + 0.2, L.tin, [168, 150, 136]);
  for (const x of [-w - 0.3, -w + 1.3]) for (const z of [d - 1.5, d - 0.2]) m.box(x - 0.05, x + 0.05, 0, 0.5, z - 0.05, z + 0.05, L.flat, IRON);
};
// a temple of Shiva in tan sandstone; a tin roof on steel posts goes round it, so that people can walk in the shade
T.mahadev = (m, b, r, S, F) => {
  T.mandir(m, { ...b, w: 8.4, d: 12, c: 4, nandi: 1, sg: 'shiv' }, r, S, F);
  const w = b.w / 2,
    d = b.d / 2,
    i = 2.1,
    lo = 3.05,
    hi = 3.6,
    G = [176, 180, 182];
  for (const s of [0, 1, 2, 3]) {
    const [a, e] = s % 2 ? [d, w] : [w, d];
    m.sub(0, 0, 0, (s * Math.PI) / 2, () => {
      m.quad([-a, lo, e], [a, lo, e], [a - i, hi, e - i], [i - a, hi, e - i], L.tin, G);
      m.quad([a, lo - 0.03, e], [-a, lo - 0.03, e], [i - a, hi - 0.03, e - i], [a - i, hi - 0.03, e - i], L.tin, [128, 130, 130], 0.6);
      for (const x of [-a + 0.15, -1.3, 1.3, a - 0.15]) m.pole([x, 0, e - 0.15], [x, lo, e - 0.15], 0.045, L.flat, STEEL, 6);
    });
  }
};
SOLID.mahadev = (b, solid) => solid(8.4, 12, 0, 0, 1);
// a round water tank of dark concrete on a brick ring, with a rail on top
T.tanki = m => {
  m.lathe(
    [
      [1.35, 0],
      [1.35, 2.1],
    ],
    0,
    0,
    14,
    L.brick,
    [170, 120, 100],
    { ao: y => 0.7 + y * 0.1 },
  );
  m.lathe(
    [
      [1.6, 2.1],
      [1.75, 2.25],
      [1.75, 5.3],
      [1.85, 5.35],
      [1.85, 5.5],
      [0, 5.75],
    ],
    0,
    0,
    18,
    L.concrete,
    [104, 98, 94],
  );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 2 * Math.PI,
      b = ((i + 1) / 9) * 2 * Math.PI,
      p = (a, y) => [Math.sin(a) * 1.65, y, Math.cos(a) * 1.65];
    m.pole(p(a, 5.5), p(a, 6.3), 0.025, L.flat, IRON, 4);
    m.pole(p(a, 6.28), p(b, 6.28), 0.025, L.flat, IRON, 4);
  }
};
// a phone mast of steel lattice
T.mast2 = m => {
  const H = 32,
    n = 13,
    G = [176, 180, 184],
    q = i => 1.3 - (0.9 * i) / n,
    C = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
  for (let j = 0; j < 4; j++) {
    const [a, b] = C[j],
      [c, e] = C[(j + 1) % 4];
    m.pole([a * q(0), 0, b * q(0)], [a * q(n), H, b * q(n)], 0.07, L.flat, G, 4);
    for (let i = 0; i < n; i++) {
      const u = i % 2 ? [a, b, c, e] : [c, e, a, b];
      m.pole([u[0] * q(i), (i * H) / n, u[1] * q(i)], [u[2] * q(i + 1), ((i + 1) * H) / n, u[3] * q(i + 1)], 0.035, L.flat, G, 3);
    }
  }
  for (const [y, a] of [
    [29, 0.3],
    [29, 2.4],
    [29, 4.5],
    [25.5, 1.2],
  ])
    m.sub(0, 0, 0, a, () => m.box(-0.16, 0.16, y, y + 2, 0.7, 0.85, L.flat, [236, 236, 232]));
  m.box(-1.5, 1.5, 0, 0.3, -1.5, 1.5, L.concrete, CEM);
};
// Tirupati Market: two rows of shutters one above the other, over them a cream wall that stands out, with small windows.
// cut = how much is cut off the front corners [right, left]; sh = the sides with shops (f r l)
T.mktblk = (m, b, r, S) => {
  const w = b.w / 2,
    d = b.d / 2,
    [cr, cl] = b.cut,
    P = [240, 222, 172],
    E = [214, 192, 146],
    h = 3.05,
    y2 = h * 2,
    top = 8.1,
    o = 1.1;
  const ring = [];
  if (cl) ring.push([-w, d - cl, -w + cl, d, 'c']);
  ring.push([-w + cl, d, w - cr, d, 'f']);
  if (cr) ring.push([w - cr, d, w, d - cr, 'c']);
  ring.push([w, d - cr, w, -d, 'r'], [w, -d, -w, -d, 'b'], [-w, -d, -w, d - cl, 'l']);
  for (const [x0, z0, x1, z1, k] of ring) {
    const n = Math.hypot(x1 - x0, z1 - z0) / 2;
    m.sub((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0), () => {
      if (k !== 'c' && !b.sh.includes(k)) return m.wall(-n, n, 0, top, 0, L.oldplaster, P);
      const N = Math.max(1, Math.round((n * 2) / 3.3)),
        q = (n * 2) / N,
        z = -o;
      for (let i = 0; i < N; i++) {
        const a = -n + i * q + 0.22,
          e = a + q - 0.44;
        shutter(
          m,
          a,
          e,
          0.35,
          h - 0.55,
          z,
          pick(r, [
            [122, 104, 84],
            [150, 132, 104],
            [112, 116, 116],
          ]),
        );
        shutter(m, a, e, h + 0.12, y2 - 0.45, z, [214, 168, 66]);
        // the board of the shop, plain: what stands on the real ones is not ours to copy
        const B = pick(r, [
          [236, 238, 238],
          [58, 112, 176],
          [232, 196, 60],
          [214, 226, 214],
          [60, 74, 120],
        ]);
        m.box(a, e, h - 0.5, h + 0.02, 0.02, 0.08, L.flat, B, { skip: 'f' });
      }
      for (let i = 0; i <= N; i++) {
        const x = Math.min(Math.max(-n + i * q, 0.2 - n), n - 0.2);
        m.box(x - 0.2, x + 0.2, 0, y2, z - 0.1, z + 0.12, L.oldplaster, P, { ao0: 0.6 });
      }
      m.quad([-n, h - 0.55, z], [n, h - 0.55, z], [n, h, z], [-n, h, z], L.plaster, P, 0.6);
      m.quad([-n, y2 - 0.45, z], [n, y2 - 0.45, z], [n, y2, z], [-n, y2, z], L.plaster, P, 0.6);
      m.box(-n, n, 0, 0.35, z - 0.1, -0.1, L.concrete, [170, 160, 146], { ao0: 0.6 });
      // the gallery with its rail, then the wall that stands out
      m.box(-n, n, h - 0.08, h + 0.1, z - 0.1, 0, L.concrete, E);
      m.box(-n, n, h + 0.95, h + 1.0, -0.06, -0.01, L.flat, [120, 84, 66]);
      m.box(-n, n, h + 0.52, h + 0.56, -0.05, -0.02, L.flat, [120, 84, 66]);
      for (let i = 0; i <= N * 2; i++) m.box((i * q) / 2 - n - 0.02, (i * q) / 2 - n + 0.02, h, h + 0.96, -0.05, -0.01, L.flat, [120, 84, 66]);
      m.quad([-n, y2, z], [n, y2, z], [n, y2, 0], [-n, y2, 0], L.plaster, E, 0.5);
      const W =
        k === 'c'
          ? []
          : Array.from({ length: Math.max(1, Math.round((n * 2) / 4.2)) }, (_, i, a) =>
              hole(-n + ((i + 0.5) * n * 2) / Math.round(Math.max(1, (n * 2) / 4.2)), y2 + 0.75, 1.1, 0.75),
            );
      m.wall(-n, n, y2, top, 0, L.oldplaster, P, W);
      for (const u of W) windowAt(m, (u.x0 + u.x1) / 2, u.y0, 1.1, 0.75, 0, r, { wall: P, shade: false });
      m.box(-n, n, y2 - 0.06, y2 + 0.2, 0, 0.06, L.plaster, E);
      if (k === 'f' && n > 5) S('tmkt', 0, y2 + 0.46, 0.08, 4.4, 0.45, m);
    });
  }
  // the roof: one quad, and one more where the corners are cut
  const zc = d - Math.max(cr, cl);
  m.quad([-w, top - 0.35, zc], [w, top - 0.35, zc], [w, top - 0.35, -d], [-w, top - 0.35, -d], L.concrete, CEM);
  m.quad([-w + cl, top - 0.35, d], [w - cr, top - 0.35, d], [w, top - 0.35, zc], [-w, top - 0.35, zc], L.concrete, CEM);
};
SOLID.stonegate = (b, solid) => {
  for (const s of [-1, 1]) solid(1.5, 1.5, s * (b.w / 2 - 0.6), 0);
};

/* ---------- bus stand ---------- */
T.busst = (m, b, r, S) => {
  const w = b.w / 2,
    d = b.d / 2,
    A = [250, 240, 214],
    B = [40, 104, 156],
    h = 4.6,
    n = Math.round(b.w / 5);
  m.box(-w - 0.5, w + 0.5, 0, 0.35, -d, d, L.floor, [220, 214, 204], { ao0: 0.6 });
  // back rooms: inquiry, control, canteen, store
  const z0 = -d + 3.6,
    hs = Array.from({ length: n }, (_, i) => (i % 2 ? hole(-w + (i + 0.5) * (b.w / n), 0.35, 1.2, 2.2) : hole(-w + (i + 0.5) * (b.w / n), 1.3, 1.9, 1.1)));
  m.wall(-w, w, 0.35, h, z0, L.plaster, A, hs, { shade: 0.82, eave: 0.4, band: 1.2, bt: B });
  hs.forEach((q, i) =>
    i % 2
      ? doorAt(m, (q.x0 + q.x1) / 2, 0.35, 1.2, 2.2, z0, r, { wall: A, col: [90, 70, 56] })
      : windowAt(m, (q.x0 + q.x1) / 2, 1.3, 1.9, 1.1, z0, r, { wall: A, col: B, shade: false }),
  );
  for (const [x, z, f, q] of [
    [w, (z0 - d) / 2, Math.PI / 2, (z0 + d) / 2],
    [-w, (z0 - d) / 2, -Math.PI / 2, (z0 + d) / 2],
    [0, -d, Math.PI, w],
  ])
    m.sub(x, 0, z, f, () => m.wall(-q, q, 0, h, 0, L.plaster, A, [], { band: 1.2, bt: B }));
  // canopy over the waiting hall, folded like a row of roofs
  for (let i = 0; i <= n; i++) {
    const x = -w + (i * b.w) / n;
    m.box(x - 0.2, x + 0.2, 0.35, h, d - 2.2, d - 1.8, L.plaster, A, { ao0: 0.65 });
    m.box(x - 0.23, x + 0.23, 0.35, 1.35, d - 2.23, d - 1.77, L.plaster, B);
  }
  for (let i = 0; i < n; i++) {
    const a = -w + (i * b.w) / n,
      e = a + b.w / n,
      c = (a + e) / 2,
      zf = d + 1.2,
      zb = z0 - 0.2,
      y = h,
      k = 0.7;
    m.quad([a, y + 0.14, zf], [c, y + k + 0.14, zf], [c, y + k + 0.14, zb], [a, y + 0.14, zb], L.concrete, [236, 230, 218]);
    m.quad([c, y + k + 0.14, zf], [e, y + 0.14, zf], [e, y + 0.14, zb], [c, y + k + 0.14, zb], L.concrete, [236, 230, 218]);
    m.quad([a, y, zb], [c, y + k, zb], [c, y + k, zf], [a, y, zf], L.plaster, [240, 236, 226], 0.55);
    m.quad([c, y + k, zb], [e, y, zb], [e, y, zf], [c, y + k, zf], L.plaster, [240, 236, 226], 0.55);
    m.quad([a, y, zf], [c, y + k, zf], [c, y + k + 0.14, zf], [a, y + 0.14, zf], L.plaster, B);
    m.quad([c, y + k, zf], [e, y, zf], [e, y + 0.14, zf], [c, y + k + 0.14, zf], L.plaster, B);
    if (i % 2 === 0)
      m.quad(
        [c - 0.6, y + 0.35, (zf + zb) / 2 - 0.08],
        [c + 0.6, y + 0.35, (zf + zb) / 2 - 0.08],
        [c + 0.6, y + 0.35, (zf + zb) / 2 + 0.08],
        [c - 0.6, y + 0.35, (zf + zb) / 2 + 0.08],
        L.lamp,
        [236, 244, 255],
      );
    // benches, and a kerb with the number of the bay
    if (i < n) {
      m.box(a + 0.7, e - 0.7, 0.35, 0.8, z0 + 1.0, z0 + 1.45, L.concrete, [214, 206, 194], { ao0: 0.6 });
      m.box(a + 0.7, e - 0.7, 0.35, 0.8, z0 + 2.9, z0 + 3.35, L.concrete, [214, 206, 194], { ao0: 0.6 });
    }
    for (let j = 0; j < 6; j++)
      m.box(a + (j * (e - a)) / 6, a + ((j + 1) * (e - a)) / 6, 0, 0.36, d, d + 0.12, L.plaster, j % 2 ? [40, 40, 40] : [246, 206, 60], { skip: 'b' });
  }
  const W = 9;
  m.box(-W / 2 - 0.2, W / 2 + 0.2, h + 0.9, h + 1.1 + W * 0.2, d + 0.6, d + 0.8, L.plaster, B);
  for (const s of [-1, 1]) m.box(s * W * 0.4 - 0.1, s * W * 0.4 + 0.1, h + 0.1, h + 1, d + 0.5, d + 0.7, L.plaster, B);
  S(b.sg, 0, h + 1.0 + W * 0.1, d + 0.81, W, W * 0.2, m);
  // apron where the buses stand
  m.quad([-w - 3, 0.05, d + 16], [w + 3, 0.05, d + 16], [w + 3, 0.05, d + 0.12], [-w - 3, 0.05, d + 0.12], L.asphalt, [230, 226, 220], 0.95);
  m.fine(() => {
    for (let i = 0; i <= n; i++) {
      const x = -w + (i * b.w) / n;
      m.quad([x - 0.07, 0.07, d + 11], [x + 0.07, 0.07, d + 11], [x + 0.07, 0.07, d + 0.6], [x - 0.07, 0.07, d + 0.6], L.flat, [226, 222, 210], 0.9);
    }
  });
  floor(m, -w - 0.5, w + 0.5, z0, d, 0.35);
  floor(m, -w - 0.5, w + 0.5, d, d + 0.4, 0.35, 0);
  for (let i = 0; i <= n; i++) stop(m, -w + (i * b.w) / n - 0.2, -w + (i * b.w) / n + 0.2, d - 2.2, d - 1.8, { thin: 1 });
};
SOLID.busst = (b, solid) => {
  solid(b.w, 3.6, 0, -b.d / 2 + 1.8);
  solid(b.w + 1, b.d, 0, 0, 1);
};

/* ---------- petrol pump (no company's colours) ---------- */
T.pump = (m, b, r, S) => {
  const w = b.w / 2,
    d = b.d / 2,
    A = [246, 244, 240],
    B = [30, 110, 130],
    O = [240, 140, 40];
  m.quad([-w, 0.06, d], [w, 0.06, d], [w, 0.06, -d], [-w, 0.06, -d], L.concrete, [226, 220, 210], 0.95);
  // canopy on four posts, lit from below
  const cx = 1,
    cz = 1.5,
    a = 7.5,
    e = 5,
    h = 5.4;
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      m.box(cx + x * 4.6 - 0.22, cx + x * 4.6 + 0.22, 0, h, cz + z * 2.6 - 0.22, cz + z * 2.6 + 0.22, L.plaster, A, { ao0: 0.7, skip: 'u' });
      m.box(cx + x * 4.6 - 0.26, cx + x * 4.6 + 0.26, 0, 1.1, cz + z * 2.6 - 0.26, cz + z * 2.6 + 0.26, L.plaster, O);
    }
  m.box(cx - a, cx + a, h, h + 1.0, cz - e, cz + e, L.flat, B, { skip: 'u', lt: L.tin, tt: [200, 204, 208] });
  m.box(cx - a - 0.02, cx + a + 0.02, h + 0.36, h + 0.5, cz - e - 0.02, cz + e + 0.02, L.flat, A, { skip: 'tu' });
  m.quad([cx - a, h, cz - e], [cx + a, h, cz - e], [cx + a, h, cz + e], [cx - a, h, cz + e], L.flat, [236, 238, 240], 0.7);
  for (const x of [-4.5, 0, 4.5])
    for (const z of [-2, 2])
      m.quad(
        [cx + x - 0.5, h - 0.02, cz + z - 0.5],
        [cx + x + 0.5, h - 0.02, cz + z - 0.5],
        [cx + x + 0.5, h - 0.02, cz + z + 0.5],
        [cx + x - 0.5, h - 0.02, cz + z + 0.5],
        L.lamp,
        [240, 246, 255],
      );
  S(b.sg, cx, h + 0.5, cz + e + 0.03, 4.8, 0.96, m);
  // two islands with a machine on each
  for (const x of [-3, 3])
    m.sub(cx + x, 0, cz, 0, () => {
      m.box(-0.6, 0.6, 0, 0.2, -2.2, 2.2, L.concrete, [240, 206, 60], { ao0: 0.7 });
      m.box(-0.35, 0.35, 0.2, 1.95, -0.6, 0.6, L.flat, A, { ao0: 0.75 });
      m.box(-0.37, 0.37, 1.5, 1.95, -0.62, 0.62, L.flat, B);
      for (const s of [-1, 1])
        m.sub(0, 0, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, () => {
          m.quad([-0.45, 1.0, 0.36], [0.45, 1.0, 0.36], [0.45, 1.42, 0.36], [-0.45, 1.42, 0.36], L.lit, [40, 60, 56], 0.9);
          m.fine(() => {
            for (const g of [-0.2, 0.2]) {
              m.box(g - 0.05, g + 0.05, 0.62, 0.9, 0.36, 0.44, L.flat, [40, 40, 42]);
              for (let i = 0; i < 6; i++)
                m.pole([g + Math.sin(i) * 0.02, 0.62 - i * 0.05, 0.42 + i * 0.025], [g, 0.57 - i * 0.05, 0.445 + i * 0.025], 0.016, L.flat, [26, 26, 28], 4);
            }
          });
        });
    });
  // office at the back
  m.sub(-w + 4.6, 0, -d + 2.6, 0, () => {
    m.wall(-4, 4, 0, 3.1, 2.2, L.plaster, A, [hole(-2.2, 0.1, 1.1, 2.1), hole(1, 0.9, 3.2, 1.3)], { band: 0.8, bt: B });
    doorAt(m, -2.2, 0.1, 1.1, 2.1, 2.2, r, { wall: A, col: B });
    windowAt(m, 1, 0.9, 3.2, 1.3, 2.2, r, { wall: A, col: [120, 130, 140] });
    for (const [x, z, f, q] of [
      [4, 0, Math.PI / 2, 2.2],
      [-4, 0, -Math.PI / 2, 2.2],
      [0, -2.2, Math.PI, 4],
    ])
      m.sub(x, 0, z, f, () => m.wall(-q, q, 0, 3.1, 0, L.plaster, A, [], { band: 0.8, bt: B }));
    m.box(-4.3, 4.3, 3.1, 3.5, -2.4, 2.9, L.plaster, B);
  });
  // air and water, price board on a post, sand buckets
  m.box(w - 2, w - 1.5, 0, 1.2, -d + 2, -d + 2.5, L.flat, O);
  m.pole([w - 1.2, 0, d - 1.4], [w - 1.2, 5.6, d - 1.4], 0.12, L.flat, GREY, 8);
  m.box(w - 2.3, w - 0.1, 5.4, 7.6, d - 1.55, d - 1.25, L.flat, B);
  for (const s of [0, Math.PI])
    m.sub(w - 1.2, 0, d - 1.4, s, () => {
      m.box(-0.95, 0.95, 6.4, 7.3, 0.15, 0.17, L.flat, A, letters);
      m.quad([-0.28, 6.55, 0.18], [0.28, 6.55, 0.18], [0.28, 7.15, 0.18], [-0.28, 7.15, 0.18], L.flat, O);
      m.box(-0.95, 0.95, 5.6, 6.2, 0.15, 0.17, L.lit, [30, 34, 40], letters);
    });
  for (let i = 0; i < 4; i++)
    m.lathe(
      [
        [0.1, 0.9],
        [0.15, 1.15],
        [0.13, 1.15],
        [0, 0.95],
      ],
      -w + 0.8 + i * 0.34,
      -d + 0.5,
      9,
      L.flat,
      [196, 40, 34],
    );
  m.box(-w + 0.55, -w + 2.1, 1.28, 1.34, -d + 0.45, -d + 0.52, L.flat, [196, 40, 34]);
  for (const x of [-w + 0.6, -w + 2.05]) m.box(x - 0.03, x + 0.03, 0, 1.3, -d + 0.45, -d + 0.52, L.flat, [196, 40, 34]);
};
SOLID.pump = (b, solid) => {
  for (const x of [-3, 3]) solid(1.2, 4.4, 1 + x, 1.5);
  solid(8, 4.4, -b.w / 2 + 4.6, -b.d / 2 + 2.6);
  for (const x of [-1, 1]) for (const z of [-1, 1]) solid(0.6, 0.6, 1 + x * 4.6, 1.5 + z * 2.6);
  solid(0.6, 0.6, b.w / 2 - 1.2, b.d / 2 - 1.4);
};

/* ---------- substation: yard full of steel frames, transformers, a control room ---------- */
T.subst = (m, b, r) => {
  const w = b.w / 2,
    d = b.d / 2,
    S_ = [172, 176, 182],
    I = [116, 64, 48];
  m.quad([-w, 0.05, d], [w, 0.05, d], [w, 0.05, -d], [-w, 0.05, -d], L.stone, [214, 206, 196], 0.9);
  for (const [a, c, e, f] of [
    [-w, d, 8, d],
    [14, d, w, d],
    [w, d, w, -d],
    [w, -d, -w, -d],
    [-w, -d, -w, d],
  ]) {
    wallRun(m, a, c, e, f, 1.0, L.concrete, [226, 220, 208], { cap: CEM });
    const n = Math.hypot(e - a, f - c),
      N = Math.max(1, Math.round(n / 3));
    m.sub(a, 1.0, c, Math.atan2(-(f - c), e - a), () => {
      for (let i = 0; i <= N; i++) m.box((i * n) / N - 0.05, (i * n) / N + 0.05, 0, 1.5, -0.05, 0.05, L.concrete, CEM);
      for (const y of [0.3, 0.6, 0.9, 1.2, 1.45]) m.box(0, n, y, y + 0.02, -0.01, 0.01, L.flat, [120, 122, 126], { skip: 'u' });
    });
  }
  m.sub(8, 0, d, 0, () => metalGate(m, 6, 1.9, [70, 110, 150]));
  const string = (x, y, z, s = 1) =>
    m.lathe(
      [
        [0.04, y - 1.1 * s],
        [0.13, y - 1.05 * s],
        [0.06, y - 0.9 * s],
        [0.13, y - 0.85 * s],
        [0.06, y - 0.7 * s],
        [0.13, y - 0.65 * s],
        [0.06, y - 0.5 * s],
        [0.13, y - 0.45 * s],
        [0.05, y - 0.3 * s],
        [0.03, y],
      ],
      x,
      z,
      7,
      L.flat,
      I,
    );
  const frame = (x0, x1, z, h) => {
    // two lattice posts and a beam with three hanging insulators
    for (const x of [x0, x1]) {
      for (const [a, c] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        m.pole([x + a * 0.35, 0, z + c * 0.35], [x + a * 0.2, h, z + c * 0.2], 0.045, L.flat, S_, 4);
      for (let i = 0; i < 7; i++)
        for (const s of [-1, 1]) m.pole([x - 0.32, (i * h) / 7, z + s * 0.3], [x + 0.3, ((i + 1) * h) / 7, z + s * 0.28], 0.025, L.flat, S_, 3);
    }
    for (const y of [h - 0.5, h]) for (const s of [-0.22, 0.22]) m.pole([x0, y, z + s], [x1, y, z + s], 0.045, L.flat, S_, 4);
    const n = Math.round((x1 - x0) / 0.9);
    for (let i = 0; i < n; i++)
      m.pole([x0 + ((x1 - x0) * i) / n, i % 2 ? h : h - 0.5, z], [x0 + ((x1 - x0) * (i + 1)) / n, i % 2 ? h - 0.5 : h, z], 0.025, L.flat, S_, 3);
    for (const u of [0.2, 0.5, 0.8]) string(x0 + (x1 - x0) * u, h - 0.5, z);
  };
  for (const z of [-d + 6, -d + 15, -d + 25]) {
    frame(-w + 5, -w + 15, z, 9);
    frame(-w + 17, -w + 27, z, 9);
  }
  for (const u of [0.2, 0.5, 0.8])
    for (const x of [-w + 5, -w + 17]) m.pole([x + 10 * u, 7.4, -d + 6], [x + 10 * u, 7.4, -d + 25], 0.02, L.flat, [60, 60, 62], 3);
  // transformers with cooling fins
  for (const x of [-w + 10, -w + 22])
    m.sub(x, 0, d - 8, 0, () => {
      m.box(-2.4, 2.4, 0, 0.5, -1.8, 1.8, L.concrete, CEM);
      m.box(-1.6, 1.6, 0.5, 3.1, -1.1, 1.1, L.flat, [128, 140, 144], { ao0: 0.7 });
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++) m.box(-1.45 + i * 0.36, -1.35 + i * 0.36, 0.8, 2.8, s > 0 ? 1.1 : -1.6, s > 0 ? 1.6 : -1.1, L.flat, [112, 124, 128]);
      m.pole([-1.9, 3.9, 0], [1.9, 3.9, 0], 0.32, L.flat, [128, 140, 144], 10);
      for (const u of [-1, 0, 1]) {
        m.lathe(
          [
            [0.16, 3.1],
            [0.2, 3.3],
            [0.1, 3.45],
            [0.2, 3.6],
            [0.1, 3.75],
            [0.18, 3.9],
            [0.05, 4.3],
            [0.05, 4.6],
          ],
          u,
          0.7,
          8,
          L.flat,
          I,
        );
        m.pole([u, 4.6, 0.7], [u * 1.6, 7.6, -2.5], 0.018, L.flat, [60, 60, 62], 3);
      }
    });
  // control room
  m.sub(w - 9, 0, 2, 0, () => {
    const A = [250, 236, 206],
      B = [120, 74, 60];
    m.wall(-6, 6, 0, 4, 4, L.plaster, A, [hole(0, 0.2, 1.4, 2.3), hole(-3.6, 1.1, 1.8, 1.3), hole(3.6, 1.1, 1.8, 1.3)], { band: 1, bt: B });
    doorAt(m, 0, 0.2, 1.4, 2.3, 4, r, { wall: A, col: [80, 96, 110], open: false });
    for (const x of [-3.6, 3.6]) windowAt(m, x, 1.1, 1.8, 1.3, 4, r, { wall: A, col: [80, 96, 110] });
    for (const [x, z, f, q] of [
      [6, 0, Math.PI / 2, 4],
      [-6, 0, -Math.PI / 2, 4],
      [0, -4, Math.PI, 6],
    ])
      m.sub(x, 0, z, f, () => m.wall(-q, q, 0, 4, 0, L.plaster, A, [], { band: 1, bt: B }));
    m.box(-6.4, 6.4, 4, 4.2, -4.4, 4.7, L.concrete, [246, 240, 230]);
    parapet(m, -6.1, 6.1, -4.1, 4.2, 4.2, 0.6, A, B, r);
  });
};
SOLID.subst = (b, solid) => solid(b.w + 0.4, b.d + 0.4);

/* ---------- railway station: the side towards the town ---------- */
T.station = (m, b, r, S) => {
  const w = b.w / 2,
    d = b.d / 2,
    A = [250, 226, 176],
    B = [150, 62, 46],
    h = 4.9,
    p = 0.88;
  m.box(-w - 1, w + 1, 0, p, -d - 0.5, d + 3, L.floor, [222, 214, 202], { ao0: 0.6 });
  for (let i = 0; i < 4; i++) m.box(-4, 4, 0, p * (0.8 - i * 0.2), d + 3 + i * 0.32, d + 3 + (i + 1) * 0.32, L.floor, [216, 208, 196], { ao0: 0.6 });
  const n = 7,
    q = b.w / n;
  for (const [z, f] of [
    [d, 0],
    [-d, Math.PI],
  ])
    m.sub(0, 0, z, f, () => {
      const hs = Array.from({ length: n }, (_, i) => {
        const x = -w + (i + 0.5) * q;
        return i === 3 ? hole(x, p, 3.2, 3.0) : i % 2 ? hole(x, p + 1, 1.8, 1.5) : hole(x, p, 1.4, 2.3);
      });
      m.wall(-w, w, p, h, 0, L.plaster, A, hs, { band: p + 1, bt: B, shade: 0.92, eave: 0.3, u: f });
      hs.forEach((g, i) => {
        const x = (g.x0 + g.x1) / 2;
        if (i === 3) {
          // open way through to the platform
          for (const s of [-1, 1])
            m.quad(
              ...(s > 0
                ? [
                    [x + 1.6, p, -d],
                    [x + 1.6, p, 0],
                    [x + 1.6, p + 3, 0],
                    [x + 1.6, p + 3, -d],
                  ]
                : [
                    [x - 1.6, p, 0],
                    [x - 1.6, p, -d],
                    [x - 1.6, p + 3, -d],
                    [x - 1.6, p + 3, 0],
                  ]),
              L.plaster,
              A,
              0.55,
            );
          m.quad([x - 1.6, p + 3, -d], [x + 1.6, p + 3, -d], [x + 1.6, p + 3, 0], [x - 1.6, p + 3, 0], L.plaster, [240, 236, 226], 0.4);
        } else if (i % 2) windowAt(m, x, p + 1, 1.8, 1.5, 0, r, { wall: A, col: B, shade: false });
        else doorAt(m, x, p, 1.4, 2.3, 0, r, { wall: A, col: [90, 110, 100] });
      });
      // verandah
      for (let i = 0; i <= n; i++) pillar(m, -w + 0.2 + (i * (b.w - 0.4)) / n, 2.4, p, 3.7, [252, 246, 230], B, false);
      m.box(-w - 0.4, w + 0.4, 3.7, 3.9, 0, 2.9, L.concrete, [246, 240, 228], { ao0: 0.7 });
      m.box(-w - 0.42, w + 0.42, 3.62, 3.95, 2.9, 2.95, L.plaster, B, { skip: 'b' });
    });
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.wall(-d, d, 0, h, 0, L.plaster, A, [], { band: p + 1, bt: B }));
  m.box(-w - 0.3, w + 0.3, h, h + 0.2, -d - 0.3, d + 0.3, L.concrete, [246, 240, 228], { ao0: 0.8 });
  parapet(m, -w - 0.1, w + 0.1, -d - 0.1, d + 0.1, h + 0.2, 0.6, A, B, r);
  // raised middle with the name of the place
  for (const [z, f] of [
    [d + 0.1, 0],
    [-d - 0.1, Math.PI],
  ])
    m.sub(0, 0, z, f, () => {
      m.box(-4.2, 4.2, h + 0.2, h + 2.4, -0.5, 0, L.plaster, A);
      m.box(-4.4, 4.4, h + 2.4, h + 2.6, -0.6, 0.1, L.plaster, B);
      S(b.sg, 0, h + 1.25, 0.02, 7.4, 1.48, m);
    });
  tankOn(m, w * 0.7, h + 0.2, 0, r);
  floor(m, -w - 1, w + 1, -d - 0.5, d + 3, p);
  floor(m, -4, 4, d + 3, d + 4.28, p, 0);
};
SOLID.station = (b, solid) => {
  const n = b.w / 2 - 1.7;
  for (const s of [-1, 1]) solid(n, b.d, s * (1.7 + n / 2), 0);
  solid(b.w + 2, b.d + 6, 0, 0, 1);
};

/* ---------- the cow's platform at Gaay Circle (the cow herself comes from people.js) ----------
   seen in Street View, December 2025: a green step, a round whitewashed drum with a railing, thin posts and a rusty red tin roof */
T.cowcirc = (m, b, r) => {
  const R = b.w / 2,
    D = R - 0.35, // the drum
    GREEN = [126, 166, 120],
    LIME = [236, 236, 228],
    RUST = [150, 62, 50],
    N = 8,
    at = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q],
    turned = (pr, n, l, t, o = {}) => m.lathe(pr, 0, 0, n, l, t, o);
  // the tar lies higher than the ground: the step starts at its height
  m.sub(0, 0.1, 0, 0, () => {
    turned(
      [
        [R, -0.5],
        [R, 0.44],
        [R - 0.06, 0.5],
      ],
      32,
      L.oldplaster,
      GREEN,
    );
    turned(
      [
        [R - 0.06, 0.5],
        [D, 0.52],
      ],
      32,
      L.concrete,
      [206, 210, 190],
    );
    turned(
      [
        [D, 0.5],
        [D, 1.5],
        [D + 0.07, 1.54],
        [D + 0.07, 1.64],
        [0, 1.66],
      ],
      32,
      L.oldplaster,
      LIME,
    );
    // green notices painted on the drum
    for (const a of [-2.2, -1.75, -0.3, 0.25, 1.5]) {
      const w = 0.12;
      m.quad(at(a - w, D + 0.03, 0.78), at(a + w, D + 0.03, 0.78), at(a + w, D + 0.03, 1.24), at(a - w, D + 0.03, 1.24), L.plaster, [70, 118, 82]);
    }
    // two pipes outside, a low iron fence inside
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.2832,
        c = ((i + 1) / 24) * 6.2832;
      for (const [y, t] of [
        [1.9, [226, 222, 214]],
        [2.14, RUST],
      ])
        m.pole(at(a, D, y), at(c, D, y), 0.028, L.flat, t, 4);
      if (i % 3 === 0) m.pole(at(a, D, 1.62), at(a, D, 2.16), 0.028, L.flat, RUST, 4);
    }
    m.fine(() => {
      for (let i = 0; i < 76; i++) {
        const a = (i / 76) * 6.2832;
        m.pole(at(a, D - 0.2, 1.64), at(a, D - 0.2, 2.32), 0.013, L.flat, RUST, 3);
      }
    });
    // posts and the roof: a flat cone of tin with a hanging edge
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * 6.2832;
      m.pole(at(a, D - 0.1, 1.64), at(a, D - 0.1, 3.72), 0.042, L.flat, [74, 50, 44], 6);
      m.pole(at(a, D - 0.1, 3.66), [0, 4.2, 0], 0.03, L.flat, [74, 50, 44], 4);
    }
    turned(
      [
        [R - 0.1, 3.68],
        [0, 4.3],
      ],
      24,
      L.tin,
      RUST,
    );
    turned(
      [
        [0, 4.25],
        [R - 0.12, 3.64],
      ],
      24,
      L.tin,
      [92, 60, 52],
    );
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * 6.2832,
        c = ((i + 1) / 36) * 6.2832,
        q = R - 0.1,
        y = i % 2 ? 3.45 : 3.5;
      m.quad(at(a, q, y), at(c, q, y), at(c, q, 3.7), at(a, q, 3.7), L.tin, RUST);
      m.quad(at(c, q - 0.02, y), at(a, q - 0.02, y), at(a, q - 0.02, 3.7), at(c, q - 0.02, 3.7), L.tin, [104, 60, 50]);
    }
    // the cow's low plinth, a few saffron pennants and garlands
    m.sub(0, 0, 0, -2.18, () => m.box(-0.5, 0.5, 1.64, 1.84, -1.15, 1.15, L.plaster, LIME));
    m.fine(() => {
      for (let i = 0; i < N; i += 2) {
        const a = ((i + 0.5) / N) * 6.2832,
          c = ((i + 1.5) / N) * 6.2832;
        mala(m, at(a, D - 0.1, 3.5), at(c, D - 0.1, 3.5), 0.26, 11, 0.035);
        const p = at(a, D - 0.04, 3.2),
          q = at(a + 0.2, D + 0.1, 3.0),
          s = at(a, D - 0.04, 2.82);
        m.tri(p, q, s, L.flat, [232, 96, 34]);
        m.tri(s, q, p, L.flat, [232, 96, 34]);
      }
    });
  });
  // a climber on its north side has grown over the roof
  const TONES = [
    [168, 186, 104],
    [142, 164, 88],
    [196, 204, 126],
    [186, 160, 98],
  ];
  for (const [x, z] of [
    [0.1, -2.1],
    [0.5, -2.0],
  ])
    m.pole([x, 1.7, z], [x * 1.4, 4.3, z - 0.6], 0.035, L.bark, [130, 112, 92], 4);
  for (const [n, big] of [
    [90, 0.26],
    [260, 0.1],
  ]) {
    const grow = () => {
      leaves(m, r, { x: 0.35, y: 4.35, z: -2.75, R: 1.05, h: 2.1, n, big, tones: TONES });
      leaves(m, r, { x: 0.0, y: 2.7, z: -2.4, R: 0.7, h: 1.7, n: n >> 1, big, tones: TONES });
    };
    big > 0.2 ? grow() : m.fine(grow);
  }
  // the tall light beside it, towards the highway: six lamps in a ring
  m.sub(2.5, 0.92, -4.2, 0, () => {
    m.box(-0.4, 0.4, -1.7, -0.6, -0.4, 0.4, L.concrete, [206, 204, 196]);
    m.pole([0, -0.6, 0], [0, 7, 0], 0.13, L.flat, STEEL, 8);
    m.pole([0, 7, 0], [0, 13.6, 0], 0.09, L.flat, STEEL, 8);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832,
        x = Math.sin(a) * 0.95,
        z = Math.cos(a) * 0.95;
      m.pole([0, 13.4, 0], [x, 13.5, z], 0.03, L.flat, STEEL, 4);
      m.sub(x, 13.4, z, a, () => m.box(-0.2, 0.2, -0.12, 0.16, -0.05, 0.16, L.flat, [70, 72, 76]));
    }
    stop(m, -0.4, 0.4, -0.4, 0.4, { foot: 0, thin: 1 });
  });
  // round, for bumping into: four crossed boxes make an octagon
  for (let i = 0; i < 4; i++) m.sub(0, 0, 0, i * 0.7854, () => stop(m, -R * 0.414, R * 0.414, -R, R, { foot: 0, thin: 1 }));
};
SOLID.cowcirc = () => {};

/* ---------- waiting shelter by the road south of the circle ----------
   seen in Street View, December 2025: a flat roof with a blue-grey edge on white legs that get wider upwards, seats, a railing */
T.vishram = (m, b, r, S) => {
  const w = b.w / 2,
    d = b.d / 2,
    p = 0.45,
    h = 3.05,
    LIME = [240, 240, 234],
    EDGE = [158, 176, 192],
    DARK = [74, 58, 50];
  m.box(-w, w, 0, p, -d, d, L.concrete, [208, 200, 188], { ao0: 0.6, lt: L.floor });
  m.box(-w * 0.45, w * 0.45, 0, p * 0.5, d, d + 0.36, L.concrete, [196, 188, 176], { ao0: 0.6 });
  // legs: a plate across the shelter, narrow at the floor, wide under the roof; before it a leaning post
  const plate = (x, pts) => {
    const e = 0.13,
      R = pts.map(([z, y]) => [x + e, y, z]),
      Q = pts.map(([z, y]) => [x - e, y, z]);
    m.quad(...R, L.plaster, LIME, [0.65, 0.65, 0.9, 0.9]);
    m.quad(Q[1], Q[0], Q[3], Q[2], L.plaster, LIME, [0.65, 0.65, 0.9, 0.9]);
    m.quad(Q[0], R[0], R[3], Q[3], L.plaster, LIME, 0.9);
    m.quad(R[1], Q[1], Q[2], R[2], L.plaster, LIME, 0.8);
  };
  for (const x of [-w + 0.3, -w * 0.33, w * 0.33, w - 0.3]) {
    plate(x, [
      [-d + 1.3, p],
      [-d + 0.4, p],
      [-d + 0.05, h],
      [-d + 2.2, h],
    ]);
    m.pole([x, p, d - 0.9], [x, h, d - 0.25], 0.09, L.flat, DARK, 6);
  }
  // roof with its edge and the lettering
  m.box(-w - 0.35, w + 0.35, h, h + 0.14, -d - 0.3, d + 0.45, L.concrete, [198, 194, 186], { ao0: 0.6 });
  for (const [x0, x1, z0, z1] of [
    [-w - 0.38, w + 0.38, d + 0.38, d + 0.48],
    [-w - 0.38, w + 0.38, -d - 0.33, -d - 0.23],
    [-w - 0.38, -w - 0.28, -d - 0.23, d + 0.38],
    [w + 0.28, w + 0.38, -d - 0.23, d + 0.38],
  ])
    m.box(x0, x1, h - 0.12, h + 0.46, z0, z1, L.plaster, EDGE, { ao0: 0.9 });
  S('vishram', 0, h + 0.17, d + 0.487, w * 1.9, (w * 1.9 * 41) / 624, m);
  // seats of concrete between the legs, two iron benches, a railing in front with a way in
  for (const x of [-w * 0.66, 0, w * 0.66]) m.box(x - 0.95, x + 0.95, p, p + 0.45, -d + 1.35, -d + 1.85, L.plaster, LIME, { ao0: 0.7 });
  for (const x of [-w * 0.5, w * 0.55]) {
    m.box(x - 0.8, x + 0.8, p + 0.4, p + 0.45, d - 1.55, d - 1.15, L.planks, [120, 84, 64]);
    for (const a of [-0.7, 0.7]) m.box(x + a - 0.03, x + a + 0.03, p, p + 0.4, d - 1.5, d - 1.2, L.flat, IRON, { skip: 'u' });
  }
  for (const s of [-1, 1]) {
    for (const y of [0.5, 0.92]) m.pole([s * w * 0.5, p + y, d - 0.1], [s * (w - 0.05), p + y, d - 0.1], 0.024, L.flat, [150, 154, 158], 4);
    for (const x of [0.5, 0.75, 0.99]) m.pole([s * w * x, p, d - 0.1], [s * w * x, p + 0.94, d - 0.1], 0.026, L.flat, [150, 154, 158], 4);
  }
};

/* ---------- water tank ---------- */
T.esr = m => overhead(m, { y: 15.4, R: 5.6, B: [70, 130, 176], Y: [246, 236, 214], cols: 8 });
SOLID.esr = (b, solid) => solid(9, 9);

/* ---------- Sanva's bird tower, cattle trough and milk co-operative ---------- */
T.chabutaro = (m, b, r) => {
  // tower where grain is put out for the birds: a tall pillar with an open pavilion and a small dome
  const C = [250, 238, 212],
    R = [196, 98, 70],
    G = [90, 140, 130],
    a = (y0, y1, r0, r1, t, l = L.plaster) =>
      m.lathe(
        [
          [r0, y0],
          [r1, y1],
        ],
        0,
        0,
        8,
        l,
        t,
        { turn: Math.PI / 8 },
      );
  const plate = (y0, y1, R0, t) =>
    m.lathe(
      [
        [0, y0],
        [R0 - 0.08, y0],
        [R0, y0 + 0.05],
        [R0, y1 - 0.03],
        [R0 - 0.05, y1],
        [0, y1],
      ],
      0,
      0,
      8,
      L.plaster,
      t,
      { turn: Math.PI / 8 },
    );
  m.lathe(
    [
      [1.55, 0],
      [1.55, 0.42],
      [1.5, 0.46],
      [0, 0.46],
    ],
    0,
    0,
    8,
    L.stone,
    [232, 216, 192],
    { turn: Math.PI / 8, ao: h => 0.65 + Math.min(h, 0.35) },
  );
  a(0.46, 0.8, 0.62, 0.62, R);
  a(0.8, 3.3, 0.46, 0.4, C);
  for (const y of [1.55, 2.4]) a(y, y + 0.12, 0.5, 0.5, G);
  a(3.3, 3.75, 0.42, 1.2, R);
  plate(3.75, 3.92, 1.42, C);
  for (let i = 0; i < 8; i++) {
    const g = (i / 8) * 6.283 + Math.PI / 8,
      x = Math.cos(g),
      z = Math.sin(g),
      n = g + 6.283 / 8;
    m.lathe(
      [
        [0.085, 3.92],
        [0.06, 4.05],
        [0.06, 5.1],
        [0.1, 5.24],
      ],
      x * 1.18,
      z * 1.18,
      7,
      L.plaster,
      i & 1 ? C : [250, 214, 170],
    );
    // rail with little arches between the posts
    m.pole([x * 1.18, 4.32, z * 1.18], [Math.cos(n) * 1.18, 4.32, Math.sin(n) * 1.18], 0.03, L.plaster, G, 4);
    m.pole([x * 1.18, 5.14, z * 1.18], [Math.cos(n) * 1.18, 5.14, Math.sin(n) * 1.18], 0.05, L.plaster, R, 4);
  }
  plate(5.24, 5.4, 1.5, C);
  m.lathe(
    [
      [1.24, 5.4],
      [1.2, 5.75],
      [0.92, 6.12],
      [0.45, 6.38],
      [0.1, 6.46],
      [0, 6.47],
    ],
    0,
    0,
    16,
    L.plaster,
    [246, 226, 196],
    { ribs: [16, 0.04] },
  );
  kalash(m, 0, 0, 6.44, 0.5);
  // the pigeons
  m.fine(() => {
    for (let i = 0; i < 11; i++) {
      const g = r() * 6.283,
        q = i < 7 ? 0.95 : 1.38,
        y = i < 7 ? 3.93 : 5.41,
        t = r() < 0.8 ? [110, 116, 128] : [214, 214, 216];
      m.sub(Math.cos(g) * q, y, Math.sin(g) * q, r() * 6, () => {
        m.lathe(
          [
            [0.03, 0.04],
            [0.06, 0.09],
            [0.045, 0.16],
            [0.02, 0.22],
            [0, 0.24],
          ],
          0,
          0,
          6,
          L.flat,
          t,
        );
        m.tri([-0.03, 0.08, -0.03], [0.03, 0.08, -0.03], [0, 0.05, -0.19], L.flat, dim(t, 0.7));
      });
    }
  });
};
SOLID.chabutaro = (b, solid) => solid(2.7, 2.7);
T.havado = (m, b, r) => {
  // long cattle trough with water, a tank to fill it and a tap
  const w = b.w / 2,
    d = b.d / 2,
    W = [226, 220, 208],
    B = [90, 160, 186];
  m.box(-w, w, 0, 0.1, -d, d, L.concrete, [216, 208, 196], { ao0: 0.7 });
  for (const z of [-0.62, 0.62]) m.box(-w + 0.3, w - 1.6, 0.1, 0.72, z - 0.1, z + 0.1, L.plaster, W, { ao0: 0.65 });
  for (const x of [-w + 0.3, w - 1.6]) m.box(x - 0.1, x + 0.1, 0.1, 0.72, -0.72, 0.72, L.plaster, W, { ao0: 0.65 });
  m.quad([-w + 0.4, 0.52, 0.52], [w - 1.7, 0.52, 0.52], [w - 1.7, 0.52, -0.52], [-w + 0.4, 0.52, -0.52], L.glass, [0, 0, 0]);
  for (const z of [-0.515, 0.515])
    z > 0
      ? m.quad([w - 1.7, 0.5, z], [-w + 0.4, 0.5, z], [-w + 0.4, 0.72, z], [w - 1.7, 0.72, z], L.plaster, B, 0.8)
      : m.quad([-w + 0.4, 0.5, z], [w - 1.7, 0.5, z], [w - 1.7, 0.72, z], [-w + 0.4, 0.72, z], L.plaster, B, 0.8);
  m.box(w - 1.35, w - 0.1, 0.1, 1.75, -0.65, 0.65, L.plaster, W, { ao0: 0.65 });
  m.box(w - 1.4, w - 0.05, 1.75, 1.84, -0.7, 0.7, L.concrete, [214, 206, 196]);
  m.box(w - 1.36, w - 0.09, 1.1, 1.3, 0.65, 0.66, L.plaster, B, { skip: 'b' });
  m.pole([w - 1.35, 1.0, 0], [w - 1.95, 0.95, 0], 0.025, L.metal, [170, 172, 176], 5);
  m.fine(() => {
    for (let i = 0; i < 12; i++)
      dung(m, -w - 0.2 + r() * (b.w - 1), (r() < 0.5 ? -1 : 1) * (d + 0.2 + r() * 1.3), 0.1 + r() * 0.1, dim([92, 70, 46], 0.8 + r() * 0.3));
  });
};
SOLID.havado = (b, solid) => solid(b.w, 1.5);
T.mandali = (m, b, r, S) => {
  // milk co-operative: one room with a counter window, a tin porch, cans on the platform
  const w = b.w / 2,
    d = b.d / 2,
    P = [250, 240, 214],
    B = [54, 112, 168],
    p = 0.55,
    h = 3.25,
    z = d - 1.7,
    c = { wall: P, col: B, shade: false },
    hs = [hole(-w * 0.62, p, 1.1, 2.15), hole(0.1, p + 0.85, 1.7, 1.15), hole(w * 0.68, p + 0.95, 1.0, 1.1)];
  m.box(-w, w, 0, p, -d, d, L.stone, [226, 216, 202], { ao0: 0.6, lt: L.floor, tt: [226, 218, 206] });
  m.wall(-w, w, p, p + h, z, L.plaster, P, hs, { band: p + 0.8, bt: B, eave: 0.35, shade: 0.92 });
  doorAt(m, -w * 0.62, p, 1.1, 2.15, z, r, { ...c, open: true });
  windowAt(m, 0.1, p + 0.85, 1.7, 1.15, z, r, c);
  windowAt(m, w * 0.68, p + 0.95, 1.0, 1.1, z, r, c);
  const D = (z + d) / 2;
  for (const s of [-1, 1]) m.sub(s * w, 0, (z - d) / 2, (s * Math.PI) / 2, () => m.wall(-D, D, p, p + h, 0, L.plaster, P, [], { band: p + 0.8, bt: B }));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, p, p + h, 0, L.plaster, P, [], { band: p + 0.8, bt: B }));
  m.box(-w - 0.15, w + 0.15, p + h, p + h + 0.16, -d - 0.15, z + 0.2, L.concrete, [226, 218, 206]);
  m.box(-w, w, p + h + 0.16, p + h + 0.62, z - 0.05, z + 0.08, L.plaster, P);
  // porch of blue tin on pipes
  for (const x of [-w + 0.12, -w / 3, w / 3, w - 0.12]) m.pole([x, p, d - 0.15], [x, p + 2.62, d - 0.15], 0.04, L.metal, B, 6);
  m.quad([-w - 0.2, p + 2.6, d + 0.35], [w + 0.2, p + 2.6, d + 0.35], [w + 0.2, p + 3.0, z], [-w - 0.2, p + 3.0, z], L.tin, [150, 184, 214]);
  m.quad([-w - 0.2, p + 2.98, z], [w + 0.2, p + 2.98, z], [w + 0.2, p + 2.58, d + 0.35], [-w - 0.2, p + 2.58, d + 0.35], L.tin, [150, 176, 200], 0.86);
  S(b.sg || 'mandali', 0, p + h + 0.42, z + 0.1, 5.6, 1.1, m);
  for (let i = 0; i < 2; i++)
    m.box(-w * 0.62 - 1, -w * 0.62 + 1, 0, p * (0.66 - i * 0.33), d + i * 0.3, d + (i + 1) * 0.3, L.stone, [220, 208, 194], { skip: 'bu' });
  // milk cans, the scale, a notice
  for (let i = 0; i < 8; i++)
    m.lathe(
      [
        [0.155, p],
        [0.17, p + 0.05],
        [0.17, p + 0.4],
        [0.1, p + 0.52],
        [0.115, p + 0.6],
        [0.115, p + 0.64],
        [0, p + 0.65],
      ],
      w * 0.35 + (i % 4) * 0.42,
      d - 0.42 - ((i / 4) | 0) * 0.42,
      12,
      L.flat,
      STEEL,
      { shine: 1 },
    );
  m.box(1.1, 1.55, p, p + 0.75, d - 0.95, d - 0.55, L.metal, [150, 156, 160]);
  m.box(1.05, 1.6, p + 0.75, p + 0.79, d - 1.0, d - 0.5, L.metal, STEEL);
  floor(m, -w, w, z, d, p);
  floor(m, -w * 0.62 - 1, -w * 0.62 + 1, d, d + 0.6, p, 0.1);
  stop(m, -w, w, -d, z);
  stop(m, w * 0.35 - 0.2, w, d - 1.05, d - 0.2, { thin: 1 });
};
SOLID.mandali = (b, solid) => solid(b.w, b.d, 0, 0, 1);

/* ---------- beside the roads ---------- */
// small stones along the big roads: yellow heads on the highways, orange ones on the others
export function roadside(data, roads, add) {
  for (const r of roads.list) {
    if (r.k !== 'hwy' && r.k !== 'rural') continue;
    for (let s = 260; s < r.len - 60; s += 1000) {
      const { x, y, z, ry } = beside(roads, r.id, s, 1, r.w / 2 + 1.5);
      add(x, y, m => {
        m.at(x, z, -y, ry);
        milestone(m, r.k === 'hwy' ? [240, 196, 25] : [224, 123, 40]);
      });
    }
  }
}

/* ---------- from far away ---------- */
// these can be seen from a long way off, so they are always there in full
export const ALWAYS = ['esr', 'derasar', 'temple', 'mandir', 'cowcirc', 'toran2', 'stonegate', 'pump', 'chabutaro', 'mahadev', 'mast2', 'tanki'];
// the others are plain blocks then: height of one floor, height of what is on top, kind of front (see Shapes in town.js)
export const FAR = {
  govt: [3.3, 1.45, 0],
  sch: [3.35, 1.3, 0, [248, 222, 172]],
  busst: [4.6, 0.8, 3],
  station: [4.6, 0.9, 3, [250, 226, 176]],
  panchayat: [4, 0.6, 0],
  mktblk: [3.05, 1.99, 0, [240, 222, 172]],
  panch2: [3.25, 0.7, 0, [232, 158, 136]],
  shelter: [3, 1, 4],
  vishram: [3.1, 0.4, 4],
  mandali: [3.8, 0.6, 2],
  dehri: [1.4, 0, 5],
  subst: [1, 0, 5],
};
export const OPEN = ['cowcirc', 'toran2', 'stonegate']; // no buildings: left out of the map
