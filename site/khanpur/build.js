// Landmarks that only Khanpur has, and what stands beside its roads. Most were built from photos and Street View (see map/khanpur/README.md).
// One builder per type, called as T.type(mesher, building, random, sign, flag, cattle); axes as in mesher.js.
import { L, WHITE, pick } from '../js/mesher.js';
import {
  CLOTH,
  IRON,
  WOOD,
  CEM,
  STONE,
  SAFFRON,
  CREAM,
  windowAt,
  doorAt,
  hole,
  charpai,
  pots,
  tankOn,
  dish,
  stairs,
  parapet,
  wallRun,
  gatePosts,
  pillar,
  shutter,
  pickets,
  gable,
  kalash,
  dome,
  pennant,
  spearRail,
  overhead,
  floor,
  stop,
  bell,
  barLeaf,
  shrineRoom,
  mala,
  sanctum,
} from '../js/parts.js';
import { T, SOLID, steps, walled } from '../js/buildings.js';
import { beside, onPosts, milestone } from '../js/roadside.js';
// more builders: the road to Vipul's house, that house, the temple yards, the home in the game
import { buildSides } from './farm.js';
import './vado.js';
import './yards.js';
import './ghar.js';
import { buildDrains } from './drain.js';

// the school's front gate, from a photo: pink posts and wing walls, leaves in orange, white and green,
// and the name on an arch. One leaf stands open.
const schoolGate = (m, d, S) => {
  const P = [246, 184, 170],
    V = [206, 126, 148],
    T_ = [104, 190, 170],
    O = [224, 96, 40],
    W = [246, 242, 228],
    Gn = [26, 122, 84],
    X = 2.38;
  for (const s of [-1, 1]) {
    m.box(s * X - 0.27, s * X + 0.27, 0, 2.3, d - 0.27, d + 0.27, L.plaster, P, { ao0: 0.65 });
    const a = s > 0 ? X + 0.27 : -5.1,
      c = s > 0 ? 5.1 : -X - 0.27,
      q = (a + c) / 2;
    m.box(a, c, 0, 1.95, d - 0.13, d + 0.13, L.plaster, P, { ao0: 0.65 });
    m.box(a, c, 1.95, 2.05, d - 0.19, d + 0.19, L.plaster, [170, 84, 80]);
    for (const [x0, x1, y0, y1] of [
      [a, c, 0.88, 1.0],
      [a, c, 1.78, 1.95],
      [a, a + 0.12, 1, 1.78],
      [q - 0.14, q + 0.14, 1, 1.78],
      [c - 0.12, c, 1, 1.78],
    ])
      m.box(x0, x1, y0, y1, d + 0.13, d + 0.19, L.plaster, V, { skip: 'b' });
    // little picture boards that carry the arch
    m.pole([s * X, 2.3, d], [s * X, 2.55, d], 0.05, L.flat, T_, 6);
    m.box(s * X - 0.25, s * X + 0.25, 2.5, 3.0, d - 0.05, d + 0.05, L.flat, [214, 128, 58]);
    m.box(s * X - 0.2, s * X + 0.2, 2.55, 2.95, d + 0.05, d + 0.065, L.flat, [140, 176, 220], { skip: 'b' });
    m.box(s * X - 0.06, s * X + 0.06, 2.6, 2.86, d + 0.065, d + 0.075, L.flat, W, { skip: 'b' });
    // gate leaf
    const l = X - 0.32;
    m.sub(s * (X - 0.29), 0.1, d, s > 0 ? 1.35 : 0, () => {
      const f = (u, v, y0, y1, t, c) => m.box(Math.min(-s * u, -s * v), Math.max(-s * u, -s * v), y0, y1, -t, t, L.flat, c);
      f(0, l, 0, 0.52, 0.03, Gn);
      f(0, l, 0.52, 0.76, 0.03, W);
      f(0, l, 1.08, 1.12, 0.025, O);
      f(0, l, 1.55, 1.6, 0.03, O);
      for (const u of [0, l * 0.34, l * 0.68, l - 0.06]) {
        f(u, u + 0.06, 0.76, 1.1, 0.03, W);
        f(u, u + 0.06, 1.1, 1.6, 0.03, O);
      }
      m.fine(() => {
        const n = 16,
          g = l / n;
        for (let i = 0; i < n; i++)
          for (const [y0, y1, c] of [
            [0.76, 1.1, W],
            [1.1, 1.57, O],
          ]) {
            m.pole([-s * i * g, y0, 0], [-s * (i + 1) * g, y1, 0], 0.011, L.flat, c, 3);
            m.pole([-s * (i + 1) * g, y0, 0], [-s * i * g, y1, 0], 0.011, L.flat, c, 3);
          }
        for (let i = 0; i < 7; i++) {
          const t = (i * Math.PI) / 12;
          m.pole([-s * l, 1.6, 0], [-s * (l - Math.cos(t) * 0.62), 1.6 + Math.sin(t) * 0.36, 0], 0.012, L.flat, W, 3);
        }
      });
    });
  }
  // the arch
  const r0 = 3.05,
    h = 0.46,
    cy = 4.18 - r0,
    am = Math.asin(X / r0),
    n = 18,
    at = (i, r) => [Math.sin(-am + (2 * am * i) / n) * r, cy + Math.cos(-am + (2 * am * i) / n) * r];
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i, r0), at(i + 1, r0), at(i + 1, r0 + h), at(i, r0 + h)],
      v = (p, z) => [p[0], p[1], d + z];
    S.quad('scharch', [v(a, 0.05), v(b, 0.05), v(c, 0.05), v(e, 0.05)], i / n, (i + 1) / n, m);
    m.quad(v(b, -0.05), v(a, -0.05), v(e, -0.05), v(c, -0.05), L.flat, W, 0.9);
    for (const [p, q] of [
      [a, b],
      [e, c],
    ])
      m.pole(v(p, 0), v(q, 0), 0.055, L.flat, T_, 6);
  }
};
const office = (m, b, r, S, c) => {
  const w = b.w / 2,
    d = b.d / 2,
    p = 0.5,
    h = p + 3.2,
    oz = d - 2.1;
  m.box(-w, w, 0, p, -d, d, L.concrete, [235, 228, 214], { lt: L.floor, ao0: 0.6 });
  m.box(-1.1, 1.1, 0, p * 0.5, d, d + 0.35, L.concrete, CEM);
  const xs = [-w * 0.6, w * 0.6];
  m.wall(-w, w, p, h, oz, L.plaster, c.wall, [hole(0, p, 1.3, 2.2), ...xs.map(x => hole(x, p + 0.95, 1.4, 1.25))], {
    band: p + 0.85,
    bt: c.band,
    bl: L.plaster,
    eave: 0.4,
    shade: 0.9,
  });
  doorAt(m, 0, p, 1.3, 2.2, oz, r, { wall: c.wall, col: c.col, open: true });
  xs.forEach(x => windowAt(m, x, p + 0.95, 1.4, 1.25, oz, r, { wall: c.wall, col: c.col, shade: false }));
  const hz = (oz + d) / 2;
  for (const s of [1, -1])
    m.sub(s * w, 0, (oz - d) / 2, (s * Math.PI) / 2, () => m.wall(-hz, hz, 0, h, 0, L.plaster, c.wall, [], { band: p + 0.85, bt: c.band, bl: L.plaster }));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.plaster, c.wall));
  m.box(-w - 0.3, w + 0.3, h, h + 0.16, -d - 0.2, d + 0.3, L.concrete, [250, 246, 238], { ao0: 0.85 });
  m.box(-w - 0.32, w + 0.32, h - 0.04, h + 0.2, d + 0.3, d + 0.33, L.plaster, c.band, { skip: 'b' });
  for (const x of [-w + 0.25, -1.6, 1.6, w - 0.25]) pillar(m, x, d - 0.25, p, h, [250, 248, 240], c.band, true);
  const sw = Math.min(w * 1.5, 5),
    sh = sw * (c.ar || 0.25);
  m.box(-sw / 2 - 0.12, sw / 2 + 0.12, h + 0.16, h + 0.3 + sh, d + 0.02, d + 0.14, L.plaster, c.wall);
  S(c.sign, 0, h + 0.22 + sh / 2, d + 0.16, sw, sh, m);
  parapet(m, -w - 0.1, w + 0.1, -d - 0.05, d, h + 0.16, 0.5, c.wall, c.band, r);
  tankOn(m, w * 0.5, h + 0.16, -d * 0.4, r);
};
// wall top with little battlements, as on many houses here
const crown = (m, x0, x1, z, y, t, cap, n) => {
  m.box(x0, x1, y, y + 0.62, z - 0.12, z, L.plaster, t, { ao0: 0.85 });
  m.box(x0, x1, y + 0.62, y + 0.7, z - 0.15, z + 0.04, L.plaster, cap);
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.2 + ((x1 - x0 - 0.4) * i) / n;
    m.box(x - 0.17, x + 0.17, y + 0.7, y + 1.05, z - 0.13, z, L.plaster, t);
    m.box(x - 0.23, x + 0.23, y + 1.05, y + 1.13, z - 0.17, z + 0.05, L.plaster, cap);
    if (i < n) {
      const g = x + (x1 - x0 - 0.4) / n / 2;
      m.box(g - 0.1, g + 0.1, y + 0.16, y + 0.46, z, z + 0.012, L.plaster, cap, { skip: 'b' });
    }
  }
};
// screen of pierced cement blocks: every hole is a six-sided opening with real depth
const jali = (m, x0, x1, y0, y1, z, t) => {
  const nx = Math.max(1, Math.round((x1 - x0) / 0.24)),
    ny = Math.round((y1 - y0) / 0.21),
    w = (x1 - x0) / nx,
    h = (y1 - y0) / ny,
    side = t.map(v => v * 0.72);
  m.quad([x0, y0, z - 0.16], [x1, y0, z - 0.16], [x1, y1, z - 0.16], [x0, y1, z - 0.16], L.flat, [44, 36, 36], 0.8);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const x = x0 + (i + 0.5) * w,
        y = y0 + (j + 0.5) * h,
        H = [
          [0.45, 0],
          [0.24, 0.42],
          [-0.24, 0.42],
          [-0.45, 0],
          [-0.24, -0.42],
          [0.24, -0.42],
        ].map(([a, b]) => [x + a * w, y + b * h]),
        O = [
          [0.5, 0],
          [0.5, 0.5],
          [-0.5, 0.5],
          [-0.5, 0],
          [-0.5, -0.5],
          [0.5, -0.5],
        ].map(([a, b]) => [x + a * w, y + b * h]);
      for (let k = 0; k < 6; k++) {
        const n = (k + 1) % 6;
        m.quad([...O[k], z], [...O[n], z], [...H[n], z], [...H[k], z], L.flat, t, 0.95);
        m.quad([...H[k], z], [...H[n], z], [...H[n], z - 0.09], [...H[k], z - 0.09], L.flat, side, k < 3 ? 0.55 : 0.9);
      }
    }
};
const sack = (m, x, z, s, t) =>
  m.lathe(
    [
      [0.2 * s, 0],
      [0.27 * s, 0.12 * s],
      [0.27 * s, 0.42 * s],
      [0.2 * s, 0.58 * s],
      [0.06 * s, 0.64 * s],
      [0.11 * s, 0.72 * s],
      [0, 0.73 * s],
    ],
    x,
    z,
    9,
    L.lipan,
    t,
    { ao: h => 0.6 + 0.4 * Math.min(h / 0.3, 1) },
  );
const gableEnds = (m, w, d, e, k, l, t) => {
  for (const s of [1, -1])
    m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
      m.wall(-d, d, 0, e, 0, l, t);
      m.tri([-d, e, 0], [d, e, 0], [0, k, 0], l, t, 0.95);
    });
};
T.vijay = (m, b, r, S) => {
  // Vijay store, from a Street View picture: pink, two storeys, screens of pierced blocks above, tin roof,
  // open shop on the left with teal doors, painted name board, teal shutter of the cattle-feed shop on the right
  const w = b.w / 2,
    d = b.d / 2,
    P = [246, 190, 180],
    Q = [255, 214, 178],
    T_ = [72, 158, 156],
    W = [240, 238, 232],
    X = [220, 158, 148],
    f = 3.25,
    zu = d + 0.45,
    top = 7.15,
    a = -4.7,
    c = -1.75,
    zi = d - 3;
  // ground floor
  m.box(-w, w, 0, 0.14, -d, d + 0.1, L.concrete, CEM, { ao0: 0.6 });
  m.wall(-w, w, 0, f, d, L.oldplaster, Q, [hole((a + c) / 2, 0.14, c - a, 2.95), hole(4, 0.14, 1.7, 2.2)], {
    eave: 0.35,
    band: 0.7,
    bl: L.oldplaster,
    bt: [236, 206, 184],
  });
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.wall(-d, d, 0, top, 0, L.oldplaster, P));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, top, 0, L.oldplaster, Q));
  // inside of the shop
  const y1 = 3.09;
  m.quad([a, 0.14, zi], [c, 0.14, zi], [c, y1, zi], [a, y1, zi], L.plaster, [168, 140, 112], 0.5);
  m.quad([a, 0.14, d], [a, 0.14, zi], [a, y1, zi], [a, y1, d], L.plaster, [168, 140, 112], 0.45);
  m.quad([c, 0.14, zi], [c, 0.14, d], [c, y1, d], [c, y1, zi], L.plaster, [168, 140, 112], 0.45);
  m.quad([a, y1, zi], [c, y1, zi], [c, y1, d], [a, y1, d], L.plaster, [150, 130, 110], 0.4);
  m.quad([a, 0.15, d], [c, 0.15, d], [c, 0.15, zi], [a, 0.15, zi], L.floor, [206, 190, 170], 0.6);
  m.box(a + 0.15, c - 0.95, 0.14, 1.05, d - 1.25, d - 0.7, L.planks, [176, 122, 76], { lt: L.glass });
  m.box((a + c) / 2 - 0.5, (a + c) / 2 + 0.5, y1 - 0.12, y1 - 0.08, d - 1.6, d - 1.55, L.lamp, [255, 240, 214]);
  for (let q = 0; q < 5; q++) {
    const y = 0.5 + q * 0.5;
    m.box(a + 0.05, c - 0.05, y, y + 0.03, zi + 0.02, zi + 0.4, L.planks, WOOD);
    for (let x = a + 0.1; x < c - 0.25; x += 0.23)
      m.box(x, x + 0.17, y + 0.03, y + 0.17 + r() * 0.24, zi + 0.08, zi + 0.32, L.flat, pick(r, CLOTH), { ao0: 0.5, ao1: 0.75, skip: 'bu' });
  }
  // packets hanging in strips at both sides of the opening, and in a bunch by the right door
  m.fine(() => {
    const strip = (x, y, z, n, u) => {
      for (let i = 0; i < n; i++) {
        const t = pick(r, [
            [214, 58, 48],
            [236, 186, 48],
            [62, 142, 96],
            [232, 228, 222],
            [206, 88, 140],
            [58, 104, 176],
            [228, 128, 44],
          ]),
          k = (r() - 0.5) * 0.03;
        m.box(x - u, x + u, y - i * 0.16 - 0.14, y - i * 0.16, z + k, z + k + 0.045, L.flat, t);
      }
    };
    for (let i = 0; i < 4; i++) strip(a + 0.12 + i * 0.2, 2.5 - (i % 2) * 0.12, d - 0.02 - i * 0.05, 9 - i, 0.075);
    for (let i = 0; i < 11; i++) strip(a + 0.95 + i * 0.17, 3.0, d - 0.15 - (i % 2) * 0.1, 2 + (i % 3), 0.07);
    for (let i = 0; i < 9; i++) {
      const g = (i / 9) * 6.283;
      strip(c + 0.02 + Math.cos(g) * 0.3, 2.45 - (i % 3) * 0.16, d + 0.42 + Math.sin(g) * 0.24, 10 - (i % 3), 0.085);
    }
    m.pole([c + 0.02, 3.1, d], [c + 0.02, 2.4, d + 0.42], 0.015, L.flat, IRON, 4);
  });
  sack(m, c - 0.35, d + 0.42, 1.15, [214, 180, 140]);
  sack(m, c + 0.32, d + 0.62, 1.0, [206, 168, 122]);
  sack(m, a + 0.55, d + 0.35, 0.95, [226, 206, 170]);
  // teal door leaves, solid below and grilled above
  const leaf = (x, ry, n) =>
    m.sub(x, 0.14, d + 0.02, ry, () => {
      m.box(0, n, 0, 1.95, -0.02, 0.02, L.metal, T_, { ao0: 0.7 });
      for (const y of [1.93, 2.9]) m.box(0, n, y, y + 0.05, -0.025, 0.025, L.flat, T_);
      pickets(m, 0.02, n - 0.02, 1.95, 2.95, 0, [222, 224, 222], 0.12, 0.014);
      m.box(0.12, n - 0.12, 0.9, 1.4, 0.02, 0.03, L.flat, [236, 206, 206], { skip: 'b' });
    });
  leaf(a - 1.12, -0.12, 1.08);
  leaf(c, -0.32, 0.72);
  m.box(-0.35, 0.8, 2.62, 2.92, d, d + 0.03, L.flat, [206, 108, 96], { skip: 'b' });
  m.box(1.05, 1.75, 2.5, 3.02, d, d + 0.14, L.metal, [214, 96, 78]);
  m.box(1.12, 1.38, 2.58, 2.94, d + 0.14, d + 0.155, L.flat, W, { skip: 'b' });
  m.box(1.45, 1.68, 2.58, 2.94, d + 0.14, d + 0.155, L.flat, W, { skip: 'b' });
  S('vjp', 1.05, 1.78, d + 0.03, 3.7, 1.1, m);
  shutter(m, 3.15, 4.85, 0.14, 2.32, d - 0.02, [84, 162, 158]);
  S('vjs', 4, 2.72, d + 0.05, 1.95, 0.28, m);
  // upper floor stands out over the street
  m.box(-w, w + 0.4, f, f + 0.12, d - 0.1, zu, L.concrete, X, { ao0: 0.6 });
  m.box(-w, w + 0.4, f - 0.16, f, d - 0.1, zu, L.plaster, X, { ao0: 0.6 });
  m.box(1.95, w + 0.4, f + 0.12, 4.42, zu - 0.12, zu, L.plaster, P);
  for (let x = 2.1; x < w + 0.3; x += 0.32) m.box(x, x + 0.05, f + 0.16, 4.38, zu, zu + 0.02, L.plaster, X, { skip: 'b' });
  const J = [
    [-5.65, -3.75],
    [-3.4, -1.6],
    [-1.28, -0.82],
    [-0.5, 0.58],
    [0.86, 1.72],
  ];
  m.wall(
    -w,
    1.95,
    f + 0.12,
    top,
    zu,
    L.plaster,
    P,
    J.map(([p, q]) => ({ x0: p, x1: q, y0: 4.25, y1: 6.25 })),
  );
  for (const [p, q] of J) jali(m, p, q, 4.25, 6.25, zu, [238, 196, 186]);
  for (const s of [-1, 1]) {
    const x = s < 0 ? -w : w + 0.4;
    m.sub(x, 0, d + 0.17, (s * Math.PI) / 2, () => m.wall(-0.28, 0.28, f, s < 0 ? top : 4.42, 0, L.plaster, P));
  }
  m.box(-w - 0.1, 1.95, 6.5, 6.62, zu - 0.05, zu + 0.16, L.plaster, X);
  m.box(-w - 0.05, 1.95, 3.86, 3.94, zu, zu + 0.05, L.plaster, X, { skip: 'b' });
  m.fine(() => {
    for (let x = -w + 0.25; x < 1.8; x += 0.5) {
      m.lathe(
        [
          [0.13, 6.72],
          [0.13, 6.74],
          [0, 6.76],
        ],
        x,
        zu + 0.01,
        8,
        L.plaster,
        X,
      );
      m.box(x - 0.17, x + 0.17, 6.7, 6.98, zu, zu + 0.018, L.plaster, [236, 192, 186], { skip: 'b' });
    }
  });
  // open veranda on the right, closed with an iron grille
  m.box(1.95, 2.1, 4.42, top, d - 0.1, zu, L.plaster, P);
  m.box(w + 0.25, w + 0.4, 4.42, 6.45, d - 0.1, zu, L.flat, [92, 76, 72]);
  m.quad([2.1, 4.42, d - 1.5], [w + 0.3, 4.42, d - 1.5], [w + 0.3, top, d - 1.5], [2.1, top, d - 1.5], L.plaster, [196, 158, 150], 0.5);
  m.quad([2.1, 4.42, zu], [2.1, 4.42, d - 1.5], [2.1, top, d - 1.5], [2.1, top, zu], L.plaster, P, 0.55);
  m.quad([w + 0.24, 4.42, d - 1.5], [w + 0.24, 4.42, zu], [w + 0.24, top, zu], [w + 0.24, top, d - 1.5], L.plaster, P, 0.5);
  m.box(w - 0.02, w + 0.4, f, top, d - 1.5, d - 0.05, L.plaster, P);
  m.box(1.95, w + 0.4, 6.4, 6.52, zu - 0.08, zu, L.flat, [92, 76, 72]);
  m.box(2.1, w + 0.3, 6.52, 7.05, zu - 0.06, zu - 0.02, L.tin, [150, 140, 134]);
  const B0 = [108, 118, 104];
  m.fine(() => {
    const n = 15,
      x0 = 2.1,
      x1 = w + 0.25,
      k = (x1 - x0) / n;
    for (let i = 0; i < n; i++)
      for (const [p, q] of [
        [4.42, 5.41],
        [5.41, 6.4],
      ]) {
        m.pole([x0 + i * k, p, zu - 0.05], [x0 + (i + 1) * k, q, zu - 0.05], 0.011, L.flat, B0, 3);
        m.pole([x0 + (i + 1) * k, p, zu - 0.05], [x0 + i * k, q, zu - 0.05], 0.011, L.flat, B0, 3);
      }
  });
  for (const x of [2.12, 3.45, 4.75, w + 0.2])
    m.box(x - 0.03, x + 0.03, 4.42, 6.4, zu - 0.08, zu - 0.02, L.flat, x > 3 && x < 5 ? [186, 176, 130] : [98, 88, 82]);
  m.box(2.1, w + 0.25, 5.38, 5.44, zu - 0.08, zu - 0.02, L.flat, [98, 88, 82]);
  m.box(2.35, 2.75, 4.95, 5.2, zu - 0.02, zu + 0.05, L.flat, W);
  // the boards
  S('vjk', 4.75, 3.98, zu + 0.09, 3.25, 0.69, m);
  m.box(3.1, 6.4, 3.62, 4.34, zu + 0.02, zu + 0.08, L.flat, [120, 120, 122], { skip: 'f' });
  const g = 0.13,
    R = (x, y, z) => [-3.35 + x * Math.cos(g) + y * Math.sin(g), 4.02 - x * Math.sin(g) + y * Math.cos(g), z];
  S.quad('phone', [R(-1.45, -0.6, zu + 0.2), R(1.45, -0.6, zu + 0.2), R(1.45, 0.6, zu + 0.32), R(-1.45, 0.6, zu + 0.32)], 0, 1, m);
  m.quad(R(1.45, -0.6, zu + 0.17), R(-1.45, -0.6, zu + 0.17), R(-1.45, 0.6, zu + 0.29), R(1.45, 0.6, zu + 0.29), L.flat, [120, 120, 122], 0.8);
  // tin roof falling to the back, held down with stones; dishes and pigeons
  const yr = z => top + 0.1 + ((zu + 0.4 - z) / (b.d + 1.2)) * 0.85;
  m.quad(
    [-w - 0.35, yr(zu + 0.4), zu + 0.4],
    [w + 0.75, yr(zu + 0.4), zu + 0.4],
    [w + 0.75, yr(-d - 0.3), -d - 0.3],
    [-w - 0.35, yr(-d - 0.3), -d - 0.3],
    L.tin,
    [214, 208, 202],
    1,
  );
  m.quad(
    [w + 0.75, yr(zu + 0.4) - 0.04, zu + 0.4],
    [-w - 0.35, yr(zu + 0.4) - 0.04, zu + 0.4],
    [-w - 0.35, yr(-d - 0.3) - 0.04, -d - 0.3],
    [w + 0.75, yr(-d - 0.3) - 0.04, -d - 0.3],
    L.tin,
    [190, 184, 178],
    0.7,
  );
  m.fine(() => {
    for (let x = -w - 0.33; x < w + 0.7; x += 0.15)
      m.box(x, x + 0.075, yr(zu + 0.4) - 0.05, yr(zu + 0.4) + 0.025, zu + 0.38, zu + 0.41, L.flat, [186, 182, 178]); // wavy edge
  });
  for (const s of [-1, 1])
    m.sub(s < 0 ? -w : w, 0, 0, (s * Math.PI) / 2, () => {
      const a = s < 0 ? -d : -d,
        e = s < 0 ? yr(-d) : yr(d),
        k = s < 0 ? yr(d) : yr(-d);
      m.quad([a, top - 0.05, 0], [d, top - 0.05, 0], [d, k - 0.05, 0], [a, e - 0.05, 0], L.oldplaster, P);
    });
  for (const [x, z, k] of [
    [-4.6, 2.4, 0.5],
    [3.4, 2.2, 0.9],
    [5, 2.6, 0.5],
    [-1, -0.5, 0.4],
    [1.5, 0.8, 0.3],
  ])
    m.box(x - k, x + k, yr(z), yr(z) + 0.26, z - 0.12, z + 0.12, L.brick, [220, 200, 180]);
  const plate = (x, y, z, ry) =>
    m.sub(x, y, z, ry, () => {
      m.pole([0, -0.55, -0.1], [0, 0, 0], 0.025, L.flat, IRON, 5);
      const n = 16,
        at = (k, q, u) => [Math.cos((k / n) * 6.2832) * q, Math.sin((k / n) * 6.2832) * q * 1.06, u];
      for (let k = 0; k < n; k++)
        for (const [q0, u0, q1, u1] of [
          [0.01, 0, 0.24, 0.04],
          [0.24, 0.04, 0.45, 0.15],
        ]) {
          m.quad(at(k, q0, u0), at(k, q1, u1), at(k + 1, q1, u1), at(k + 1, q0, u0), L.flat, [246, 208, 194], 0.95);
          m.quad(at(k + 1, q0, u0 - 0.01), at(k + 1, q1, u1 - 0.01), at(k, q1, u1 - 0.01), at(k, q0, u0 - 0.01), L.flat, [190, 160, 150], 0.7);
        }
      m.pole([0, -0.4, 0.13], [0, -0.05, 0.55], 0.014, L.flat, IRON, 4);
      m.box(-0.04, 0.04, -0.08, 0.04, 0.5, 0.6, L.flat, IRON);
    });
  plate(4.1, 5.55, zu + 0.12, 0.35);
  plate(6.35, 5.25, zu + 0.12, 0.6);
  m.fine(() => {
    for (const x of [-3.4, -1.1, -0.8, 1.3, 2.6, 5.8])
      m.sub(x, yr(zu + 0.3), zu + 0.3, r() * 3, () => {
        m.lathe(
          [
            [0, 0.02],
            [0.05, 0.05],
            [0.055, 0.1],
            [0.03, 0.15],
            [0, 0.17],
          ],
          0,
          0,
          6,
          L.flat,
          [112, 116, 124],
        );
        m.box(-0.02, 0.02, 0.13, 0.2, 0.02, 0.07, L.flat, [70, 84, 86]);
        m.box(-0.03, 0.03, 0.04, 0.07, -0.16, -0.02, L.flat, [92, 96, 104]);
      });
  });
  // left corner: pipe and the bricks by the wall
  m.pole([-w + 0.12, 0.1, d + 0.06], [-w + 0.12, 3.2, d + 0.06], 0.04, L.flat, [206, 196, 188], 6);
};
T.dairy = (m, b, r, S) => {
  // milk dairy, from Street View: tall pale-pink house with brown posts, dark folding gate and steps on the left,
  // cash machine and feed-store shutters, a balcony with the board, forecourt in paving blocks
  const w = b.w / 2,
    d = b.d / 2,
    P = [255, 214, 198],
    Br = [176, 92, 70],
    Dk = [46, 48, 54],
    p = 0.85,
    f1 = 4.35,
    f2 = 8.0,
    zf = d - 2.6,
    zb = d - 1.1;
  m.box(-w, w, 0, p, -d, d - 0.9, L.stone, [222, 216, 210], { ao0: 0.6, lt: L.floor, tt: [226, 216, 206] });
  for (let i = 0; i < 5; i++) m.box(-w + 0.2, -w + 5, 0, p - (i + 1) * (p / 6), d - 0.9, d - 0.6 + i * 0.3, L.concrete, [214, 206, 198], { ao0: 0.65 });
  const g = [
    { x0: -w + 0.5, x1: -w + 4.5, y0: p, y1: p + 2.9 },
    { x0: -w + 5.2, x1: -w + 6.5, y0: p, y1: p + 2.65 },
    { x0: -w + 7.5, x1: w - 0.7, y0: p, y1: p + 2.9 },
  ];
  m.wall(-w, w, p, f1, zf, L.plaster, P, g, { eave: 0.4, shade: 0.9 });
  m.quad([g[0].x0, p, zf - 0.7], [g[0].x1, p, zf - 0.7], [g[0].x1, p + 2.9, zf - 0.7], [g[0].x0, p + 2.9, zf - 0.7], L.flat, [34, 32, 34], 0.7);
  pickets(m, g[0].x0, g[0].x1, p, p + 2.9, zf - 0.06, Dk, 0.16, 0.02);
  m.fine(() => {
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 4; j++) {
        const x = g[0].x0 + i * 0.33,
          y = p + 0.1 + j * 0.7;
        m.pole([x, y, zf - 0.05], [x + 0.33, y + 0.35, zf - 0.05], 0.012, L.flat, Dk, 3);
        m.pole([x + 0.33, y + 0.35, zf - 0.05], [x, y + 0.7, zf - 0.05], 0.012, L.flat, Dk, 3);
      }
  });
  for (const o of g.slice(1)) shutter(m, o.x0, o.x1, o.y0, o.y1 - 0.2, zf, [170, 84, 62]);
  S('atm', (g[1].x0 + g[1].x1) / 2, p + 2.95, zf + 0.05, 1.3, 0.38, m);
  S('godown', (g[2].x0 + g[2].x1) / 2, p + 3.15, zf + 0.05, 3, 0.38, m);
  // rust railing along the platform
  const Rt = [168, 84, 58];
  for (const y of [0.45, 0.85]) m.pole([-w + 5.2, p + y, d - 1], [w - 0.1, p + y, d - 1], 0.028, L.flat, Rt, 5);
  for (let i = 0; i <= 6; i++) m.pole([-w + 5.2 + ((b.w - 5.3) * i) / 6, p, d - 1], [-w + 5.2 + ((b.w - 5.3) * i) / 6, p + 0.88, d - 1], 0.028, L.flat, Rt, 5);
  // upper floor behind the balcony
  const u = [
    { x0: -w + 0.8, x1: -w + 6, y0: f1 + 1.1, y1: f1 + 3 },
    { x0: -w + 7.1, x1: -w + 8.3, y0: f1 + 1.2, y1: f1 + 2.6 },
    { x0: -w + 9.8, x1: -w + 11.4, y0: f1 + 1.2, y1: f1 + 2.6 },
  ];
  m.wall(-w, w, f1, f2, zf, L.plaster, P, u, { eave: 0.4, shade: 0.88 });
  u.forEach((o, i) => {
    if (i) return windowAt(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zf, r, { wall: P, col: [96, 70, 60], shade: false });
    m.quad([o.x0, o.y0, zf - 0.1], [o.x1, o.y0, zf - 0.1], [o.x1, o.y1, zf - 0.1], [o.x0, o.y1, zf - 0.1], L.glass, [0, 0, 0]);
    for (let k = 0; k <= 4; k++)
      m.box(o.x0 + ((o.x1 - o.x0) * k) / 4 - 0.03, o.x0 + ((o.x1 - o.x0) * k) / 4 + 0.03, o.y0, o.y1, zf - 0.09, zf - 0.03, L.flat, [120, 118, 116]);
  });
  const hz = (zf + d) / 2;
  for (const s of [1, -1])
    m.sub(s * w, 0, (zf - d) / 2, (s * Math.PI) / 2, () => {
      const k = s > 0 ? [hole(0.6, 1.8, 1.1, 1.3), hole(0.6, f1 + 1.1, 1.1, 1.3)] : [];
      m.wall(-hz, hz, 0, f2, 0, L.plaster, P, k);
      k.forEach(o => windowAt(m, (o.x0 + o.x1) / 2, o.y0, 1.1, 1.3, 0, r, { wall: P, col: [96, 70, 60], shade: false }));
    });
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, f2, 0, L.plaster, P));
  // balcony and roof edge alike: a wall with brown posts, capped heads and little slots
  const edge = (y, h) => {
    m.box(-w - 0.1, w + 0.1, y - 0.14, y, zf - 0.1, zb, L.concrete, [236, 214, 206], { ao0: 0.6 });
    m.box(-w - 0.1, w + 0.1, y, y + h, zb - 0.14, zb, L.plaster, P);
    m.box(-w - 0.13, w + 0.13, y + h, y + h + 0.07, zb - 0.2, zb + 0.05, L.plaster, Br);
    m.box(-w - 0.12, w + 0.12, y - 0.02, y + 0.07, zb, zb + 0.04, L.plaster, Br, { skip: 'b' });
    for (const k of [0, 0.3, 0.72, 1]) {
      const x = -w - 0.02 + (b.w + 0.04) * k;
      m.box(x - 0.14, x + 0.14, y, y + h + 0.34, zb - 0.18, zb + 0.06, L.plaster, Br);
      m.box(x - 0.2, x + 0.2, y + h + 0.34, y + h + 0.43, zb - 0.24, zb + 0.12, L.plaster, P);
    }
    for (const k of [0.1, 0.2, 0.81, 0.91])
      m.box(-w + b.w * k - 0.11, -w + b.w * k + 0.11, y + h * 0.35, y + h * 0.82, zb, zb + 0.015, L.flat, [70, 60, 62], { skip: 'b' });
    for (const s of [-1, 1])
      m.sub(s * (w + 0.1), y, (zf + zb) / 2 - 0.1, (s * Math.PI) / 2, () => m.box(-(zb - zf) / 2, (zb - zf) / 2, 0, h, -0.12, 0, L.plaster, P));
  };
  edge(f1, 1.15);
  edge(f2, 1.15);
  S('dairy', -w + b.w * 0.51, f1 + 0.6, zb + 0.03, 4.7, 0.95, m);
  m.box(-w - 0.05, w + 0.05, f2 - 0.02, f2 + 0.1, -d, zf, L.concrete, [226, 214, 204]);
  for (const s of [-1, 1]) m.box(s * w - 0.1, s * w + 0.1, f2, f2 + 1.15, -d, zb - 0.1, L.plaster, P);
  m.box(-w, w, f2, f2 + 1.15, -d, -d + 0.14, L.plaster, P);
  m.box(-w, w, 0, 0.05, d + 0.8, d + 3.4, L.pavers, [226, 196, 182]);
  for (let i = 0; i < 7; i++)
    m.lathe(
      [
        [0.16, 0],
        [0.175, 0.06],
        [0.175, 0.42],
        [0.1, 0.54],
        [0.12, 0.62],
        [0.12, 0.67],
        [0, 0.68],
      ],
      -w + 5.7 + (i % 4) * 0.45,
      d + 1.1 + ((i / 4) | 0) * 0.45,
      12,
      L.flat,
      [196, 200, 204],
    );
};
T.genset = (m, b) => {
  // tin shelter beside the dairy: rust railings, an old white trough-like tank and an orange generator
  const w = b.w / 2,
    d = b.d / 2,
    R = [178, 92, 58];
  m.box(-w, w, 0, 0.45, -d, d, L.concrete, [226, 206, 188], { ao0: 0.6 });
  for (const x of [-w + 0.1, 0, w - 0.1]) for (const z of [-d + 0.1, d - 0.1]) m.box(x - 0.05, x + 0.05, 0.45, 3.3, z - 0.05, z + 0.05, L.flat, R);
  for (const z of [d - 0.1, -d + 0.1]) {
    for (const y of [2.95, 3.3]) m.box(-w, w, y, y + 0.07, z - 0.035, z + 0.035, L.flat, R);
    m.fine(() => {
      for (let i = 0; i < 12; i++)
        m.pole([-w + (b.w * i) / 12, i % 2 ? 2.98 : 3.33, z], [-w + (b.w * (i + 1)) / 12, i % 2 ? 3.33 : 2.98, z], 0.018, L.flat, R, 3);
    });
  }
  m.quad([-w - 0.4, 3.4, d + 0.4], [w + 0.4, 3.4, d + 0.4], [w + 0.4, 3.95, 0], [-w - 0.4, 3.95, 0], L.tin, [172, 168, 164], 1);
  m.quad([w + 0.4, 3.4, -d - 0.4], [-w - 0.4, 3.4, -d - 0.4], [-w - 0.4, 3.95, 0], [w + 0.4, 3.95, 0], L.tin, [172, 168, 164], 1);
  m.quad([w + 0.4, 3.36, d + 0.4], [-w - 0.4, 3.36, d + 0.4], [-w - 0.4, 3.9, 0], [w + 0.4, 3.9, 0], L.tin, [110, 106, 104], 0.5);
  m.quad([-w - 0.4, 3.36, -d - 0.4], [w + 0.4, 3.36, -d - 0.4], [w + 0.4, 3.9, 0], [-w - 0.4, 3.9, 0], L.tin, [110, 106, 104], 0.5);
  const rail = (n, f) =>
    f(() => {
      for (const y of [0.6, 1.45]) m.box(-n, n, y, y + 0.05, -0.02, 0.02, L.flat, R);
      pickets(m, -n, n, 0.45, 1.6, 0, R, 0.17, 0.018);
    });
  rail(w, f => m.sub(0, 0, d - 0.1, 0, f));
  rail(d, f => m.sub(-w + 0.1, 0, 0, -Math.PI / 2, f));
  rail(d, f => m.sub(w - 0.1, 0, 0, Math.PI / 2, f));
  m.box(-w + 0.8, -0.2, 0.45, 1.75, -1, 1.2, L.oldplaster, [250, 240, 232]);
  for (let i = 0; i < 6; i++) m.box(-w + 0.8 + i * 0.48, -w + 1.05 + i * 0.48, 1.75, 1.92, 0.95, 1.2, L.oldplaster, [250, 240, 232]);
  m.box(0.6, w - 0.7, 0.55, 2.1, -1.4, 0.2, L.metal, [232, 122, 36]);
  for (let i = 0; i < 3; i++) m.box(0.75 + i * 0.75, 1.3 + i * 0.75, 0.9, 1.7, 0.2, 0.22, L.flat, [70, 60, 56], { skip: 'b' });
};
T.purano = (m, b, r) => {
  // the old yellow building in front of the school: thick roof wall, weather stains, barred windows
  const w = b.w / 2,
    d = b.d / 2,
    Y = [250, 194, 96],
    P = [250, 184, 128],
    h = 2.95,
    q = [hole(-w * 0.56, 0.95, 2.5, 1.55), hole(0.35, 0.15, 1.25, 2.3), hole(w * 0.6, 1.05, 1.7, 1.4)];
  m.wall(-w, w, 0, h, d, L.oldplaster, Y, q, { eave: 0.4, band: 0.95, bl: L.oldplaster, bt: P });
  windowAt(m, -w * 0.56, 0.95, 2.5, 1.55, d, r, { wall: Y, col: [96, 70, 56], shade: false });
  windowAt(m, w * 0.6, 1.05, 1.7, 1.4, d, r, { wall: Y, col: [96, 70, 56], shade: false });
  doorAt(m, 0.35, 0.15, 1.25, 2.3, d, r, { wall: Y, col: [128, 146, 160], open: false });
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.wall(-d, d, 0, h, 0, L.oldplaster, Y));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.oldplaster, Y));
  m.box(-w - 0.4, w + 0.4, h, h + 0.13, -d - 0.2, d + 0.5, L.concrete, [214, 196, 170], { ao0: 0.6 });
  m.box(-w, w, h + 0.13, h + 1.35, -d, d, L.oldplaster, P, { lt: L.concrete, tt: CEM });
  m.box(-1.9, -0.75, 0.55, 1.45, d, d + 0.012, L.flat, [214, 230, 226], { skip: 'b' });
  m.box(-1.9, -0.75, 1.2, 1.45, d + 0.012, d + 0.018, L.flat, [74, 160, 160], { skip: 'b' });
  for (const [x, y, t] of [
    [1.35, 1.35, [232, 226, 210]],
    [1.8, 1.7, [216, 206, 190]],
    [4.9, 1.6, [222, 214, 200]],
  ])
    m.box(x, x + 0.42, y, y + 0.55, d, d + 0.01, L.flat, t, { skip: 'b' });
  m.box(-w, w, 0, 0.15, d, d + 0.5, L.concrete, [216, 196, 172], { ao0: 0.6 });
};
T.kutir = (m, b, r) => {
  // pink hut beside it, with a shade of loose sticks in front
  const w = b.w / 2,
    d = b.d / 2,
    P = [255, 178, 144],
    T_ = [78, 152, 160];
  m.wall(-w, w, 0, 2.3, 0, L.oldplaster, P, [hole(-0.2, 0.75, 1.9, 1.1)], { eave: 0.4 });
  m.quad([-1.15, 0.75, -0.3], [0.75, 0.75, -0.3], [0.75, 1.85, -0.3], [-1.15, 1.85, -0.3], L.flat, [60, 48, 44], 0.7);
  for (const x of [-1.5, 0.78]) m.box(x, x + 0.4, 0.72, 1.9, 0, 0.06, L.planks, T_, { rot: true });
  for (const s of [1, -1]) m.sub(s * w, 0, -d / 2, (s * Math.PI) / 2, () => m.wall(-d / 2, d / 2, 0, 2.3, 0, L.oldplaster, P));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, 2.3, 0, L.oldplaster, P));
  m.quad([-w - 0.2, 2.32, 0.5], [w + 0.2, 2.32, 0.5], [w + 0.2, 2.75, -d - 0.2], [-w - 0.2, 2.75, -d - 0.2], L.tin, [196, 176, 160], 1);
  m.quad([w + 0.2, 2.28, 0.5], [-w - 0.2, 2.28, 0.5], [-w - 0.2, 2.71, -d - 0.2], [w + 0.2, 2.71, -d - 0.2], L.tin, [120, 108, 100], 0.5);
  m.box(-w, w, 0, 0.12, 0, d - 0.3, L.concrete, [222, 200, 176], { ao0: 0.6 });
  for (const x of [-w + 0.1, w - 0.1]) m.box(x - 0.08, x + 0.08, 0, 2.15, d - 0.2, d - 0.04, L.concrete, [206, 192, 176], { ao0: 0.7 });
  for (const z of [0.55, d - 0.12]) m.pole([-w - 0.3, 2.18, z], [w + 0.3, 2.14, z], 0.045, L.planks, WOOD, 5);
  for (let i = 0; i < 46; i++) {
    const x = -w - 0.2 + r() * (b.w + 0.4),
      z = 0.3 + r() * 0.4;
    m.pole(
      [x, 2.24 + r() * 0.12, z],
      [x + (r() - 0.5) * 1.5, 2.2 + r() * 0.16, z + 1.1 + r() * 0.7],
      0.014 + r() * 0.012,
      L.planks,
      pick(r, [
        [206, 176, 132],
        [178, 146, 104],
        [226, 200, 156],
      ]),
      3,
    );
  }
};
T.school = (m, b, r, S) => {
  // the wall and gate from Vipul's photo; the two-storey pink and grey block from Street View
  const w = b.w / 2,
    d = b.d / 2,
    G = b.gate,
    P = [250, 200, 200],
    Gy = [168, 166, 168],
    Rd = [170, 44, 62],
    Mn = [138, 46, 56];
  for (const [a, c, e, f] of [
    [-w, d, G - 5.1, d],
    [G + 5.1, d, w, d],
    [w, d, w, -d],
    [w, -d, -w, -d],
    [-w, -d, -w, d],
  ])
    (c === -d && f === -d) || (a === -w && e === -w)
      ? wallRun(m, a, c, e, f, 1.45, L.brick, [255, 214, 196])
      : wallRun(m, a, c, e, f, 1.45, L.plaster, [244, 196, 184], { cap: [200, 122, 140], cl: L.plaster });
  m.sub(G, 0, 0, 0, () => schoolGate(m, d, S));
  // main block
  m.sub(-8, 0, 1.5, 0, () => {
    const X = 9,
      z = 4.5,
      f = 3.5,
      h = 7,
      bays = [-3.4, 1.4, 6.2],
      H_ = [];
    for (const y of [0.95, f + 0.95]) for (const x of bays) H_.push(hole(x, y, 1.5, 1.65));
    m.box(-X - 0.1, X + 0.1, 0, 0.4, -z, z + 0.3, L.concrete, CEM, { ao0: 0.6 });
    m.wall(-X, X, 0.4, h, z, L.plaster, Gy, [...H_, hole(-7.3, 1.0, 2.2, 1.6), hole(-7.3, f + 1.0, 2.2, 1.6)], { eave: 0.3 });
    for (const o of H_) {
      const x = (o.x0 + o.x1) / 2;
      windowAt(m, x, o.y0, 1.5, 1.65, z, r, { wall: Rd, col: [240, 240, 238], shade: false });
      for (const [p, q, k, l] of [
        [x - 1.1, x - 0.75, o.y0 - 0.45, o.y1 + 0.3],
        [x + 0.75, x + 1.1, o.y0 - 0.45, o.y1 + 0.3],
        [x - 0.75, x + 0.75, o.y0 - 0.45, o.y0],
        [x - 0.75, x + 0.75, o.y1, o.y1 + 0.3],
      ])
        m.box(p, q, k, l, z, z + 0.05, L.plaster, Rd, { skip: 'b' });
      m.box(x + 1.1, x + 2.2, o.y0 - 0.45, o.y1 + 0.3, z, z + 0.06, L.plaster, P, { skip: 'b' });
    }
    for (const y of [1.0, f + 1.0]) {
      m.quad([-8.4, y, z - 0.15], [-6.2, y, z - 0.15], [-6.2, y + 1.6, z - 0.15], [-8.4, y + 1.6, z - 0.15], L.flat, [52, 50, 54], 0.8);
      pickets(m, -8.4, -6.2, y, y + 1.6, z - 0.03, [214, 210, 208], 0.2, 0.03);
      for (const q of [0.4, 0.8, 1.2]) m.box(-8.4, -6.2, y + q, y + q + 0.05, z - 0.05, z - 0.01, L.flat, [214, 210, 208]);
    }
    for (const x of [-X, -5.9]) m.box(x, x + 0.3, 0.4, h, z, z + 0.14, L.plaster, P, { skip: 'b' });
    m.box(X - 0.2, X, 0.4, h, z, z + 0.14, L.plaster, P, { skip: 'b' });
    for (const [p, q] of [
      [f - 0.2, f + 0.45],
      [h - 0.75, h + 0.35],
    ])
      m.box(-X - 0.12, X + 0.12, p, q, z - 0.1, z + 0.2, L.plaster, P, { ao0: 0.8 });
    m.box(-X - 0.16, X + 0.16, h + 0.35, h + 0.45, z - 0.14, z + 0.26, L.plaster, Mn);
    for (const s of [1, -1])
      m.sub(s * X, 0, 0, (s * Math.PI) / 2, () => {
        const k = [hole(-1.2, 1.3, 1, 1.4), hole(-1.2, f + 1.1, 1, 1.4)];
        m.wall(-z, z, 0, h + 0.35, 0, L.plaster, [188, 178, 172], k);
        k.forEach(o => windowAt(m, -1.2, o.y0, 1, 1.4, 0, r, { wall: Gy, col: [120, 112, 110], shade: false }));
        m.pole([1.6, 0, 0.06], [1.6, h - 0.2, 0.06], 0.045, L.flat, [224, 218, 212], 6);
        m.box(-z - 0.1, z + 0.1, h + 0.35, h + 0.45, -0.1, 0.08, L.plaster, Mn);
      });
    m.sub(0, 0, -z, Math.PI, () => m.wall(-X, X, 0, h + 0.35, 0, L.plaster, [188, 178, 172]));
    m.box(-X, X, h, h + 0.1, -z, z, L.concrete, [226, 220, 212]);
  });
  // plain cream block at the back, with deep openings
  m.sub(-6, 0, -d + 5.2, 0, () => {
    const C = [255, 232, 204],
      q = [-6.6, -2.2, 2.2, 6.6].map(x => hole(x, 2.2, 1.9, 1.9));
    m.wall(-9, 9, 0, 5.2, 4, L.plaster, C, q);
    q.forEach(o => windowAt(m, (o.x0 + o.x1) / 2, o.y0, 1.9, 1.9, 4, r, { wall: C, col: [120, 96, 78], shade: false }));
    for (const s of [1, -1]) m.sub(s * 9, 0, 0, (s * Math.PI) / 2, () => m.wall(-4, 4, 0, 5.2, 0, L.plaster, C));
    m.sub(0, 0, -4, Math.PI, () => m.wall(-9, 9, 0, 5.2, 0, L.plaster, C));
    m.box(-9.1, 9.1, 5.2, 5.32, -4.1, 4.1, L.concrete, [240, 222, 200]);
  });
  // yard: flagpole, swings, slide
  m.pole([3.4, 0, 9], [3.4, 7.5, 9], 0.04, L.flat, [226, 226, 228], 6);
  m.lathe(
    [
      [1, 0],
      [1, 0.25],
      [0.6, 0.25],
      [0.6, 0.5],
      [0, 0.5],
    ],
    3.4,
    9,
    16,
    L.concrete,
    WHITE,
  );
  m.sub(14.6, 0, -11, 0.4, () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) m.pole([s * 1.7, 0, q * 0.8], [s * 1.7, 2.4, 0], 0.04, L.flat, [198, 52, 44]);
    m.pole([-1.7, 2.4, 0], [1.7, 2.4, 0], 0.04, L.flat, [198, 52, 44]);
    for (const x of [-0.8, 0.8]) {
      m.pole([x - 0.22, 2.4, 0], [x - 0.22, 0.5, 0.1], 0.01, L.flat, IRON, 3);
      m.pole([x + 0.22, 2.4, 0], [x + 0.22, 0.5, 0.1], 0.01, L.flat, IRON, 3);
      m.box(x - 0.26, x + 0.26, 0.46, 0.5, 0, 0.22, L.planks, [60, 110, 170]);
    }
  });
  m.sub(-6, 0, 13, 1.2, () => {
    m.pole([-0.35, 0, -1.6], [-0.35, 2.2, -1.2], 0.035, L.flat, [44, 98, 150]);
    m.pole([0.35, 0, -1.6], [0.35, 2.2, -1.2], 0.035, L.flat, [44, 98, 150]);
    for (let i = 1; i < 7; i++) m.pole([-0.35, i * 0.3, -1.6 + i * 0.055], [0.35, i * 0.3, -1.6 + i * 0.055], 0.02, L.flat, [226, 168, 44]);
    m.quad([-0.35, 0.25, 2.2], [0.35, 0.25, 2.2], [0.35, 2.1, -1.1], [-0.35, 2.1, -1.1], L.flat, [226, 168, 44]);
    m.quad([-0.35, 2.07, -1.1], [0.35, 2.07, -1.1], [0.35, 0.22, 2.2], [-0.35, 0.22, 2.2], L.flat, [200, 140, 30], 0.6);
  });
};
T.garage = (m, b, r) => {
  // two white shutters under a brown roof edge, then a dark gate between brick-tile posts and a pink house behind
  const w = b.w / 2,
    d = b.d / 2,
    Br = [186, 108, 98],
    K = [240, 184, 154],
    x = 0.4;
  m.box(-w, x, 0, 0.35, -d, d, L.concrete, [222, 206, 190], { ao0: 0.6 });
  m.wall(-w, x, 0.35, 3.1, d - 0.5, L.plaster, [226, 208, 196], [hole(-w * 0.76, 0.35, 2.6, 2.4), hole(-w * 0.27, 0.35, 2.6, 2.4)], { eave: 0.4 });
  for (const k of [0.76, 0.27]) shutter(m, -w * k - 1.3, -w * k + 1.3, 0.35, 2.55, d - 0.5, [232, 232, 230]);
  m.box(-w - 0.3, x + 0.2, 3.1, 3.25, -d - 0.1, d + 0.5, L.concrete, [196, 176, 166], { ao0: 0.6 });
  m.box(-w, x, 3.25, 3.75, d - 0.62, d - 0.5, L.plaster, Br);
  for (const s of [-1, 1]) m.sub(s < 0 ? -w : x, 0, -0.25, (s * Math.PI) / 2, () => m.wall(-d + 0.25, d - 0.25, 0, 3.7, 0, L.plaster, [232, 204, 190]));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-x, w, 0, 3.7, 0, L.plaster, [232, 204, 190]));
  for (const g of [1.5, 4.8]) {
    m.box(g - 0.3, g + 0.3, 0, 2.2, d - 0.5, d, L.sandstone, K, { ao0: 0.65, s: 0.6 });
    m.box(g - 0.36, g + 0.36, 2.2, 2.3, d - 0.56, d + 0.06, L.plaster, [196, 170, 158]);
  }
  for (const [p, q] of [
    [1.8, 3.13],
    [3.17, 4.5],
  ]) {
    m.box(p, q, 0.08, 1.95, d - 0.28, d - 0.22, L.metal, [62, 52, 56]);
    m.box((p + q) / 2 - 0.12, (p + q) / 2 + 0.12, 0.95, 1.2, d - 0.22, d - 0.2, L.flat, [196, 168, 96], { skip: 'b' });
  }
  m.box(x, 1.2, 0, 1.8, d - 0.4, d - 0.2, L.sandstone, K, { ao0: 0.65, s: 0.6 });
  m.box(5.1, w, 0, 1.7, d - 0.4, d - 0.2, L.oldplaster, [214, 192, 176], { ao0: 0.65 });
  m.box(x + 0.6, w - 0.3, 0, 3.4, -d, 0.2, L.plaster, [222, 130, 112], { ao0: 0.65 });
  m.box(x + 1.6, x + 2.8, 0.3, 2.4, 0.2, 0.23, L.flat, [80, 48, 44], { skip: 'b' });
  m.box(x + 0.4, w - 0.1, 3.4, 3.52, -d - 0.1, 0.5, L.concrete, [236, 214, 200]);
  crown(m, x + 0.5, w - 0.2, 0.45, 3.52, [240, 206, 192], Br, 6);
};
T.huti = (m, b, r, S) => {
  // small white hut by the street corner; the wall that faces up the street is painted red
  const w = b.w / 2,
    d = b.d / 2,
    W = [255, 246, 236],
    h = 2.75,
    q = [hole(-0.75, 1.15, 0.95, 1.05), hole(1.05, 0.2, 0.85, 1.95)];
  m.box(-w - 0.1, w + 0.1, 0, 0.2, -d - 0.1, d + 0.5, L.concrete, [206, 180, 154], { ao0: 0.6 });
  m.wall(-w, w, 0.2, h, d, L.oldplaster, W, q, { eave: 0.4 });
  windowAt(m, -0.75, 1.15, 0.95, 1.05, d, r, { wall: W, col: [150, 140, 130], shade: false });
  doorAt(m, 1.05, 0.2, 0.85, 1.95, d, r, { wall: W, col: [150, 168, 184], open: false });
  m.sub(w, 0, 0, Math.PI / 2, () => m.wall(-d, d, 0.2, h, 0, L.oldplaster, W));
  m.sub(-w, 0, 0, -Math.PI / 2, () => {
    m.wall(-d, d, 0.2, h, 0, L.plaster, b.red ? [206, 44, 44] : W);
    if (b.red) S('netw', 0, 1.7, 0.015, b.d - 0.3, 0.42, m);
  });
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0.2, h, 0, L.oldplaster, W));
  m.box(-w - 0.35, w + 0.35, h, h + 0.12, -d - 0.3, d + 0.45, L.concrete, [206, 200, 192], { ao0: 0.6 });
};
T.chai = (m, b, r, S) => {
  // long tiled house whose street wall carries a painted tea advert; the brand name is left out
  const w = b.w / 2,
    d = b.d / 2,
    W = [252, 230, 236],
    Pu = [142, 48, 128];
  m.box(-w - 0.05, w + 0.05, 0, 0.42, -d, d + 0.1, L.stone, [206, 170, 140], { ao0: 0.6 });
  m.wall(-w, w, 0.42, 3.05, d, L.plaster, W, [], { eave: 0.35 });
  S('chai', 0, 1.62, d + 0.02, b.w - 0.05, 2.36, m);
  m.box(-w, w, 0.42, 0.5, d, d + 0.03, L.plaster, Pu, { skip: 'b' });
  gableEnds(m, w, d, 3.05, 4.7, L.oldplaster, [250, 226, 226]);
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, 3.05, 0, L.mud, [255, 236, 214]));
  gable(m, w, d, 3.1, 4.75, L.tile, [214, 176, 160], 0.45);
  m.fine(() => {
    for (let i = 0; i < 9; i++) m.box(-w + 0.6 + i * 1.6, -w + 0.75 + i * 1.6, 2.86, 3, d, d + 0.42, L.planks, WOOD);
  });
};
T.haveli = (m, b, r) => {
  // cream house with a high roof wall in shallow arches, dark red lines and narrow slots
  const w = b.w / 2,
    d = b.d / 2,
    C = [255, 238, 206],
    Mn = [132, 52, 56],
    h = 3.9,
    q = [hole(-w * 0.55, 1.35, 1.1, 1.5), hole(w * 0.1, 0.6, 1.15, 2.3), hole(w * 0.62, 1.35, 1.1, 1.5)];
  m.box(-w, w, 0, 0.6, -d, d, L.stone, [226, 200, 172], { ao0: 0.6 });
  m.wall(-w, w, 0.6, h, d, L.plaster, C, q, { eave: 0.4 });
  q.forEach((o, i) =>
    (i === 1 ? doorAt : windowAt)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, d, r, {
      wall: C,
      col: [86, 92, 96],
      open: false,
      slab: [244, 212, 190],
    }),
  );
  for (let i = 0; i < 3; i++) m.box(w * 0.1 - 1, w * 0.1 + 1, 0, 0.6 - i * 0.2, d + i * 0.3, d + 0.3 + i * 0.3, L.concrete, [232, 214, 190], { ao0: 0.6 });
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.wall(-d, d, 0.6, h, 0, L.plaster, C));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0.6, h, 0, L.plaster, C));
  m.box(-w - 0.1, w + 0.1, h, h + 0.18, -d - 0.1, d + 1.1, L.concrete, [248, 220, 196], { ao0: 0.6 });
  for (const x of [-w + 0.4, 0, w - 0.4]) m.box(x - 0.1, x + 0.1, h - 0.35, h, d, d + 0.95, L.plaster, C);
  const crest = n => {
    const N = 3;
    for (let i = 0; i < N; i++) {
      const x0 = -n + (2 * n * i) / N,
        x1 = x0 + (2 * n) / N,
        u = 10;
      for (let k = 0; k < u; k++) {
        const a = x0 + ((x1 - x0) * k) / u,
          c = x0 + ((x1 - x0) * (k + 1)) / u,
          y = t => 1.15 + (i % 2 ? 0.12 : 0.42 * Math.sin((Math.PI * (t - x0)) / (x1 - x0)));
        m.quad([a, 0, 0], [c, 0, 0], [c, y(c), 0], [a, y(a), 0], L.plaster, C, 0.97);
        m.quad([c, 0, -0.12], [a, 0, -0.12], [a, y(a), -0.12], [c, y(c), -0.12], L.plaster, C, 0.8);
        m.quad([a, y(a), 0.04], [c, y(c), 0.04], [c, y(c), -0.16], [a, y(a), -0.16], L.plaster, C, 1);
        m.quad([a, y(a) - 0.1, 0.02], [c, y(c) - 0.1, 0.02], [c, y(c), 0.04], [a, y(a), 0.04], L.plaster, Mn, 1);
      }
      m.box(x0 - 0.11, x0 + 0.11, 0, 1.5, -0.15, 0.06, L.plaster, C);
      for (const k of i % 2 ? [0.35, 0.65] : [0.24, 0.5, 0.76]) {
        const x = x0 + (x1 - x0) * k;
        m.box(x - 0.13, x + 0.13, 0.35, 0.95, 0, 0.03, L.plaster, Mn, { skip: 'b' });
        m.box(x - 0.08, x + 0.08, 0.4, 0.9, 0.03, 0.035, L.flat, [120, 126, 140], { skip: 'b' });
      }
    }
    m.box(n - 0.11, n + 0.11, 0, 1.5, -0.15, 0.06, L.plaster, C);
  };
  m.sub(0, h + 0.18, d + 1.05, 0, () => crest(w + 0.05));
  for (const s of [1, -1]) m.sub(s * (w + 0.05), h + 0.18, 0.5, (s * Math.PI) / 2, () => crest(d + 0.55));
  m.box(-w, w, h + 0.18, h + 1.2, -d - 0.05, -d + 0.08, L.plaster, C);
  tankOn(m, w * 0.4, h + 0.18, -d * 0.6, r);
};
T.chabutro = (m, b) => {
  // round open canopy on pillars above a small room, seen over the wall beside the main street
  const C = [255, 240, 220],
    P = [250, 216, 196],
    h = 2.9;
  m.box(-1.6, 1.6, 0, h, -1.6, 1.6, L.oldplaster, P, { ao0: 0.65 });
  m.box(-0.45, 0.45, 0.1, 2.1, 1.6, 1.63, L.metal, [220, 150, 150], { skip: 'b' });
  const disc = (y0, y1, R) =>
    m.lathe(
      [
        [0, y0],
        [R - 0.15, y0],
        [R, y0 + 0.05],
        [R, y1 - 0.03],
        [R - 0.06, y1],
        [0, y1],
      ],
      0,
      0,
      24,
      L.concrete,
      C,
    );
  disc(h, h + 0.2, 2.35);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.4;
    m.lathe(
      [
        [0.17, h + 0.2],
        [0.17, h + 2],
        [0.2, h + 2.05],
      ],
      Math.cos(a) * 1.5,
      Math.sin(a) * 1.5,
      8,
      L.plaster,
      C,
    );
  }
  disc(h + 2.05, h + 2.25, 2.6);
  m.lathe(
    [
      [1.5, h + 2.25],
      [0.55, h + 2.75],
      [0.08, h + 3.1],
      [0, h + 3.12],
    ],
    0,
    0,
    20,
    L.concrete,
    C,
  );
};
T.blockghar = (m, b, r) => {
  // unplastered house of cement blocks with a tiled roof, its gable towards the street
  const w = b.w / 2,
    d = b.d / 2,
    G = [206, 186, 172];
  for (const s of [1, -1])
    m.sub(0, 0, s * d, s > 0 ? 0 : Math.PI, () => {
      m.wall(-w, w, 0, 2.9, 0, L.sandstone, G, [], { s: 1.05 });
      m.tri([-w, 2.9, 0], [w, 2.9, 0], [0, 4.5, 0], L.sandstone, G, 0.95);
    });
  for (const s of [1, -1])
    m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
      const q = s > 0 ? [hole(0, 0, 1.1, 2.1), hole(2.2, 1, 0.8, 0.9)] : [];
      m.wall(-d, d, 0, 2.9, 0, L.sandstone, G, q, { s: 1.05 });
      if (s > 0) {
        doorAt(m, 0, 0, 1.1, 2.1, 0, r, { wall: G, col: [120, 96, 74], open: false });
        windowAt(m, 2.2, 1, 0.8, 0.9, 0, r, { wall: G, col: [120, 96, 74], shade: false });
      }
    });
  m.sub(0, 0, 0, Math.PI / 2, () => gable(m, d, w, 2.95, 4.55, L.tile, [206, 164, 148], 0.3));
};
T.pilu = (m, b, r) => {
  // yellow house at the lane corner: tall stained roof wall with a red line, painted shutters
  const w = b.w / 2,
    d = b.d / 2,
    Y = [255, 214, 132],
    U = [232, 188, 134],
    h = 2.9,
    leaf = (x, z) => {
      m.box(x - 0.6, x + 0.6, 1, 2.45, z, z + 0.05, L.planks, [206, 92, 44], { rot: true });
      for (const s of [-1, 1])
        for (const [y, t] of [
          [2.02, [236, 170, 60]],
          [1.4, [176, 186, 196]],
        ]) {
          const c = [x + s * 0.3, y];
          m.quad([c[0], c[1] - 0.24, z + 0.06], [c[0] + 0.17, c[1], z + 0.06], [c[0], c[1] + 0.24, z + 0.06], [c[0] - 0.17, c[1], z + 0.06], L.flat, t);
        }
      m.box(x - 0.012, x + 0.012, 1, 2.45, z + 0.05, z + 0.065, L.flat, [120, 50, 30], { skip: 'b' });
    };
  const face = (n, xs) => {
    m.wall(-n, n, 0, h, 0, L.oldplaster, Y, [], { eave: 0.3, band: 0.6, bl: L.oldplaster, bt: [226, 170, 110] });
    m.wall(-n, n, h, h + 1.6, 0, L.oldplaster, U);
    m.box(-n, n, h + 0.95, h + 1.12, 0, 0.02, L.plaster, [190, 86, 74], { skip: 'b' });
    m.box(-n - 0.1, n + 0.1, h - 0.05, h + 0.04, 0, 0.14, L.concrete, [226, 196, 150]);
    xs.forEach(x => leaf(x, 0.005));
  };
  m.sub(0, 0, d, 0, () => face(w, [-w * 0.55, w * 0.55]));
  m.box(-0.5, 0.5, 0.1, 2.15, d, d + 0.05, L.planks, [196, 92, 50], { rot: true });
  m.sub(w, 0, 0, Math.PI / 2, () => face(d, [0]));
  m.sub(-w, 0, 0, -Math.PI / 2, () => face(d, [0]));
  m.sub(0, 0, -d, Math.PI, () => face(w, []));
  m.box(-w, w, h + 0.5, h + 0.6, -d, d, L.concrete, CEM);
};
T.anganwadi = (m, b, r, S) => office(m, b, r, S, { wall: [252, 220, 170], band: [226, 96, 60], col: [48, 130, 120], sign: 'anganwadi', ar: 0.215 });
T.samadhi = (m, b, r, S) => {
  const W = b.w / 2;
  m.box(-W, W, 0, 0.35, -W, W, L.sandstone, WHITE, { ao0: 0.65, lt: L.floor, tt: [246, 244, 238] });
  m.box(-W + 0.9, W - 0.9, 0.35, 0.9, -W + 0.9, W - 0.9, L.floor, [250, 248, 242]);
  m.box(-1.2, 1.2, 0.0, 0.18, W, W + 0.35, L.floor, [236, 232, 224]);
  m.box(-1.2, 1.2, 0.35, 0.62, W - 1.25, W - 0.9, L.floor, [236, 232, 224]);
  const R = 2.7,
    y = 3.7;
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4,
      x = Math.sin(a) * R,
      z = Math.cos(a) * R;
    m.lathe(
      [
        [0.17, 0.9],
        [0.17, 1.15],
        [0.11, 1.25],
        [0.1, y - 0.35],
        [0.17, y - 0.2],
        [0.19, y],
      ],
      x,
      z,
      10,
      L.plaster,
      CREAM,
    );
    const c = ((i + 1.5) * Math.PI) / 4,
      X = Math.sin(c) * R,
      Z = Math.cos(c) * R;
    if (i !== 7) m.box;
    m.sub((x + X) / 2, 0, (z + Z) / 2, (a + c) / 2, () => {
      const q = Math.hypot(X - x, Z - z) / 2;
      m.box(-q, q, y - 0.12, y + 0.25, -0.14, 0.14, L.plaster, CREAM);
      if (i !== 7) {
        m.box(-q, q, 1.45, 1.52, -0.03, 0.03, L.plaster, SAFFRON);
        m.box(-q, q, 1.15, 1.2, -0.03, 0.03, L.plaster, SAFFRON);
      }
    });
  }
  m.lathe(
    [
      [3.25, y + 0.22],
      [3.3, y + 0.34],
      [2.75, y + 0.42],
    ],
    0,
    0,
    24,
    L.plaster,
    SAFFRON,
  );
  dome(m, 0, 0, y + 0.4, 2.55, 2.25, L.plaster, CREAM, { ribs: [16, 0.02] });
  kalash(m, 0, 0, y + 2.6, 1.2);
  m.box(-0.7, 0.7, 0.9, 1.35, -0.95, 0.95, L.floor, [252, 250, 246]);
  m.box(-0.62, 0.62, 1.35, 1.42, -0.88, 0.88, L.flat, [226, 120, 36]);
  m.box(-1.6, 1.6, 0, 2.3, W + 2.2, W + 2.3, L.flat, [120, 120, 122], { skip: 'fbrltu' });
  for (const s of [-1, 1]) m.pole([s * 1.25, 0, W + 1.6], [s * 1.25, 2.95, W + 1.6], 0.04, L.flat, [160, 80, 40]);
  S('samadhi', 0, 2.55, W + 1.65, 2.9, 0.62, m);
  m.box(-1.45, 1.45, 2.23, 2.87, W + 1.58, W + 1.64, L.flat, [140, 80, 50], { skip: 'f' });
  const I = W - 0.9;
  floor(m, -W, W, -W, W, 0.35);
  floor(m, -1.2, 1.2, W, W + 0.7, 0.35, 0);
  floor(m, -I, I, -I, I, 0.9, 0.9, y);
  floor(m, -1.2, 1.2, I, I + 0.7, 0.9, 0.35);
  for (const g of [-1, 1]) {
    stop(m, g < 0 ? -W - 0.05 : W - 0.05, g < 0 ? -W + 0.05 : W + 0.05, -W, W, { thin: 1 });
    stop(m, g < 0 ? -W : 1.2, g < 0 ? -1.2 : W, W - 0.05, W + 0.05, { thin: 1 });
    stop(m, g < 0 ? -I : 1.2, g < 0 ? -1.2 : I, I - 0.05, I + 0.05, { thin: 1 });
    stop(m, g < 0 ? -I - 0.05 : I - 0.05, g < 0 ? -I + 0.05 : I + 0.05, -I, I, { thin: 1 });
    stop(m, g * 1.25 - 0.08, g * 1.25 + 0.08, W + 1.52, W + 1.68, { thin: 1 });
  }
  stop(m, -W, W, -W - 0.05, -W + 0.05, { thin: 1 });
  stop(m, -I, I, -I - 0.05, -I + 0.05, { thin: 1 });
  for (let i = 0; i < 7; i++) {
    const a = ((i + 1) * Math.PI) / 4,
      q = R * Math.cos(Math.PI / 8);
    m.sub(Math.sin(a) * q, 0, Math.cos(a) * q, a, () => stop(m, -1.1, 1.1, -0.1, 0.1, { thin: 1 }));
  }
  stop(m, -0.7, 0.7, -0.95, 0.95, { thin: 1 });
  bell(m, 0, y - 0.1, R * Math.cos(Math.PI / 8), 0.9 + 1.98, 0.95);
};
// blue shaft, yellow bowl, blue winding stair
T.tank = m => overhead(m, { y: 12.2, R: 4.45, B: [44, 116, 190], Y: [240, 206, 44], cols: 0 });
T.goga = (m, b, r, S) => {
  // Goga Maharaj: an open hall with a flat roof in a railed yard, one bay open, one wall painted
  const w = b.w / 2,
    d = b.d / 2,
    W = [240, 236, 226],
    Rd = [150, 82, 66],
    Br = [128, 90, 80],
    p = 0.16,
    h = 3.05,
    x0 = 1.0,
    xm = 4.6,
    x1 = w - 0.5,
    zf = d - 2.4,
    zb = -d + 1;
  m.box(-w, w, 0, p, -d, d, L.floor, [226, 218, 204], { ao0: 0.7, skip: 'u' });
  spearRail(m, p, -w, d, 1.7, d);
  spearRail(m, p, 4.0, d, w, d);
  spearRail(m, p, w, d, w, -d);
  spearRail(m, p, w, -d, -w, -d);
  spearRail(m, p, -w, -d, -w, d);
  // painted wall and the closed side
  m.box(xm, x1, p, h, zf - 0.2, zf, L.plaster, W, { ao0: 0.75 });
  m.box(x1 - 0.2, x1, p, h, zb, zf - 0.2, L.plaster, W, { ao0: 0.75 });
  m.box(x0, x1, p, h, zb, zb + 0.2, L.plaster, W, { ao0: 0.6 });
  m.box(xm, xm + 0.2, p, h, zb + 0.2, zf - 0.2, L.plaster, W, { ao0: 0.6 });
  m.box(xm - 0.02, x1 + 0.02, p, 0.62, zf, zf + 0.03, L.plaster, Rd, { skip: 'b' });
  const cx = (xm + x1) / 2,
    W2 = x1 - xm;
  S('mural', cx, 1.55, zf + 0.03, W2 * 0.86, W2 * 0.46, m);
  S('gogab', cx, 2.68, zf + 0.03, W2 * 0.94, W2 * 0.128, m);
  // pillars and the arch of the open bay
  for (const z of [zf - 0.4, zb]) {
    m.box(x0, x0 + 0.42, p, 2.35, z, z + 0.4, L.plaster, Rd, { ao0: 0.7 });
    m.box(x0 - 0.05, x0 + 0.47, 2.35, h, z - 0.03, z + 0.43, L.plaster, W);
  }
  m.box(xm - 0.3, xm, p, 2.35, zf - 0.4, zf, L.plaster, Rd, { ao0: 0.7 });
  for (let i = 0; i < 5; i++) {
    const g = 0.1 + i * i * 0.05,
      y = 2.35 + i * 0.1;
    m.box(x0 + 0.42, x0 + 0.42 + g, y, y + 0.1, zf - 0.32, zf - 0.02, L.plaster, W);
    m.box(xm - 0.3 - g, xm - 0.0, y, y + 0.1, zf - 0.32, zf - 0.02, L.plaster, W);
  }
  m.box(x0, xm, h - 0.2, h, zf - 0.34, zf, L.plaster, W);
  m.fine(() => {
    for (let i = 0; i < 22; i++) {
      const x = x0 + 0.5 + i * 0.125,
        y = h - 0.24 - 0.13 * Math.abs(Math.sin(i * 0.72));
      m.box(x - 0.045, x + 0.045, y - 0.045, y + 0.045, zf, zf + 0.07, L.flat, i % 3 ? [250, 158, 24] : [206, 40, 44]);
    }
  });
  // roof, brown eave and a parapet of arched panels
  m.box(x0 - 0.35, x1 + 0.35, h, h + 0.15, zb - 0.25, zf + 0.5, L.concrete, Br, { tt: CEM });
  const y = h + 0.15,
    n = 4,
    q = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) m.box(x0 + i * q - 0.12, x0 + i * q + 0.12, y, y + 1.0, zf - 0.14, zf + 0.1, L.plaster, W, { ao0: 0.8 });
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 7; j++) {
      const a = x0 + i * q + 0.12 + (j * (q - 0.24)) / 7;
      m.box(a, a + (q - 0.24) / 7, y, y + 0.5 + 0.34 * Math.sin(((j + 0.5) / 7) * Math.PI), zf - 0.08, zf + 0.04, L.plaster, W, { ao0: 0.8 });
    }
    const c = x0 + (i + 0.5) * q;
    m.fine(() => {
      for (const s of [-0.14, 0, 0.14]) m.box(c + s - 0.025, c + s + 0.025, y + 0.32, y + (s ? 0.56 : 0.64), zf + 0.04, zf + 0.05, L.flat, [110, 98, 92]);
      m.box(c - 0.16, c + 0.16, y + 0.28, y + 0.33, zf + 0.04, zf + 0.05, L.flat, [110, 98, 92]);
      m.box(c - 0.02, c + 0.02, y + 0.14, y + 0.3, zf + 0.04, zf + 0.05, L.flat, [110, 98, 92]);
    });
  }
  for (const x of [x0, x1]) m.box(x - 0.08, x + 0.08, y, y + 0.55, zb, zf - 0.14, L.plaster, W);
  // the shrine inside
  const sx = (x0 + xm) / 2 - 0.1;
  m.box(sx - 0.9, sx + 0.9, p, 0.75, zb + 0.2, zb + 1.3, L.plaster, [244, 220, 190]);
  m.box(sx - 0.6, sx + 0.6, 0.75, 1.75, zb + 0.2, zb + 0.75, L.plaster, [246, 240, 230]);
  m.box(sx - 0.42, sx + 0.42, 0.8, 1.55, zb + 0.75, zb + 0.78, L.flat, [176, 36, 34], { skip: 'b' });
  m.box(sx - 0.5, sx + 0.5, 0.75, 0.78, zb + 0.8, zb + 1.2, L.flat, [214, 48, 44]);
  pennant(m, x1 - 0.5, zb + 0.6, h, h + 4.0, [246, 246, 244]);
  floor(m, -w, w, -d, d, p);
  floor(m, x0, xm, zb, zf, p, p, h);
  for (const [a, c, e, f] of [
    [-w, 1.7, d - 0.06, d + 0.06],
    [4.0, w, d - 0.06, d + 0.06],
    [w - 0.06, w + 0.06, -d, d],
    [-w, w, -d - 0.06, -d + 0.06],
    [-w - 0.06, -w + 0.06, -d, d],
    [x0, x0 + 0.42, zf - 0.4, zf],
    [x0, x0 + 0.42, zb, zb + 0.4],
    [xm - 0.3, xm, zf - 0.4, zf],
  ])
    stop(m, a, c, e, f, { thin: 1 });
  stop(m, xm, x1, zb, zf);
  stop(m, x0, xm, zb, zb + 0.2);
  stop(m, sx - 0.9, sx + 0.9, zb + 0.2, zb + 1.3, { thin: 1 });
  bell(m, sx, h, zf - 1.1, p + 2.0, 1.05);
};
T.hall = (m, b) => {
  // cream hall with a flat roof beside the Shiv temple
  const w = b.w / 2,
    d = b.d / 2,
    C = [244, 226, 180],
    E = [214, 168, 110];
  m.box(-w, w, 0, 3.2, -d, d, L.plaster, C, { ao0: 0.7 });
  m.box(-w - 0.3, w + 0.3, 3.2, 3.34, -d - 0.2, d + 0.6, L.concrete, E, { tt: CEM });
  m.box(-w, w, 3.34, 3.95, d - 0.14, d, L.plaster, C);
  for (const s of [-1, 1]) m.box(s * (w - 0.07) - 0.07, s * (w - 0.07) + 0.07, 3.34, 3.95, -d, d - 0.14, L.plaster, C);
  m.box(-w - 0.02, w + 0.02, 0, 0.45, d, d + 0.03, L.plaster, E, { skip: 'b' });
  m.box(-0.6, 0.6, 0.1, 2.25, d, d + 0.04, L.flat, [112, 70, 48], { skip: 'b' });
  for (const x of [-w * 0.62, w * 0.62]) {
    m.box(x - 0.62, x + 0.62, 1.0, 2.2, d, d + 0.03, L.plaster, E, { skip: 'b' });
    m.box(x - 0.52, x + 0.52, 1.1, 2.1, d + 0.03, d + 0.045, L.flat, [66, 74, 82], { skip: 'b' });
  }
};
T.niche = (m, b) => {
  // little wayside shrine with an orange niche and sloping side walls
  const C = [248, 224, 196],
    P = [236, 172, 146];
  m.box(-0.75, 0.75, 0, 2.0, -0.5, 0.5, L.plaster, C, { ao0: 0.7 });
  m.box(-0.45, 0.45, 0.6, 1.5, 0.5, 0.53, L.flat, [214, 84, 30], { skip: 'b' });
  m.box(-0.28, 0.28, 1.5, 1.68, 0.5, 0.53, L.flat, [214, 84, 30], { skip: 'b' });
  m.box(-0.95, 0.95, 2.0, 2.14, -0.65, 0.65, L.plaster, P);
  for (let i = 0; i < 3; i++) m.box(-0.6 + i * 0.2, 0.6 - i * 0.2, 2.14 + i * 0.2, 2.34 + i * 0.2, -0.4 + i * 0.13, 0.4 - i * 0.13, L.plaster, i % 2 ? P : C);
  kalash(m, 0, 0, 2.74, 0.4);
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = s * (0.75 + i * 0.31);
      m.box(Math.min(x, x + s * 0.31), Math.max(x, x + s * 0.31), 0, 1.35 - i * 0.14, -0.12, 0.12, L.plaster, C, { ao0: 0.7 });
    }
};
T.stall = (m, b, r) => {
  // the little shop beside the school gate: tin roof on posts, packets hanging in rows
  const w = b.w / 2,
    d = b.d / 2,
    I = [92, 70, 58];
  for (const x of [-w + 0.1, w - 0.1])
    for (const [z, h] of [
      [d - 0.1, 2.3],
      [-d + 0.1, 2.7],
    ])
      m.pole([x, 0, z], [x, h, z], 0.05, L.flat, I, 6);
  m.quad([-w - 0.3, 2.28, d + 0.4], [w + 0.3, 2.28, d + 0.4], [w + 0.3, 2.76, -d - 0.2], [-w - 0.3, 2.76, -d - 0.2], L.tin, [176, 160, 148], 1);
  m.quad([w + 0.3, 2.25, d + 0.4], [-w - 0.3, 2.25, d + 0.4], [-w - 0.3, 2.73, -d - 0.2], [w + 0.3, 2.73, -d - 0.2], L.tin, [120, 112, 106], 0.5);
  m.box(-w + 0.15, w - 0.15, 0, 2.4, -d + 0.1, -d + 0.16, L.tin, [150, 142, 134]);
  m.box(-w + 0.3, w - 0.5, 0, 0.85, 0.2, 0.9, L.planks, [196, 164, 128], { ao0: 0.6 });
  m.box(-w + 0.3, w - 0.5, 0.85, 1.15, 0.4, 0.86, L.flat, [214, 222, 226], { lt: L.glass });
  m.fine(() => {
    for (let q = 0; q < 3; q++)
      for (let j = 0; j < 15; j++) {
        const x = -w + 0.3 + j * 0.25;
        m.box(x, x + 0.17, 1.95 - q * 0.26, 2.18 - q * 0.26, d - 0.12 - q * 0.02, d - 0.08 - q * 0.02, L.flat, pick(r, CLOTH));
      }
    for (let j = 0; j < 12; j++) m.box(-w + 0.4 + j * 0.27, -w + 0.58 + j * 0.27, 1.3, 1.6, -d + 0.2, -d + 0.34, L.flat, pick(r, CLOTH));
  });
};
T.sikotar = (m, b, r, S) => {
  // small flat-roofed shrine by the water: pink walls, orange pillars, red eave, painted parapet, red flag
  const w = b.w / 2,
    d = b.d / 2,
    K = [244, 206, 206],
    O = [222, 122, 46],
    Rd = [186, 62, 44],
    C = [250, 238, 206],
    h = 3.1;
  m.box(-w, w, 0, 0.4, -d, d, L.concrete, CEM, { lt: L.floor, tt: [240, 228, 214] });
  m.box(-0.9, 0.9, 0, 0.2, d, d + 0.35, L.concrete, CEM);
  m.box(-w + 0.5, w - 0.5, 0.4, h, -d + 0.2, 0.7, L.plaster, K, { ao0: 0.75 });
  for (const x of [-w + 0.35, w - 0.35]) for (const z of [d - 0.35, 0.95]) m.box(x - 0.13, x + 0.13, 0.4, h, z - 0.13, z + 0.13, L.plaster, O, { ao0: 0.75 });
  m.box(-0.62, 0.62, 0.4, 2.45, 0.7, 0.75, L.plaster, C, { skip: 'b' });
  m.box(-0.48, 0.48, 0.4, 2.3, 0.75, 0.78, L.flat, [106, 128, 158], { skip: 'b' });
  m.box(-w - 0.3, w + 0.3, h, h + 0.16, -d - 0.2, d + 0.35, L.plaster, Rd, { ao0: 0.7, tt: CEM });
  m.box(-w + 0.05, w - 0.05, h + 0.16, h + 0.75, d - 0.2, d - 0.04, L.plaster, C);
  for (const s of [-1, 1]) m.box(s * (w - 0.13) - 0.08, s * (w - 0.13) + 0.08, h + 0.16, h + 0.75, -d, d - 0.2, L.plaster, C);
  m.box(-w + 0.05, w - 0.05, h + 0.16, h + 0.75, -d, -d + 0.16, L.plaster, C);
  m.box(-w, w, h + 0.75, h + 0.84, d - 0.24, d, L.plaster, Rd);
  for (const x of [-w + 0.35, 0, w - 0.35]) {
    m.box(x - 0.34, x + 0.34, h + 0.84, h + 1.12, d - 0.2, d - 0.04, L.plaster, C);
    m.box(x - 0.2, x + 0.2, h + 1.12, h + 1.34, d - 0.2, d - 0.04, L.plaster, [240, 196, 70]);
  }
  m.fine(() => {
    for (let i = 0; i < 12; i++)
      m.box(-w + 0.38 + i * 0.5, -w + 0.62 + i * 0.5, h + 0.3, h + 0.6, d - 0.04, d - 0.02, L.flat, i % 2 ? [226, 178, 60] : [196, 92, 112], { skip: 'b' });
  });
  S('sikotar', 0, h - 0.28, d - 0.2, 3.4, 0.5, m);
  pennant(m, -w - 0.2, d - 0.6, 0, 6.6, [206, 40, 34], 1.3);
  floor(m, -w, w, 0.7, d, 0.4, 0.4, h);
  floor(m, -1.0, 1.0, d, d + 0.75, 0.4, 0);
  stop(m, -w + 0.5, w - 0.5, -d + 0.2, 0.7);
  for (const g of [-1, 1]) {
    stop(m, g < 0 ? -w : 1.0, g < 0 ? -1.0 : w, d - 0.05, d + 0.05, { thin: 1 });
    stop(m, g < 0 ? -w - 0.05 : w - 0.05, g < 0 ? -w + 0.05 : w + 0.05, -d, d, { thin: 1 });
    for (const z of [d - 0.35, 0.95]) stop(m, g * (w - 0.35) - 0.13, g * (w - 0.35) + 0.13, z - 0.13, z + 0.13, { thin: 1 });
  }
  stop(m, -w, w, -d, -d + 0.1);
  bell(m, 0, h, d - 0.95, 0.4 + 1.98, 0.85);
};
T.mandap = (m, b, r) => {
  // hall beside the main street: open pillars at one end, brick between the pillars and a small barred window at the other
  const w = b.w / 2,
    d = b.d / 2,
    G = [212, 204, 196],
    W = [255, 246, 236],
    h = 3.6,
    x0 = 0.4;
  m.box(-w, w, 0, 0.45, -d, d, L.concrete, [224, 206, 190], { ao0: 0.6, lt: L.floor, tt: [226, 216, 204] });
  m.box(-w * 0.75, -w * 0.3, 0, 0.22, d, d + 0.35, L.concrete, CEM);
  const post = (x, z) => m.box(x - 0.16, x + 0.16, 0.45, h, z - 0.16, z + 0.16, L.concrete, G, { ao0: 0.75 });
  for (const x of [-w + 0.2, -w / 2 + 0.2, x0, w / 2 + 0.2, w - 0.2]) for (const z of [d - 0.18, -d + 0.18]) post(x, z);
  m.box(-w - 0.45, w + 0.45, h, h + 0.22, -d - 0.35, d + 0.6, L.concrete, [226, 214, 200], { ao0: 0.7 });
  m.box(-w, w, h - 0.35, h, d - 0.32, d - 0.04, L.concrete, G);
  m.box(-w, w, h - 0.35, h, -d + 0.04, -d + 0.32, L.concrete, G);
  // closed end
  const q = [hole((x0 + w / 2) / 2 + 0.1, 1.55, 0.75, 0.7)];
  m.wall(x0, w, 0.45, h - 0.3, d - 0.12, L.brick, [255, 226, 210], q, { band: 1.5, bl: L.oldplaster, bt: W });
  windowAt(m, (q[0].x0 + q[0].x1) / 2, 1.55, 0.75, 0.7, d - 0.12, r, { wall: W, col: [120, 112, 104], shade: false });
  m.sub(w - 0.1, 0, 0, Math.PI / 2, () => m.wall(-d, d, 0.45, h - 0.3, 0, L.brick, [255, 226, 210], [], { band: 1.5, bl: L.oldplaster, bt: W }));
  for (const s of [1, -1]) m.sub(x0 - s * 0.05, 0, 0, (-s * Math.PI) / 2, () => m.wall(-d + 0.2, d - 0.2, 0.45, h - 0.3, 0, L.plaster, [240, 226, 212]));
  m.sub(0, 0, -d + 0.12, Math.PI, () => m.wall(-w, -x0, 0.45, h - 0.3, 0, L.plaster, [240, 226, 212]));
  // red lattice at the back of the open end
  for (let i = 0; i < 2; i++) {
    const a = -w + 0.36 + (i * (w + x0 - 0.2)) / 2,
      c = a + (w + x0 - 0.2) / 2 - 0.32;
    for (let k = 0; k <= 6; k++) m.box(a + ((c - a) * k) / 6 - 0.03, a + ((c - a) * k) / 6 + 0.03, 0.45, 2.3, -d + 0.15, -d + 0.21, L.flat, [176, 48, 40]);
    for (let k = 0; k <= 5; k++) m.box(a, c, 0.5 + k * 0.35, 0.56 + k * 0.35, -d + 0.14, -d + 0.22, L.flat, [176, 48, 40]);
  }
};
T.chhatri = (m, b) => {
  // three small white shrines with arches and pointed domes, one a little apart
  const C = [246, 240, 230];
  m.box(-b.w / 2, b.w / 2, 0, 0.3, -b.d / 2, b.d / 2, L.concrete, [226, 216, 200]);
  for (const x of [-b.w / 2 + 1, b.w / 2 - 2.9, b.w / 2 - 1])
    m.sub(x, 0.3, 0, 0, () => {
      for (const p of [-0.66, 0.66]) for (const z of [-0.66, 0.66]) m.box(p - 0.16, p + 0.16, 0, 2.3, z - 0.16, z + 0.16, L.plaster, C, { ao0: 0.7 });
      for (const [a, y] of [
        [0.5, 1.75],
        [0.33, 1.95],
        [0.16, 2.12],
      ]) {
        for (const s of [-1, 1]) {
          m.box(Math.min(s * a, s * 0.5), Math.max(s * a, s * 0.5) + 0.001, y, 2.3, -0.8, 0.8, L.plaster, C);
          m.box(-0.8, 0.8, y, 2.3, Math.min(s * a, s * 0.5), Math.max(s * a, s * 0.5) + 0.001, L.plaster, C);
        }
      }
      m.box(-0.92, 0.92, 2.3, 2.45, -0.92, 0.92, L.plaster, C, { ao0: 0.8 });
      m.lathe(
        [
          [0.78, 2.45],
          [0.8, 2.7],
          [0.66, 3.0],
          [0.4, 3.25],
          [0.16, 3.45],
          [0.05, 3.75],
          [0, 3.8],
        ],
        0,
        0,
        14,
        L.plaster,
        C,
      );
      m.box(-0.3, 0.3, 0, 0.55, -0.3, 0.3, L.plaster, [240, 226, 206]);
    });
};
T.minar = m => {
  // tall slim tower in pale pink, five storeys with a ledge at each
  const K = [240, 204, 186],
    E = [226, 176, 156],
    pr = [];
  let y = 0,
    q = 1.15;
  m.box(-1.4, 1.4, 0, 0.5, -1.4, 1.4, L.plaster, E, { ao0: 0.7 });
  for (let i = 0; i < 5; i++) {
    pr.push([q, y + 0.5], [q * 0.94, y + 2.9], [q * 1.22, y + 3.02], [q * 1.22, y + 3.2]);
    y += 2.7;
    q *= 0.92;
  }
  m.lathe(pr, 0, 0, 8, L.plaster, K);
  m.lathe(
    [
      [q * 1.05, y + 0.5],
      [q, y + 1.3],
      [q * 1.2, y + 1.36],
      [q, y + 1.75],
      [q * 0.55, y + 2.2],
      [0, y + 2.45],
    ],
    0,
    0,
    8,
    L.plaster,
    E,
  );
  kalash(m, 0, 0, y + 2.4, 0.7);
};
T.dhaba = (m, b, r) => {
  // open tea stall where the Khanpur road leaves the highway: thatch and tin on posts, benches, a counter
  const w = b.w / 2,
    d = b.d / 2,
    W = [150, 116, 84];
  for (let i = 0; i < 5; i++)
    for (const [z, h] of [
      [d - 0.2, 2.35],
      [-d + 0.2, 2.95],
    ])
      m.pole([-w + 0.2 + (i * (b.w - 0.4)) / 4, 0, z], [-w + 0.2 + (i * (b.w - 0.4)) / 4, h, z], 0.06, L.bark, [206, 184, 160], 6);
  const roof = (x0, x1, l, c) => {
    m.quad([x0, 2.3, d + 0.5], [x1, 2.3, d + 0.5], [x1, 3.05, -d - 0.3], [x0, 3.05, -d - 0.3], l, c, 1);
    m.quad(
      [x1, 2.24, d + 0.5],
      [x0, 2.24, d + 0.5],
      [x0, 2.99, -d - 0.3],
      [x1, 2.99, -d - 0.3],
      l,
      c.map(v => v * 0.7),
      0.5,
    );
  };
  roof(-w - 0.3, w * 0.15, L.hay, [226, 204, 166]);
  roof(w * 0.15 - 0.1, w + 0.3, L.tin, [170, 160, 150]);
  m.box(-w + 0.2, w - 0.2, 0, 2.7, -d + 0.05, -d + 0.12, L.hay, [196, 172, 136]);
  m.box(w * 0.3, w - 0.5, 0, 0.95, 0.1, 0.8, L.planks, [172, 126, 88], { ao0: 0.6 });
  m.box(w * 0.3 - 0.05, w - 0.45, 0.95, 1.0, 0.02, 0.88, L.planks, [206, 170, 130]);
  for (const [x, z] of [
    [-w + 1.8, 0.9],
    [-w + 1.8, -1.3],
    [-w + 5, 0.9],
    [-w + 5, -1.3],
  ]) {
    m.box(x - 0.9, x + 0.9, 0.68, 0.74, z - 0.3, z + 0.3, L.planks, [180, 146, 108]);
    for (const s of [-1, 1]) {
      m.box(x + s * 0.75 - 0.04, x + s * 0.75 + 0.04, 0, 0.68, z - 0.04, z + 0.04, L.planks, W);
      m.box(x - 0.9, x + 0.9, 0.4, 0.45, z + s * 0.62 - 0.12, z + s * 0.62 + 0.12, L.planks, W);
    }
  }
  pots(m, w - 1.4, -d + 0.7, 0, r);
  charpai(m, -w - 1.6, 0.4, 0.2);
  charpai(m, -w * 0.2, d + 1.6, 1.4);
};
T.mast = m => {
  // mobile tower behind the houses on the square's east side
  const H_ = 34,
    G = [168, 172, 176],
    n = 14,
    q = i => 1.35 - (0.95 * i) / n,
    C = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
  for (let j = 0; j < 4; j++) {
    const [a, b] = C[j],
      [c, e] = C[(j + 1) % 4];
    m.pole([a * q(0), 0, b * q(0)], [a * q(n), H_, b * q(n)], 0.07, L.flat, G, 4);
    for (let i = 0; i < n; i++) {
      const u = i % 2 ? [a, b, c, e] : [c, e, a, b];
      m.pole([u[0] * q(i), (i * H_) / n, u[1] * q(i)], [u[2] * q(i + 1), ((i + 1) * H_) / n, u[3] * q(i + 1)], 0.035, L.flat, G, 3);
    }
  }
  for (const [y, a] of [
    [31, 0.3],
    [31, 2.4],
    [31, 4.5],
    [27.5, 1.2],
    [27.5, 3.4],
  ])
    m.sub(0, 0, 0, a, () => m.box(-0.16, 0.16, y, y + 2, 0.75, 0.9, L.flat, [236, 236, 232]));
  m.box(-1.5, 1.5, 0, 0.3, -1.5, 1.5, L.concrete, CEM);
};
T.toran = (m, b, r) => {
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = s * (2.66 + i * 0.25),
        y = 1.52 + 0.75 * (1 - Math.sin(((i + 0.5) / 6) * 1.5708));
      m.box(Math.min(x, x + s * 0.25), Math.max(x, x + s * 0.25), 0, y, -0.14, 0.14, L.plaster, [246, 218, 128], { ao0: 0.7 });
    }
  // pink stone gate of the Shiv temple, on the edge of the square
  const { a, b: e, c } = STONE[0],
    X = 2.32,
    t = 0.36;
  for (const s of [-1, 1]) {
    const x = s * X;
    m.box(x - t - 0.1, x + t + 0.1, 0, 0.55, -t - 0.1, t + 0.1, L.plaster, e, { ao0: 0.6 });
    m.box(x - t, x + t, 0.55, 2.85, -t, t, L.plaster, a);
    for (const y of [0.75, 2.45]) m.box(x - t - 0.05, x + t + 0.05, y, y + 0.1, -t - 0.05, t + 0.05, L.plaster, c);
    // curved brackets make the arch
    for (let i = 0; i < 5; i++) {
      const g = 0.16 + i * i * 0.075;
      m.box(s > 0 ? x - t - g : x + t, s > 0 ? x - t : x + t + g, 2.1 + i * 0.16, 2.26 + i * 0.16, -t * 0.7, t * 0.7, L.plaster, a);
    }
    // iron leaf, folded back
    m.sub(x - s * (t + 0.02), 0, -0.1, s * 1.45, () => {
      const q = v => -s * v;
      for (const y of [0.15, 1.1, 1.95]) m.box(Math.min(0, q(1.7)), Math.max(0, q(1.7)), y, y + 0.05, -0.02, 0.02, L.flat, IRON);
      for (let i = 0; i <= 8; i++) m.pole([q(i * 0.21), 0.12, 0], [q(i * 0.21), 2.1, 0], 0.014, L.flat, IRON, 4);
    });
  }
  m.box(-X - t - 0.12, X + t + 0.12, 2.85, 3.2, -t - 0.06, t + 0.06, L.plaster, a, { ao0: 0.8 });
  m.box(-X - 0.85, X + 0.85, 3.2, 3.36, -0.88, 0.88, L.plaster, c, { ao0: 0.7 });
  for (let i = 0; i < 5; i++) {
    const g = 1 - i * 0.19;
    m.box(-(X + 0.45) * g, (X + 0.45) * g, 3.36 + i * 0.27, 3.63 + i * 0.27, -0.7 * g, 0.7 * g, L.plaster, i % 2 ? c : a, { ao0: 0.75 });
  }
  for (const [x, y, z] of [
    [-X, 3.4, 0.55],
    [X, 3.4, 0.55],
    [0, 4.6, 0.8],
  ]) {
    m.lathe(
      [
        [0.34 * z, y],
        [0.3 * z, y + 0.35 * z],
        [0.16 * z, y + 0.8 * z],
        [0.2 * z, y + 0.86 * z],
        [0.04, y + 1.05 * z],
        [0, y + 1.3 * z],
      ],
      x,
      0,
      8,
      L.plaster,
      a,
    );
  }
};
T.tile = (m, b, r, S) => {
  // block with patterned tiles beside the gate
  const w = b.w / 2,
    d = b.d / 2,
    h = 2.45;
  m.box(-w, w, 0, h, -d, d, L.plaster, [206, 194, 184], { ao0: 0.7 });
  m.box(-w - 0.5, w + 0.05, h, h + 0.12, -d - 0.05, d + 0.25, L.concrete, [222, 128, 92], { lt: L.concrete, tt: CEM });
  m.box(-w - 0.15, w * 0.45, 0.4, 0.5, d, d + 0.36, L.concrete, [186, 170, 158]); // ledge to sit on
  S('tile', 0, h / 2, d + 0.02, w * 2, h, m);
  for (const [x, z, a, l] of [
    [w, 0, Math.PI / 2, d],
    [-w, 0, -Math.PI / 2, d],
    [0, -d, Math.PI, w],
  ])
    m.sub(x, 0, z, a, () => S('tile', 0, h / 2, 0.02, l * 2, h, m));
  // posters, a pipe and the red slab on the side towards the gate
  for (const [x, y, c] of [
    [1.1, 1.75, [58, 150, 86]],
    [1.75, 1.8, [232, 176, 160]],
    [1.7, 1.35, [66, 160, 96]],
    [1.7, 1.0, [214, 74, 92]],
  ])
    m.box(x - 0.24, x + 0.24, y - 0.17, y + 0.17, d + 0.02, d + 0.035, L.flat, c, { skip: 'b' });
  m.pole([w + 0.03, 0, d + 0.06], [w + 0.03, h, d + 0.06], 0.045, L.flat, [240, 240, 238], 6);
};
T.parlour = (m, b, r, S) => {
  // pan parlour and prasad shop: a wide board on two posts, garlands and packets hanging in front
  const w = b.w / 2,
    d = b.d / 2,
    t = [236, 196, 184],
    z = d - 1.5,
    h = 2.9,
    I = [96, 62, 56];
  m.box(-w, w, 0, 0.3, -d, d - 1.1, L.concrete, CEM, { ao0: 0.6 });
  m.wall(-w, w, 0.3, h, z, L.plaster, t, [hole(0, 0.3, 3.1, 2.25)], { eave: 0.4 });
  for (const s of [1, -1]) m.sub(s * w, 0, (z - d) / 2, (s * Math.PI) / 2, () => m.wall(-(z + d) / 2, (z + d) / 2, 0, h, 0, L.plaster, t));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.plaster, t));
  m.box(-w - 0.15, w + 0.15, h, h + 0.14, -d - 0.1, z + 0.3, L.concrete, CEM);
  m.quad([-1.55, 0.3, z - 1.6], [1.55, 0.3, z - 1.6], [1.55, 2.55, z - 1.6], [-1.55, 2.55, z - 1.6], L.plaster, [150, 130, 116], 0.45);
  m.quad([1.55, 0.3, z - 1.6], [1.55, 0.3, z], [1.55, 2.55, z], [1.55, 2.55, z - 1.6], L.plaster, [150, 130, 116], 0.4);
  m.quad([-1.55, 0.3, z], [-1.55, 0.3, z - 1.6], [-1.55, 2.55, z - 1.6], [-1.55, 2.55, z], L.plaster, [150, 130, 116], 0.4);
  m.box(-1.45, 0.8, 0.3, 1.3, z - 0.4, z + 0.1, L.flat, [112, 128, 186], { lt: L.glass });
  m.box(-1.1, 0.3, 0.5, 1.1, z + 0.1, z + 0.13, L.flat, [232, 236, 240], { skip: 'b' });
  m.fine(() => {
    for (let q = 0; q < 4; q++)
      for (let j = 0; j < 12; j++) {
        const x = -1.45 + j * 0.25,
          y = 0.75 + q * 0.42;
        m.box(x, x + 0.18, y, y + 0.18 + r() * 0.16, z - 1.56, z - 1.38, L.flat, pick(r, CLOTH), { ao0: 0.5, ao1: 0.85, skip: 'b' });
      }
    for (const X of [-w + 0.28, w - 0.3])
      for (let j = 0; j < 20; j++)
        m.box(
          X - 0.2 + (j % 4) * 0.11,
          X - 0.11 + (j % 4) * 0.11,
          0.7 + ((j / 4) | 0) * 0.36,
          1.0 + ((j / 4) | 0) * 0.36,
          z + 0.1,
          z + 0.15,
          L.flat,
          pick(r, CLOTH),
        );
    for (let j = 0; j < 12; j++) m.box(-1.5 + j * 0.26, -1.36 + j * 0.26, 2.05, 2.5, z - 0.05, z, L.flat, pick(r, CLOTH));
  });
  const zz = d + 0.7,
    y = 2.75;
  for (const s of [-1, 1]) {
    m.pole([s * (w + 0.1), 0, zz], [s * (w + 0.1), y + 1.6, zz], 0.055, L.flat, I, 6);
    m.box(s * (w + 0.1) - 0.09, s * (w + 0.1) + 0.09, 0, y, zz - 0.26, zz - 0.08, L.plaster, [226, 190, 178], { ao0: 0.7, skip: 'tu' });
    stop(m, s * (w + 0.1) - 0.12, s * (w + 0.1) + 0.12, zz - 0.28, zz + 0.08, { thin: 1 });
  }
  m.box(-w - 0.1, w + 0.1, y, y + 1.3, zz - 0.02, zz + 0.05, L.flat, [226, 236, 240]);
  S('dukan', 0, y + 0.65, zz + 0.07, b.w * 0.98, b.w * 0.98 * 0.1875 * 1.25, m);
  m.quad([-w - 0.1, y, zz], [w + 0.1, y, zz], [w + 0.1, h, z], [-w - 0.1, h, z], L.tin, [190, 200, 206], 1);
  m.quad([w + 0.1, y - 0.04, zz], [-w - 0.1, y - 0.04, zz], [-w - 0.1, h - 0.04, z], [w + 0.1, h - 0.04, z], L.tin, [130, 132, 134], 0.5);
  m.box(1.5, 1.9, 0, 1.5, d - 0.1, d + 0.2, L.flat, [196, 40, 36]);
};
T.barn = (m, b, r, S, F, G) => {
  // big tin-roofed cattle shed on steel posts
  const w = b.w / 2,
    d = b.d / 2,
    e = 3.6,
    R = e + d * 0.24,
    n = Math.max(3, Math.round(b.w / 5)),
    I = [120, 126, 132];
  for (let i = 0; i <= n; i++) {
    const x = -w + (2 * w * i) / n;
    for (const z of [-d, d]) m.pole([x, 0, z], [x, e, z], 0.08, L.flat, I, 6);
    m.pole([x, e, -d], [x, R - 0.05, 0], 0.05, L.flat, I, 4);
    m.pole([x, e, d], [x, R - 0.05, 0], 0.05, L.flat, I, 4);
    m.pole([x, e, -d], [x, e, d], 0.04, L.flat, I, 4);
  }
  const o = 0.6,
    lo = e - o * 0.24;
  for (const s of [1, -1]) {
    const f = (a, q, c, g, t, k) => (s > 0 ? m.quad(a, q, c, g, L.tin, t, k) : m.quad(q, a, g, c, L.tin, t, k));
    f([-w - o, lo, s * (d + o)], [w + o, lo, s * (d + o)], [w + o, R, 0], [-w - o, R, 0], [214, 216, 214], 1);
    f([w + o, lo - 0.05, s * (d + o)], [-w - o, lo - 0.05, s * (d + o)], [-w - o, R - 0.05, 0], [w + o, R - 0.05, 0], [150, 152, 152], 0.55);
  }
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, 1.4, 0, L.brick, WHITE));
  m.wall(-w, w, 0, 1.4, -d + 0.2, L.brick, WHITE, [], { shade: 0.75 });
  m.box(-w, w, 1.4, 1.45, -d, -d + 0.2, L.concrete, CEM);
  m.box(-w * 0.92, w * 0.92, 0, 0.7, -0.5, 0.5, L.concrete, [236, 228, 214], { lt: L.hay, ao0: 0.6 });
  for (let i = 0; i < n; i++) G.push([-w + (2 * w * (i + 0.5)) / n, 2.1], [-w + (2 * w * (i + 0.3)) / n, -2.1]);
};
/* ---------- the lane opposite Vijay store: the Chamunda temple in its yard ---------- */
T.chamunda = (m, b, r, S, F) => {
  // low cream building: the shrine on the right behind an iron grill, under a painted roof wall and a tin porch; a store room
  // with yellow doors on the left. The outside is from the pictures, the inside and the bell are guesses
  const w = b.w / 2,
    zb = -b.d / 2,
    zf = 1.0,
    xc = w - 2.15,
    C = [242, 206, 186],
    s0 = 2.15,
    p = 0.3,
    h = 2.75;
  // store room
  m.box(-w, xc - s0, 0, 2.42, zb, zf, L.plaster, C, { ao0: 0.6, skip: 'rt' });
  m.quad([-w - 0.12, 2.42, zf + 0.22], [xc - s0, 2.42, zf + 0.22], [xc - s0, 2.62, zb - 0.1], [-w - 0.12, 2.62, zb - 0.1], L.sheet, [214, 206, 198], 1);
  m.box(-w - 0.12, xc - s0, 2.36, 2.42, zf, zf + 0.22, L.sheet, [196, 188, 180], { ao0: 0.6 });
  m.sub(-w * 0.645, 0.1, zf + 0.012, 0, () => {
    const Y = [228, 166, 66],
      B = [120, 66, 34];
    m.box(-0.68, 0.68, 0, 2.06, -0.01, 0.025, L.planks, [206, 146, 58], { rot: true });
    for (const q of [-1, 1])
      for (const y of [0.1, 1.06]) {
        const x0 = q < 0 ? -0.62 : 0.03,
          x = x0 + 0.295,
          Y1 = y + 0.45;
        m.box(x0, x0 + 0.59, y, y + 0.9, 0.025, 0.04, L.planks, Y, { rot: true });
        m.fine(() => {
          for (const [k, c, z] of [
            [1, B, 0.044],
            [0.68, Y, 0.048],
            [0.3, B, 0.052],
          ])
            m.quad([x - 0.19 * k, Y1, z], [x, Y1 - 0.31 * k, z], [x + 0.19 * k, Y1, z], [x, Y1 + 0.31 * k, z], L.flat, c);
        });
      }
    m.box(-0.012, 0.012, 0.06, 2.0, 0.03, 0.055, L.flat, B);
  });
  // the shrine room, open in front, with the grill
  m.box(xc - s0, w, 0, p, zb, zf, L.plaster, [206, 176, 160], { ao0: 0.6, lt: L.floor, tt: [240, 232, 220] });
  m.sub(xc, 0, 0, 0, () => {
    const a = 1.72,
      G = [240, 220, 180],
      K = [146, 96, 72],
      z = zf - 0.1;
    shrineRoom(m, s0, p, h, zf - s0, a, 2.32, L.plaster, C, [248, 226, 206]);
    sanctum(m, 'chamunda', p, zb + 0.2, s0 - 0.2, 2.6);
    for (const q of [-1, 1]) {
      m.box(q * (a + 0.2) - 0.2, q * (a + 0.2) + 0.2, 0, 2.62, zf, zf + 0.05, L.oldplaster, [226, 190, 172], { skip: 'b' });
      const x0 = q < 0 ? -a : 0.62,
        x1 = q < 0 ? -0.62 : a;
      for (const x of [x0 + 0.03, x1 - 0.03]) m.box(x - 0.04, x + 0.04, p, 2.32, z - 0.03, z + 0.03, L.flat, G);
      for (const y of [p, p + 0.95, 2.24]) m.box(x0, x1, y, y + 0.08, z - 0.03, z + 0.03, L.flat, G);
      for (let i = 1; i < 9; i++)
        m.box(x0 + ((x1 - x0) * i) / 9 - 0.011, x0 + ((x1 - x0) * i) / 9 + 0.011, p, 2.3, z - 0.012, z + 0.012, L.flat, K, { skip: 'tu' });
      stop(m, x0, x1, z - 0.06, z + 0.06, { thin: 1 });
      // the two leaves of the door stand open, inwards
      m.sub(q * 0.6, 0, z - 0.02, q * 1.45, () => {
        for (const x of [0.03, 0.54]) m.box(-q * x - 0.03, -q * x + 0.03, p + 0.04, 2.22, -0.02, 0.02, L.flat, G);
        for (const y of [p + 0.04, p + 1.0, 2.14]) m.box(Math.min(0, -q * 0.57), Math.max(0, -q * 0.57), y, y + 0.07, -0.02, 0.02, L.flat, G);
        for (let i = 1; i < 5; i++)
          m.box(-q * (0.03 + i * 0.105) - 0.01, -q * (0.03 + i * 0.105) + 0.01, p + 0.05, 2.2, -0.01, 0.01, L.flat, K, { skip: 'tu' });
      });
    }
    m.box(-0.8, 0.8, 0.14, p, zf, zf + 0.36, L.floor, [250, 246, 240]);
    floor(m, -s0 + 0.2, s0 - 0.2, zb + 0.2, zf, p, p, 2.6);
    floor(m, -0.8, 0.8, zf, zf + 0.5, p, 0.14);
    // garland over the door
    mala(m, [-0.62, 2.2, zf + 0.08], [0.62, 2.2, zf + 0.08], 0.16, 14);
  });
  // painted roof wall
  const y0 = h,
    y1 = h + 0.94,
    e = 0.14;
  m.box(xc - s0 - e, w + e, y0 - 0.02, y1, zb - e, zf + e, L.plaster, C, { ao0: 0.8, skip: 'u', lt: L.concrete, tt: [226, 214, 202] });
  m.box(xc - s0 - e - 0.03, w + e + 0.03, y1, y1 + 0.05, zb - e - 0.03, zf + e + 0.03, L.plaster, [246, 214, 198]);
  S('chamunda', xc, (y0 + y1) / 2, zf + e + 0.012, 4.3, 0.94, m);
  for (const [x, a] of [
    [w + e + 0.012, Math.PI / 2],
    [xc - s0 - e - 0.012, -Math.PI / 2],
  ])
    m.sub(x, 0, (zb + zf) / 2, a, () => S('chambaj', 0, (y0 + y1) / 2, 0, 4.3, 0.94, m));
  // tin porch on thin posts, a low wall on its right
  const P0 = xc - s0 - 0.35,
    P1 = w + 0.75,
    z1 = b.d / 2 + 0.1,
    I = [140, 140, 144];
  m.box(P0, P1, 0, 0.14, zf, z1 - 0.15, L.concrete, [222, 200, 176], { ao0: 0.6 });
  m.quad([P0 - 0.1, 2.4, z1], [P1 + 0.1, 2.4, z1], [P1 + 0.1, 2.68, zf + 0.1], [P0 - 0.1, 2.68, zf + 0.1], L.tin, [206, 200, 194], 1);
  m.quad([P1 + 0.1, 2.37, z1], [P0 - 0.1, 2.37, z1], [P0 - 0.1, 2.65, zf + 0.1], [P1 + 0.1, 2.65, zf + 0.1], L.tin, [150, 140, 132], 0.5);
  for (const x of [P0 + 0.1, P1 - 0.1]) {
    m.pole([x, 0.1, z1 - 0.25], [x, 2.4, z1 - 0.25], 0.035, L.flat, I, 6);
    m.pole([x, 0.1, zf + 0.25], [x, 2.62, zf + 0.25], 0.03, L.flat, I, 5);
    m.pole([x, 2.38, z1 - 0.1], [x, 2.62, zf + 0.12], 0.022, L.flat, I, 4);
    stop(m, x - 0.06, x + 0.06, z1 - 0.31, z1 - 0.19, { thin: 1 });
  }
  m.pole([P0, 2.36, z1 - 0.25], [P1, 2.36, z1 - 0.25], 0.025, L.flat, I, 4);
  m.pole([P0, 2.5, zf + 1.1], [P1, 2.5, zf + 1.1], 0.022, L.flat, I, 4);
  m.box(P1 - 0.32, P1 - 0.14, 0, 0.92, zf, z1 - 0.4, L.oldplaster, [214, 194, 178], { ao0: 0.6 });
  stop(m, P1 - 0.34, P1 - 0.12, zf, z1 - 0.4, { thin: 1 });
  stop(m, -w, xc - s0, zb, zf);
  floor(m, P0, P1, zf, z1 - 0.15, 0.14, 0.14, 2.4);
  floor(m, P0, P1, z1 - 0.15, z1 + 0.35, 0.14, 0);
  bell(m, xc, 2.49, zf + 1.1, 2.06, 0.85);
};
T.dwar = (m, b, r) => {
  // the yard's gate: two white posts with pink tops and painted zigzags, both leaves open
  const X = b.w / 2 - 0.32,
    W = [246, 240, 232];
  for (const q of [-1, 1]) {
    const x = q * X;
    m.box(x - 0.32, x + 0.32, 0, 2.1, -0.26, 0.26, L.plaster, W, { ao0: 0.6 });
    m.box(x - 0.4, x + 0.4, 2.1, 2.24, -0.34, 0.34, L.plaster, [236, 160, 152]);
    m.box(x - 0.36, x + 0.36, 2.24, 2.36, -0.3, 0.3, L.plaster, [226, 142, 136]);
    for (const s of [0, Math.PI])
      m.sub(x, 0, 0, s, () => {
        for (const e of [-0.25, 0.25]) m.box(e - 0.018, e + 0.018, 0.1, 2.08, 0.26, 0.266, L.flat, [160, 142, 70], { skip: 'b' });
        for (let i = 0; i < 9; i++) {
          const y = 0.22 + i * 0.2;
          for (const g of [-1, 1]) {
            const A = [g * 0.2, y + 0.16, 0.268],
              B = [0, y, 0.268],
              C_ = [0, y + 0.05, 0.268],
              D = [g * 0.2, y + 0.21, 0.268];
            g > 0
              ? m.quad(B, A, D, C_, L.flat, i % 3 === 1 ? [226, 142, 136] : [150, 140, 138])
              : m.quad(A, B, C_, D, L.flat, i % 3 === 1 ? [226, 142, 136] : [150, 140, 138]);
          }
        }
      });
    m.sub(q * (X - 0.34), 0.05, -0.05, q > 0 ? Math.PI / 2 + 0.12 : Math.PI / 2 - 0.12, () => barLeaf(m, X - 0.36, 1.9, [214, 210, 204]));
  }
};
T.bench = (m, b, r) => {
  // moulded cement bench; name plates are left out
  const w = b.w / 2,
    C = [244, 230, 212],
    P = [232, 150, 140];
  for (const s of [-1, 1]) {
    m.box(s * (w - 0.28) - 0.09, s * (w - 0.28) + 0.09, 0, 0.4, -0.2, 0.2, L.plaster, C, { ao0: 0.6 });
    m.box(s * (w - 0.05) - 0.05, s * (w - 0.05) + 0.05, 0.38, 0.66, -0.26, 0.24, L.plaster, C);
  }
  m.box(-w, w, 0.38, 0.45, -0.26, 0.26, L.plaster, C, { ao0: 0.8 });
  m.quad([-w, 0.45, -0.2], [w, 0.45, -0.2], [w, 0.98, -0.36], [-w, 0.98, -0.36], L.plaster, C);
  m.quad([w, 0.38, -0.27], [-w, 0.38, -0.27], [-w, 0.98, -0.43], [w, 0.98, -0.43], L.plaster, C, 0.85);
  m.quad([-w, 0.98, -0.36], [w, 0.98, -0.36], [w, 0.98, -0.43], [-w, 0.98, -0.43], L.plaster, C);
  for (const s of [-1, 1]) {
    const a = [s * w, 0.4, -0.2],
      c = [s * w, 0.98, -0.36],
      d = [s * w, 0.98, -0.43],
      e = [s * w, 0.4, -0.27];
    s > 0 ? m.quad(a, e, d, c, L.plaster, C, 0.8) : m.quad(e, a, c, d, L.plaster, C, 0.8);
  }
  m.fine(() => m.quad([w * 0.7, 0.55, -0.322], [-w * 0.7, 0.55, -0.322], [-w * 0.7, 0.86, -0.405], [w * 0.7, 0.86, -0.405], L.flat, P));
};
T.kothar = (m, b, r) => {
  // small shed of bare cement, its end walls higher than the tin roof between them
  const w = b.w / 2,
    d = b.d / 2,
    G = [190, 182, 174],
    h = 2.15,
    t = 3.0;
  m.wall(-w, w, 0, h, d, L.concrete, G, [hole(0.2, 1.45, 0.95, 0.24)]);
  m.quad([-0.3, 1.43, d - 0.12], [0.7, 1.43, d - 0.12], [0.7, 1.72, d - 0.12], [-0.3, 1.72, d - 0.12], L.flat, [34, 30, 30], 0.6);
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.concrete, G));
  for (const s of [1, -1])
    m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
      for (const [z, a] of [
        [0.06, 0],
        [-0.16, Math.PI],
      ])
        m.sub(0, 0, z, a, () => {
          m.wall(-d, d, 0, h, 0, L.concrete, [204, 194, 184]);
          m.quad([-d, h, 0], [d, h, 0], [0.25, t + 0.18, 0], [-0.25, t + 0.18, 0], L.concrete, [204, 194, 184]);
        });
      m.quad([d, h, 0.06], [d, h, -0.16], [0.25, t + 0.18, -0.16], [0.25, t + 0.18, 0.06], L.concrete, [214, 204, 194]);
      m.quad([-d, h, -0.16], [-d, h, 0.06], [-0.25, t + 0.18, 0.06], [-0.25, t + 0.18, -0.16], L.concrete, [214, 204, 194]);
      m.quad([-0.25, t + 0.18, 0.06], [0.25, t + 0.18, 0.06], [0.25, t + 0.18, -0.16], [-0.25, t + 0.18, -0.16], L.concrete, [214, 204, 194]);
    });
  m.quad([-w, h - 0.06, d + 0.3], [w, h - 0.06, d + 0.3], [w, t, 0], [-w, t, 0], L.tin, [222, 220, 220]);
  m.quad([w, h - 0.06, -d - 0.3], [-w, h - 0.06, -d - 0.3], [-w, t, 0], [w, t, 0], L.tin, [222, 220, 220]);
  m.quad([w, h - 0.09, d + 0.3], [-w, h - 0.09, d + 0.3], [-w, h + 0.06, d], [w, h + 0.06, d], L.tin, [120, 112, 106], 0.45);
};
T.thambh = m => {
  // old tiled post with a stepped top and a lotus on its side
  const C = [246, 224, 200], // cement, not plaster: no bricks may show through the tiles
    D = [176, 156, 136];
  m.box(-0.3, 0.3, 0, 1.5, -0.3, 0.3, L.concrete, C, { ao0: 0.55 });
  m.fine(() => {
    for (const a of [0, 1, 2, 3])
      m.sub(0, 0, 0, (a * Math.PI) / 2, () => {
        for (let i = 1; i < 9; i++) m.box(-0.3, 0.3, i * 0.165, i * 0.165 + 0.012, 0.3, 0.304, L.flat, D, { skip: 'b' });
        for (let i = -1; i < 2; i++) m.box(i * 0.15 - 0.006, i * 0.15 + 0.006, 0.02, 1.48, 0.3, 0.304, L.flat, D, { skip: 'b' });
      });
    m.sub(0.31, 0.95, 0, Math.PI / 2, () => {
      for (let i = -2; i < 3; i++)
        m.quad(
          [-0.02 + i * 0.02, 0, 0.004],
          [0.02 + i * 0.02, 0, 0.004],
          [i * 0.075 + 0.02, 0.2 - Math.abs(i) * 0.035, 0.004],
          [i * 0.075 - 0.02, 0.2 - Math.abs(i) * 0.035, 0.004],
          L.flat,
          [196, 160, 96],
        );
    });
  });
  for (const [a, y0, y1] of [
    [0.37, 1.5, 1.6],
    [0.3, 1.6, 1.69],
    [0.23, 1.69, 1.77],
  ])
    m.box(-a, a, y0, y1, -a, a, L.concrete, C);
  m.lathe(
    [
      [0.2, 1.77],
      [0.19, 1.83],
      [0.12, 1.88],
      [0, 1.9],
    ],
    0,
    0,
    8,
    L.concrete,
    C,
  );
};
T.dhag = (m, b, r) => {
  // a low heap: 0 = earth and stones with dry grass, 1 = dung and ash, 2 = broken blocks and bricks
  const k = b.c || 0,
    T_ = [
      [224, 190, 166],
      [176, 138, 112],
      [214, 194, 176],
    ][k],
    top = [0.42, 0.7, 0.4][k] + 0.04 * Math.min(b.w, 8),
    A = [...Array(5)].map(() => r() * 6.28),
    hgt = (x, z) => {
      const e = Math.hypot(x / (b.w / 2), z / (b.d / 2)) * (1 + 0.1 * Math.sin(Math.atan2(z, x) * 3 + A[4]));
      if (e >= 1) return -0.05;
      return (
        -0.05 +
        top *
          (1 - e * e) ** 1.3 *
          (0.86 +
            0.13 * Math.sin(x * 1.1 + A[0]) * Math.sin(z * 1.3 + A[1]) +
            0.06 * Math.sin(x * 2.9 + z * 2.1 + A[2]) +
            0.035 * Math.sin(x * 6.1 - z * 5.3 + A[3]))
      );
    },
    R = 9,
    N = 26,
    I = [];
  for (let i = 0; i <= R; i++)
    for (let j = 0; j <= N; j++) {
      const e = i / R,
        a = (j / N) * 6.2832,
        x = (Math.cos(a) * e * b.w) / 2,
        z = (Math.sin(a) * e * b.d) / 2,
        n = [hgt(x - 0.15, z) - hgt(x + 0.15, z), 0.3, hgt(x, z - 0.15) - hgt(x, z + 0.15)],
        q = Math.hypot(...n);
      I.push(
        m.v(
          [x, hgt(x, z), z],
          n.map(v => v / q),
          x / 2.2,
          z / 2.2,
          T_.map(v => v * (0.9 + 0.14 * Math.sin(x * 2.3 + z * 3.1 + A[2]))),
          0.94,
          k === 1 ? L.soil : L.sand,
        ),
      );
    }
  const G = (i, j) => I[i * (N + 1) + j];
  for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) m.J.push(G(i, j), G(i + 1, j + 1), G(i + 1, j), G(i, j), G(i, j + 1), G(i + 1, j + 1));
  const at = q => {
    const a = r() * 6.28,
      e = Math.sqrt(r()) * q,
      x = (Math.cos(a) * e * b.w) / 2,
      z = (Math.sin(a) * e * b.d) / 2;
    return [x, Math.max(0, hgt(x, z)), z];
  };
  // dry grass and a few weeds grow on it
  const tuft = (n, big) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at(1.12),
        green = r() < 0.22,
        c = pick(
          r,
          green
            ? [
                [112, 132, 58],
                [132, 146, 70],
              ]
            : [
                [214, 158, 84],
                [196, 138, 72],
                [222, 178, 108],
              ],
        ),
        h = (big ? 0.24 : 0.14) + r() * 0.2;
      for (let j = 0; j < (big ? 7 : 5); j++) {
        const g = r() * 6.28,
          s = 0.012 + r() * 0.016,
          l = h * (0.25 + r() * 0.6),
          p = [x + (r() - 0.5) * 0.16, y - 0.02, z + (r() - 0.5) * 0.16],
          a = [p[0] - Math.sin(g) * s, p[1], p[2] + Math.cos(g) * s],
          d = [p[0] + Math.sin(g) * s, p[1], p[2] - Math.cos(g) * s],
          o = [p[0] + Math.cos(g) * l, p[1] + h * (0.7 + r() * 0.5), p[2] + Math.sin(g) * l];
        m.tri(a, d, o, L.flat, c, 0.95);
        m.tri(d, a, o, L.flat, c, 0.8);
      }
    }
  };
  if (k !== 1) tuft(26, 1);
  m.fine(() => {
    if (k !== 1) tuft(Math.round(b.w * 13), 0);
    for (let i = 0; i < [60, 40, 90][k]; i++) {
      const [x, y, z] = at(1.1);
      if (k === 1) {
        const l = 0.12 + r() * 0.24,
          g = r() * 6.28;
        m.pole(
          [x, y + 0.01, z],
          [x + Math.cos(g) * l, y + 0.03 + r() * 0.05, z + Math.sin(g) * l],
          0.006,
          L.flat,
          pick(r, [
            [204, 160, 96],
            [176, 128, 78],
            [150, 96, 60],
          ]),
          3,
        );
      } else {
        const g = k === 2 ? 0.06 + r() * 0.12 : 0.025 + r() * 0.06;
        m.sub(x, y - 0.02, z, r() * 6.28, () =>
          m.box(
            -g,
            g,
            0,
            g * (0.5 + r() * 0.6),
            -g * 0.6,
            g * 0.6,
            k === 2 ? L.concrete : L.flat,
            pick(
              r,
              k === 2
                ? [
                    [204, 190, 178],
                    [186, 172, 164],
                    [196, 132, 104],
                  ]
                : [
                    [168, 144, 122],
                    [186, 162, 138],
                    [146, 122, 102],
                  ],
            ),
            { skip: 'u' },
          ),
        );
      }
    }
  });
};
T.kanta = (m, b, r) => {
  // cut baval lying dry: thin grey limbs, a low tangle of twigs, brown leaves
  const w = b.w / 2,
    d = b.d / 2,
    seg = (x, y, z, g, l, h, t, c, n) => {
      // one bent branch with side twigs
      let q = [x, y, z],
        a = g;
      for (let i = 1; i <= n; i++) {
        a += (r() - 0.5) * 0.7;
        const e = [q[0] + (Math.cos(a) * l) / n, Math.max(0.04, y + h * Math.sin((i / n) * 2.7) + (r() - 0.5) * 0.08), q[2] + (Math.sin(a) * l) / n];
        m.pole(q, e, t * (1.1 - i / n), t > 0.03 ? L.bark : L.flat, c, t > 0.03 ? 5 : 3);
        if (t > 0.012)
          for (let k = 0; k < 2; k++) seg(e[0], e[1], e[2], a + (k ? 1 : -1) * (0.5 + r() * 0.6), l * (0.28 + r() * 0.22), 0.1 + r() * 0.3, t * 0.42, c, 2);
        q = e;
      }
    },
    C = () =>
      pick(r, [
        [168, 136, 108],
        [190, 156, 124],
        [146, 112, 86],
      ]);
  for (let i = 0; i < 9; i++)
    seg((r() - 0.5) * w * 1.3, 0.05, (r() - 0.5) * d * 1.3, r() * 6.28, 1.6 + r() * 1.6, 0.25 + r() * 0.5, 0.03 + r() * 0.018, C(), 4);
  m.fine(() => {
    for (let i = 0; i < 520; i++) {
      const a = r() * 6.28,
        e = Math.sqrt(r()),
        x = Math.cos(a) * e * w,
        z = Math.sin(a) * e * d,
        y = 0.03 + r() * 0.75 * (1 - e * e * 0.9),
        s = 0.02 + r() * 0.03,
        g = r() * 6.28,
        p = [x - Math.cos(g) * s, y, z - Math.sin(g) * s],
        q = [x + Math.cos(g) * s, y + (r() - 0.5) * 0.05, z + Math.sin(g) * s],
        o = [x + (r() - 0.5) * 0.05, y + s * 2.2, z + (r() - 0.5) * 0.05],
        c = pick(r, [
          [190, 126, 66],
          [164, 106, 58],
          [206, 150, 86],
        ]);
      m.tri(p, q, o, L.flat, c, 0.9);
      m.tri(q, p, o, L.flat, c, 0.7);
    }
  });
};

/* ---------- the banyan's foot, trough, pipe, hand pump ---------- */
T.banyan = m => {
  // no platform here: roots and trodden earth, a little higher than the square
  m.lathe(
    [
      [5.6, -0.25],
      [4.6, 0.12],
      [3.7, 0.36],
      [2.9, 0.5],
      [0, 0.62],
    ],
    0,
    0,
    26,
    L.mud,
    [206, 172, 136],
    { ao: h => 0.82 + 0.18 * Math.min(Math.max(h, 0) / 0.4, 1) },
  );
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.2,
      q = 2.2 + (i % 3) * 0.7;
    m.pole([Math.cos(a) * 0.5, 1.0, Math.sin(a) * 0.5], [Math.cos(a) * q, 0.42, Math.sin(a) * q], 0.13, L.bark, [214, 198, 178], 6);
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      r = 1.6 + (i % 5) * 0.75,
      X = Math.cos(a) * r,
      Z = Math.sin(a) * r,
      h = 5.2 + (i % 4) * 0.7;
    m.pole([X * 1.05, h, Z * 1.05], [X, 0.3 + (i % 3) * 1.2, Z], 0.03 + (i % 4) * 0.012, L.bark, [255, 244, 230], 5);
  }
  for (const a of [0, Math.PI / 4]) m.sub(0, 0, 0, a, () => stop(m, -2.55, 2.55, -2.55, 2.55, { foot: 0 }));
};
// drinking trough for cattle, with its tap
T.trough = m => {
  m.box(-2.6, 2.6, 0, 0.72, -0.7, 0.7, L.concrete, [240, 234, 222], { ao0: 0.6 });
  m.box(-2.4, 2.4, 0.5, 0.725, -0.5, 0.5, L.flat, [52, 70, 66]);
  m.pole([2.9, 0, -0.4], [2.9, 1.3, -0.4], 0.04, L.flat, [70, 110, 150]);
  m.pole([2.9, 1.25, -0.4], [2.45, 1.2, -0.2], 0.03, L.flat, [70, 110, 150]);
};
// the old concrete pipe by the turn
T.pipe = m => {
  m.pole([-1.9, 0.5, 0], [1.9, 0.5, 0.3], 0.52, L.concrete, [226, 214, 196], 14);
  for (const s of [-1, 1])
    m.sub(s * 1.9, 0.5, 0.15 + s * 0.15, (s * Math.PI) / 2, () => {
      const p = (k, q, z) => [Math.sin((k / 14) * 6.2832) * q, Math.cos((k / 14) * 6.2832) * q, z];
      for (let i = 0; i < 14; i++) {
        m.tri([0, 0, -0.02], p(i + 1, 0.43, 0), p(i, 0.43, 0), L.flat, [34, 28, 24]);
        m.quad(p(i, 0.43, 0.01), p(i + 1, 0.43, 0.01), p(i + 1, 0.52, 0.01), p(i, 0.52, 0.01), L.flat, [196, 184, 166]);
      }
    });
};
T.handpump = m => {
  const c = [62, 104, 128];
  m.box(-0.9, 0.9, 0, 0.16, -0.9, 0.9, L.concrete, [236, 230, 218]);
  m.pole([0, 0.1, 0], [0, 1.05, 0], 0.09, L.flat, c, 8);
  m.pole([0, 0.85, 0], [0, 0.78, 0.42], 0.045, L.flat, c);
  m.box(-0.12, 0.12, 1.0, 1.25, -0.16, 0.16, L.flat, c);
  m.pole([0, 1.2, -0.1], [0, 0.75, -0.95], 0.03, L.flat, c);
};

/* ---------- what blocks the way ---------- */
SOLID.goga = SOLID.sikotar = SOLID.samadhi = SOLID.chamunda = steps;
SOLID.banyan = () => {};
SOLID.barn = (b, solid) => solid(b.w, 1.2);
SOLID.parlour = (b, solid) => solid(b.w, b.d - 1.4, 0, -0.7);
SOLID.tank = (b, solid) => {
  solid(3.4, 3.4);
  // the foot of the stair: vehicles keep off, people come close enough to climb
  solid(2.2, 2.2, 2.6, 5.0, 1);
  solid(0.3, 0.3, 2.6, 5.0);
};
SOLID.toran = (b, solid) => {
  for (const s of [-1, 1]) {
    solid(0.86, 0.86, s * 2.32);
    solid(1.5, 0.3, s * 3.4);
  }
};
SOLID.school = (b, solid) => {
  // the gate stands off the middle, and one leaf of it is shut
  walled(b, solid, 4.6, b.gate);
  solid(2.3, 0.2, b.gate - 1.15, b.d / 2);
  solid(18.4, 9.4, -8, 1.5);
  solid(18.4, 8.4, -6, -b.d / 2 + 5.2);
};
SOLID.dwar = (b, solid) => {
  const X = b.w / 2 - 0.32;
  for (const s of [-1, 1]) {
    solid(0.68, 0.56, s * X);
    solid(0.12, X - 0.4, s * (X - 0.22), -0.1 - (X - 0.4) / 2);
  }
};
SOLID.dhag = SOLID.kanta = (b, solid) => solid(b.w * 0.72, b.d * 0.72);

/* ---------- boards and milestones ---------- */
export function roadside(data, roads, add) {
  const turn = roads.near(roads.by.main, 291, 367).s, // where the road to the village leaves the main road
    at = (r, s, side, d) => beside(roads, r, s, side, d),
    // turned = for people who ride along the road's direction
    board = (id, r, s, side, d, turned, w, h, y0 = 1.5) => {
      const { x, y, z, ry } = at(r, s, side, d);
      add(x, y, (m, sign) => {
        m.at(x, z, -y, ry + (turned ? Math.PI : 0));
        onPosts(m, sign, id, w, h, y0);
      });
    };
  board('road1', 'main', turn - 70, 1, 4.6, 1, 2.6, 1.07);
  board('road0', 'main', turn + 75, -1, 4.6, 0, 2.6, 1.07);
  board('name', 'main', turn + 13, -1, 3.8, 1, 1.7, 0.65); // at the corner, between the main road and the pan parlour
  board('name', 'main', 27, 1, 5.2, 1, 1.9, 0.73);
  board('kh08', 'main', turn + 40, -1, 4.8, 0, 2.2, 0.56);
  board('slogan0', 'app', 330, -1, 4.0, 1, 2.6, 0.49, 1.2);
  for (const [id, r, s, turned] of [
    ['mile2', 'main', 420, 1],
    ['mile0', 'main', 1290, 0],
    ['mile1', 'main', 2100, 1],
    ['mile2', 'app', 120, 1],
  ]) {
    const { x, y, z, ry } = at(r, s, 1, roads.by[r].w / 2 + 1.3);
    add(x, y, (m, sign) => {
      m.at(x, z, -y, ry + (turned ? Math.PI : 0));
      milestone(m, id === 'mile0' ? [240, 196, 25] : [224, 123, 40]);
      for (const a of [0, Math.PI]) m.sub(0, 0, 0, a, () => sign(id, 0, 0.42, 0.115, 0.42, 0.36, m));
    });
  }
}

// earth banks, wire nets and water channels: long things that are built once. V.get(x, y) = the mesher for that spot
export function sides(scene, V, data, roads) {
  buildSides(scene, V, data, roads);
  buildDrains(V, data);
}

/* ---------- from far away ---------- */
// these can be seen from a long way off, so they are always there in full
export const ALWAYS = ['mandir', 'temple', 'goga', 'sikotar', 'toran', 'banyan', 'tank', 'mast', 'minar', 'chhatri', 'chamunda', 'home', 'maru'];
// the others are plain blocks then: height of one floor, height of what is on top, kind of front (see Shapes in town.js)
export const FAR = {
  shelter: [3, 1, 4],
  parlour: [3, 0.5, 4],
  school: [3.4, 0.6, 0],
  dairy: [3.4, 0.6, 0],
  panchayat: [3.6, 0.6, 0],
  anganwadi: [3.2, 0.6, 0],
  vijay: [3.3, 0.6, 0],
  haveli: [3.4, 0.8, 0],
  padoshi: [3.2, 0.6, 0],
  angan: [3.2, 0.6, 0],
  varando: [3, 0.5, 4],
  athkon: [3.2, 0.6, 0],
  vahan: [2.8, 0.4, 4],
  kothar: [2.6, 0.4, 0],
  bor: [2.4, 0.4, 0],
};
export const OPEN = [
  ...['toran', 'banyan', 'trough', 'pipe', 'handpump', 'niche', 'dwar', 'bench', 'thambh', 'kanta', 'dhag', 'thor', 'aakdo', 'thunth'],
  ...['falka', 'jhampo', 'khetar', 'vado', 'kaman', 'kundi', 'kuvo', 'home', 'maru', 'angan', 'vahan'],
]; // no buildings, or yards: left out of the map // no buildings: left out of the map
