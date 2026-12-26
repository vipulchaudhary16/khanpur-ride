// The town's ordinary buildings: shops with their goods, town houses, old houses, blocks, godowns, sheds and huts.
// Axes as in mesher.js: x along the front, y up, z towards the street. b.side: walls hidden by a neighbour (1 left, 2 right, 4 back).
import { L, WHITE, pick, dim, rng } from './mesher.js';
import {
  windowAt,
  doorAt,
  hole,
  charpai,
  pots,
  tankOn,
  dish,
  clothes,
  hayStack,
  wallRun,
  gatePosts,
  pillar,
  shutter,
  stairs,
  pickets,
  gable,
  PAINT,
  BAND,
  DOOR,
  IRON,
  WOOD,
  CEM,
} from './parts.js';
import { T } from './buildings.js';

const TOWN = [
    [246, 236, 214],
    [250, 244, 232],
    [244, 222, 190],
    [226, 236, 226],
    [214, 228, 238],
    [246, 214, 200],
    [236, 222, 238],
    [250, 232, 176],
    [232, 226, 214],
    [204, 226, 226],
    [248, 206, 170],
    [252, 250, 244],
    [226, 206, 188],
    [240, 196, 176],
    [198, 218, 200],
    [252, 226, 214],
  ],
  TRIM = [
    [250, 248, 242],
    [196, 84, 60],
    [70, 120, 160],
    [120, 74, 56],
    [92, 142, 116],
    [216, 160, 70],
    [244, 240, 230],
    [150, 96, 110],
  ],
  TIN = [
    [176, 184, 190],
    [104, 148, 186],
    [170, 120, 104],
    [190, 192, 190],
    [120, 160, 150],
  ];
export { TOWN, TRIM, TIN };

/* ---------- small things in and before a shop ---------- */
const BRIGHT = [
    [214, 48, 44],
    [240, 176, 36],
    [44, 110, 186],
    [52, 150, 84],
    [236, 110, 40],
    [250, 236, 210],
    [170, 50, 120],
    [30, 150, 170],
    [250, 214, 60],
    [120, 60, 40],
  ],
  SILK = [
    [190, 30, 70],
    [226, 90, 40],
    [40, 80, 170],
    [30, 130, 110],
    [236, 180, 50],
    [130, 40, 130],
    [240, 230, 220],
    [210, 60, 130],
    [70, 160, 190],
    [150, 20, 30],
  ],
  PALE = [
    [250, 250, 250],
    [210, 230, 246],
    [252, 236, 210],
    [226, 244, 226],
    [250, 214, 220],
    [200, 214, 240],
  ],
  FARM = [
    [60, 150, 70],
    [250, 226, 60],
    [230, 240, 240],
    [220, 70, 50],
    [40, 100, 170],
  ],
  STEELS = [
    [214, 218, 222],
    [190, 194, 200],
    [232, 234, 238],
    [206, 170, 90],
  ],
  SHOE = [
    [70, 46, 34],
    [34, 32, 34],
    [150, 100, 60],
    [190, 50, 60],
    [230, 226, 220],
    [60, 80, 120],
  ],
  FOOD = [
    [240, 176, 60],
    [226, 120, 40],
    [250, 214, 120],
    [200, 90, 40],
    [246, 236, 214],
    [170, 80, 40],
  ],
  VEG = [
    [196, 44, 36],
    [70, 130, 50],
    [236, 150, 50],
    [226, 220, 200],
    [120, 60, 110],
    [130, 170, 60],
    [214, 180, 110],
  ];
const glow = (m, a, b, c, d, t, k = 1) => m.quad(a, b, c, d, L.lit, t, k);
// shelves on a wall at z, looking forward: colour bands from afar, single things close by
const rack = (m, x0, x1, y0, y1, z, rows, cols, r, o = {}) => {
  const h = (y1 - y0) / rows,
    k = o.k || 0.62;
  for (let j = 0; j < rows; j++) {
    const a = y0 + j * h,
      t = pick(r, cols);
    glow(m, [x0, a, z + 0.02], [x1, a, z + 0.02], [x1, a + h, z + 0.02], [x0, a + h, z + 0.02], dim(t, 0.42), k);
  }
  m.fine(() => {
    for (let j = 0; j <= rows; j++) m.box(x0, x1, y0 + j * h - 0.02, y0 + j * h + 0.01, z, z + 0.24, L.flat, o.wood || [186, 150, 110], { skip: 'blru' });
    for (let j = 0; j < rows; j++) {
      const a = y0 + j * h + 0.012;
      for (let x = x0 + 0.03; x < x1 - 0.06;) {
        const w = (o.w || 0.13) * (0.7 + r() * 0.8),
          e = Math.min(x + w, x1 - 0.02),
          t = pick(r, cols),
          g = h * (o.h || 0.62) * (0.75 + r() * 0.35);
        if (r() < 0.93) {
          glow(m, [x, a, z + 0.2], [e - 0.012, a, z + 0.2], [e - 0.012, a + g, z + 0.2], [x, a + g, z + 0.2], t, 0.7);
          if (o.label && r() < 0.7)
            glow(
              m,
              [x + 0.01, a + g * 0.35, z + 0.203],
              [e - 0.022, a + g * 0.35, z + 0.203],
              [e - 0.022, a + g * 0.6, z + 0.203],
              [x + 0.01, a + g * 0.6, z + 0.203],
              pick(r, PALE),
              0.75,
            );
          m.quad([x, a + g, z + 0.2], [e - 0.012, a + g, z + 0.2], [e - 0.012, a + g, z + 0.04], [x, a + g, z + 0.04], L.flat, dim(t, 0.8), 0.7);
        }
        x = e;
      }
    }
  });
};
// counter from x0 to x1 with its front at z; glass = goods under glass
const counter = (m, x0, x1, y, z, t, r, goods) => {
  const h = 0.98,
    d = 0.5;
  if (!goods) m.box(x0, x1, y, y + h, z - d, z, L.planks, t, { ao0: 0.6, tt: [214, 200, 180] });
  else {
    m.box(x0, x1, y, y + 0.34, z - d, z, L.planks, t, { ao0: 0.6 });
    m.box(x0, x1, y + h - 0.04, y + h, z - d, z, L.flat, [206, 214, 216]);
    glow(m, [x0, y + 0.34, z - 0.06], [x1, y + 0.34, z - 0.06], [x1, y + h - 0.04, z - 0.3], [x0, y + h - 0.04, z - 0.3], dim(goods[0], 0.7), 0.8);
    m.fine(() => {
      for (const q of [x0, x1]) m.box(q - 0.015, q + 0.015, y + 0.34, y + h, z - 0.03, z, L.flat, [190, 194, 198], { skip: 'bu' });
      for (const [k, f] of [
        [0.42, 0.1],
        [0.68, 0.22],
      ]) {
        const n = Math.round((x1 - x0) / 0.2);
        for (let i = 0; i < n; i++) {
          const a = x0 + ((x1 - x0) * (i + 0.1)) / n,
            b = x0 + ((x1 - x0) * (i + 0.9)) / n;
          m.box(a, b, y + k, y + k + 0.07 + r() * 0.05, z - f - 0.16, z - f, L.lit, pick(r, goods), { skip: 'bu' });
        }
      }
    });
  }
};
// washing over a balcony rail or a line: sarees, shirts, towels, with a few folds
const WASH = [
  [236, 232, 224],
  [206, 214, 226],
  [170, 60, 54],
  [58, 92, 130],
  [222, 178, 96],
  [118, 74, 116],
  [92, 132, 104],
  [196, 120, 140],
  [70, 74, 88],
  [214, 200, 178],
  [150, 170, 190],
  [226, 206, 214],
];
const washing = (m, x0, x1, y, z, r) =>
  m.fine(() => {
    for (let x = x0 + r() * 0.3; x < x1 - 0.3;) {
      const w = Math.min(0.42 + r() * 0.75, x1 - x),
        h = 0.45 + r() * 0.6,
        t = pick(r, WASH),
        n = Math.max(2, Math.round(w / 0.16)),
        hem = r() < 0.35 ? pick(r, WASH) : null;
      for (let i = 0; i < n; i++) {
        const a = x + (w * i) / n,
          e = x + (w * (i + 1)) / n,
          p = (i % 2 ? 0.022 : 0) + 0.005,
          q = (i % 2 ? 0 : 0.022) + 0.005,
          k = i % 2 ? 0.92 : 1,
          s = 0.02 * Math.sin(i * 2.1 + x * 5);
        m.quad([a, y - h + s, z + p], [e, y - h + s, z + q], [e, y, z + 0.01], [a, y, z + 0.01], L.flat, dim(t, k), [0.82, 0.86, 1, 0.97]);
        m.quad(
          [e, y - h + s, z + q - 0.004],
          [a, y - h + s, z + p - 0.004],
          [a, y, z + 0.006],
          [e, y, z + 0.006],
          L.flat,
          dim(t, k * 0.85),
          [0.8, 0.8, 0.92, 0.92],
        );
        if (hem)
          m.quad(
            [a, y - h + s, z + p + 0.003],
            [e, y - h + s, z + q + 0.003],
            [e, y - h + 0.07 + s, z + q + 0.003],
            [a, y - h + 0.07 + s, z + p + 0.003],
            L.flat,
            hem,
            0.9,
          );
      }
      x += w + 0.06 + r() * 0.5;
    }
  });
// strips of little packets, hanging cloth, bags: things on a line under the lintel
const hang = (m, x0, x1, y, z, r, cols, o = {}) =>
  m.fine(() => {
    const s = o.step || 0.2;
    for (let x = x0 + s / 2; x < x1; x += s * (0.85 + r() * 0.4)) {
      if (r() < 0.12) continue;
      const w = (o.w || 0.09) * (0.8 + r() * 0.4),
        h = (o.h || 0.7) * (0.6 + r() * 0.6),
        t = pick(r, cols),
        q = z + (r() - 0.5) * 0.1;
      if (o.strips) {
        const n = Math.max(2, Math.round(h / 0.11));
        for (let i = 0; i < n; i++)
          m.quad(
            [x - w / 2, y - (i + 0.92) * 0.11, q],
            [x + w / 2, y - (i + 0.92) * 0.11, q],
            [x + w / 2, y - i * 0.11, q],
            [x - w / 2, y - i * 0.11, q],
            L.lit,
            i % 2 ? t : dim(t, 0.82),
            0.9,
          );
        m.quad([x + w / 2, y - h, q - 0.004], [x - w / 2, y - h, q - 0.004], [x - w / 2, y, q - 0.004], [x + w / 2, y, q - 0.004], L.flat, dim(t, 0.7), 0.7);
      } else {
        m.quad([x - w / 2, y - h, q], [x + w / 2, y - h, q], [x + w * 0.35, y, q], [x - w * 0.35, y, q], L.flat, t, [0.8, 0.85, 1, 1]);
        m.quad(
          [x + w / 2, y - h, q - 0.01],
          [x - w / 2, y - h, q - 0.01],
          [x - w * 0.35, y, q - 0.01],
          [x + w * 0.35, y, q - 0.01],
          L.flat,
          dim(t, 0.8),
          [0.8, 0.8, 0.9, 0.9],
        );
      }
    }
  });
const openSack = (m, x, y, z, t, s = 1) => {
  m.lathe(
    [
      [0.24 * s, y],
      [0.29 * s, y + 0.18 * s],
      [0.27 * s, y + 0.46 * s],
      [0.3 * s, y + 0.5 * s],
      [0.25 * s, y + 0.5 * s],
    ],
    x,
    z,
    9,
    L.lipan,
    [232, 220, 196],
    { ao: h => 0.6 + 0.4 * Math.min((h - y) / 0.3, 1) },
  );
  m.lathe(
    [
      [0.25 * s, y + 0.47 * s],
      [0.12 * s, y + 0.55 * s],
      [0, y + 0.58 * s],
    ],
    x,
    z,
    8,
    L.flat,
    t,
  );
};
const pileOfSacks = (m, x0, x1, y, z0, z1, high, r, t) => {
  const a = 0.78,
    b = 0.48,
    h = 0.24;
  for (let j = 0; j < high; j++)
    for (let x = x0 + (j % 2) * 0.12; x + a <= x1 + 0.05; x += a)
      for (let z = z0; z + b <= z1 + 0.05; z += b) {
        if (j === high - 1 && r() < 0.3) continue;
        const e = 0.03 + r() * 0.03,
          c = dim(t || [226, 216, 196], 0.88 + r() * 0.2);
        m.box(x + e, x + a - e, y + j * h, y + j * h + h - 0.02, z + e, z + b - e, L.lipan, c, { ao0: 0.62, skip: 'u' });
      }
};
const tyre = (m, x, y, z, R = 0.3) =>
  m.lathe(
    [
      [R * 0.62, y],
      [R, y + 0.03],
      [R, y + 0.13],
      [R * 0.62, y + 0.16],
    ],
    x,
    z,
    12,
    L.flat,
    [38, 37, 38],
  );
const stool = (m, x, y, z, t) => {
  m.box(x - 0.15, x + 0.15, y + 0.42, y + 0.45, z - 0.15, z + 0.15, L.flat, t);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      m.box(x + a * 0.13 - 0.015, x + a * 0.13 + 0.015, y, y + 0.42, z + b * 0.13 - 0.015, z + b * 0.13 + 0.015, L.flat, dim(t, 0.8), { skip: 'u' });
};
const bench = (m, x0, x1, y, z, t = WOOD) => {
  m.box(x0, x1, y + 0.4, y + 0.45, z - 0.16, z + 0.16, L.planks, t);
  for (const x of [x0 + 0.1, x1 - 0.1]) m.box(x - 0.03, x + 0.03, y, y + 0.4, z - 0.13, z + 0.13, L.planks, dim(t, 0.8), { skip: 'u' });
};
const crates = (m, x0, x1, y, z, r, cols) => {
  // vegetables on a slope of baskets and crates
  for (let j = 0; j < 3; j++) {
    const n = Math.max(1, Math.floor((x1 - x0) / 0.5));
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n + 0.03,
        b = a + (x1 - x0) / n - 0.06,
        q = y + 0.18 + j * 0.2,
        s = z - j * 0.42,
        t = pick(r, cols);
      m.box(a, b, y, q, s - 0.4, s, L.planks, [190, 150, 104], { skip: 'bu', ao0: 0.6 });
      m.quad([a + 0.03, q, s - 0.02], [b - 0.03, q, s - 0.02], [b - 0.06, q + 0.1, s - 0.2], [a + 0.06, q + 0.1, s - 0.2], L.lit, t, 0.9);
      m.quad([a + 0.06, q + 0.1, s - 0.2], [b - 0.06, q + 0.1, s - 0.2], [b - 0.03, q, s - 0.39], [a + 0.03, q, s - 0.39], L.lit, dim(t, 0.86), 0.9);
      m.fine(() => {
        // the pieces lie in rows, a little out of line
        const W = b - a - 0.14,
          R = 0.042 + r() * 0.012,
          c = Math.max(3, Math.floor(W / (R * 2.1)));
        for (let k = 0; k < c * 4; k++) {
          const u = a + 0.07 + ((k % c) + 0.5 + (r() - 0.5) * 0.5) * (W / c),
            v = s - 0.05 - (((k / c) | 0) + 0.5 + (r() - 0.5) * 0.4) * 0.078,
            e = q + 0.1 - Math.abs(s - 0.2 - v) * 0.5,
            k_ = R * (0.85 + r() * 0.3);
          m.lathe(
            [
              [k_, e - 0.02],
              [k_ * 0.86, e + k_ * 0.62],
              [0, e + k_ * 1.15],
            ],
            u,
            v,
            5,
            L.lit,
            dim(t, 0.76 + r() * 0.4),
            { turn: r() * 3 },
          );
        }
      });
    }
  }
};
const fan = (m, x, y, z) =>
  m.fine(() => {
    m.pole([x, y - 0.3, z], [x, y, z], 0.015, L.flat, [180, 180, 184], 4);
    m.box(x - 0.09, x + 0.09, y - 0.38, y - 0.29, z - 0.09, z + 0.09, L.flat, [150, 90, 60]);
    for (const a of [0.3, 2.4, 4.5])
      m.quad(
        [x, y - 0.33, z],
        [x + Math.cos(a) * 0.62, y - 0.33, z + Math.sin(a) * 0.62],
        [x + Math.cos(a + 0.2) * 0.62, y - 0.34, z + Math.sin(a + 0.2) * 0.62],
        [x + Math.cos(a + 1) * 0.08, y - 0.33, z + Math.sin(a + 1) * 0.08],
        L.flat,
        [150, 90, 60],
      );
  });

// a figure on a stand, dressed for show: pleated skirt with a border, blouse and a cloth over one shoulder
const figure = (m, x, z, r) => {
  const a = pick(r, SILK),
    b = pick(r, SILK),
    c = pick(r, SILK),
    gold = [222, 184, 92],
    skin = [224, 200, 176];
  m.lathe(
    [
      [0.11, 0],
      [0.11, 0.02],
      [0.02, 0.05],
      [0.02, 0.4],
    ],
    x,
    z,
    8,
    L.flat,
    IRON,
  );
  m.lathe(
    [
      [0.29, 0.3],
      [0.285, 0.36],
      [0.285, 0.36],
      [0.23, 0.66],
      [0.15, 0.96],
      [0.12, 1.05],
    ],
    x,
    z,
    16,
    L.flat,
    [gold, gold, a, a, dim(a, 0.92), dim(a, 0.86)],
    { ribs: [16, 0.09] },
  );
  m.lathe(
    [
      [0.118, 1.04],
      [0.115, 1.11],
    ],
    x,
    z,
    10,
    L.flat,
    skin,
  );
  m.lathe(
    [
      [0.122, 1.1],
      [0.15, 1.22],
      [0.155, 1.3],
      [0.13, 1.38],
      [0.055, 1.42],
    ],
    x,
    z,
    10,
    L.flat,
    b,
  );
  m.lathe(
    [
      [0.045, 1.41],
      [0.042, 1.47],
      [0.07, 1.51],
      [0.083, 1.58],
      [0.078, 1.66],
      [0.045, 1.71],
      [0, 1.72],
    ],
    x,
    z,
    9,
    L.flat,
    skin,
  );
  for (const s of [-1, 1]) m.pole([x + s * 0.15, 1.34, z], [x + s * 0.2, 1.02, z + 0.03], 0.032, L.flat, skin, 6);
  m.quad([x - 0.17, 0.98, z + 0.13], [x - 0.03, 0.94, z + 0.17], [x + 0.14, 1.41, z + 0.1], [x + 0.05, 1.43, z + 0.12], L.flat, c);
  m.quad([x + 0.16, 0.72, z - 0.19], [x + 0.02, 0.7, z - 0.21], [x + 0.03, 1.41, z - 0.1], [x + 0.14, 1.41, z - 0.08], L.flat, dim(c, 0.9));
};

/* ---------- what each trade keeps: inside from x0 to x1, floor y, ceiling Y, back wall zb, front z ---------- */
const TRADE = {
  kirana(m, x0, x1, y, Y, zb, z, r, out) {
    rack(m, x0, x1, y + 0.2, Y - 0.15, zb, 6, BRIGHT, r, { label: 1 });
    counter(m, x0 + 0.05, x1 - 0.85, y, z - 0.45, [150, 100, 66], r);
    hang(m, x0 + 0.1, x1 - 0.1, Y - 0.05, z - 0.12, r, BRIGHT, { strips: 1, step: 0.17, h: 0.75 });
    if (out > 0.7)
      for (let i = 0; i < 4; i++)
        openSack(
          m,
          x0 + 0.35 + i * 0.58,
          out > 1.2 ? 0 : y,
          z + 0.38,
          pick(r, [
            [226, 180, 80],
            [236, 226, 200],
            [170, 110, 60],
            [150, 160, 80],
            [214, 120, 60],
          ]),
          0.85,
        );
    m.fine(() => {
      for (let i = 0; i < 5; i++)
        m.lathe(
          [
            [0.07, y + 0.98],
            [0.075, y + 1.18],
            [0.05, y + 1.22],
            [0, y + 1.23],
          ],
          x0 + 0.25 + i * 0.19,
          z - 0.62,
          8,
          L.lit,
          pick(r, FOOD),
        );
    });
  },
  kapad(m, x0, x1, y, Y, zb, z, r, out) {
    rack(m, x0, x1, y + 0.2, Y - 0.1, zb, 7, SILK, r, { w: 0.34, h: 0.82 });
    m.box(x0 + 0.1, x1 - 0.1, y, y + 0.3, zb + 0.5, z - 0.7, L.flat, [240, 236, 228], { ao0: 0.6 });
    hang(m, x0 + 0.05, x1 - 0.05, Y - 0.02, z - 0.08, r, SILK, { step: 0.34, w: 0.32, h: 1.25 });
    if (out > 0.9)
      m.fine(() => {
        for (const s of [x0 + 0.3, x1 - 0.3]) figure(m, s, z + 0.35, r);
      });
  },
  dava(m, x0, x1, y, Y, zb, z, r) {
    rack(m, x0, x1, y + 0.2, Y - 0.1, zb, 8, PALE, r, { wood: [236, 238, 240], w: 0.1, h: 0.6, k: 0.9 });
    counter(m, x0 + 0.05, x1 - 0.8, y, z - 0.4, [226, 230, 234], r, PALE);
  },
  mobile(m, x0, x1, y, Y, zb, z, r) {
    glow(
      m,
      [x0, y + 0.3, zb + 0.03],
      [x1, y + 0.3, zb + 0.03],
      [x1, Y - 0.1, zb + 0.03],
      [x0, Y - 0.1, zb + 0.03],
      pick(r, [
        [40, 90, 180],
        [200, 40, 50],
        [30, 130, 120],
        [90, 50, 150],
      ]),
      0.8,
    );
    m.fine(() => {
      for (let i = 0; i < 4; i++) {
        const a = x0 + 0.1 + ((x1 - x0 - 0.2) * i) / 4;
        glow(
          m,
          [a, y + 1.1, zb + 0.05],
          [a + (x1 - x0) / 5, y + 1.1, zb + 0.05],
          [a + (x1 - x0) / 5, y + 2.1, zb + 0.05],
          [a, y + 2.1, zb + 0.05],
          pick(r, PALE),
          0.95,
        );
        glow(
          m,
          [a + 0.12, y + 1.25, zb + 0.06],
          [a + (x1 - x0) / 5 - 0.12, y + 1.25, zb + 0.06],
          [a + (x1 - x0) / 5 - 0.12, y + 1.95, zb + 0.06],
          [a + 0.12, y + 1.95, zb + 0.06],
          [30, 34, 44],
          0.95,
        );
      }
    });
    counter(m, x0 + 0.05, x1 - 0.8, y, z - 0.35, [30, 34, 40], r, [
      [40, 44, 54],
      [200, 204, 214],
      [60, 80, 130],
      [230, 230, 234],
    ]);
  },
  farsan(m, x0, x1, y, Y, zb, z, r, out) {
    rack(m, x0, x1, y + 1.0, Y - 0.1, zb, 4, FOOD, r, { w: 0.2 });
    counter(m, x0 + 0.05, x1 - 0.75, y, z - 0.12, [180, 60, 50], r, FOOD);
    if (out > 1.3)
      m.sub(x1 - 0.55, 0, z + 0.65, 0, () => {
        m.box(-0.4, 0.4, 0, 0.7, -0.35, 0.35, L.metal, [110, 104, 100], { ao0: 0.6 });
        m.lathe(
          [
            [0.1, 0.72],
            [0.3, 0.8],
            [0.36, 0.9],
            [0.33, 0.9],
            [0.1, 0.8],
            [0, 0.79],
          ],
          0,
          0,
          14,
          L.flat,
          [
            [40, 36, 34],
            [40, 36, 34],
            [70, 64, 60],
            [200, 130, 40],
            [214, 150, 50],
            [214, 150, 50],
          ],
        );
      });
  },
  lokhand(m, x0, x1, y, Y, zb, z, r, out) {
    rack(
      m,
      x0,
      x1,
      y + 0.2,
      Y - 0.3,
      zb,
      5,
      [
        [180, 60, 50],
        [60, 110, 170],
        [200, 200, 204],
        [230, 180, 60],
        [90, 90, 96],
      ],
      r,
      { w: 0.22 },
    );
    counter(m, x0 + 0.05, x1 - 1.0, y, z - 0.7, [120, 90, 70], r);
    m.fine(() => {
      for (let i = 0; i < 9; i++) {
        const t = pick(r, [
          [230, 230, 226],
          [90, 130, 180],
          [150, 100, 70],
          [60, 60, 64],
        ]);
        m.pole([x1 - 0.1 - i * 0.06, y, z - 0.35 + (i % 3) * 0.07], [x1 - 0.12 - i * 0.05, y + 2.3, z - 0.55], 0.025, L.flat, t, 6);
      }
      for (let i = 0; i < 4; i++) {
        const a = x0 + 0.35 + i * 0.5;
        m.lathe(
          [
            [0.17, Y - 0.62],
            [0.2, Y - 0.56],
            [0.2, Y - 0.5],
            [0.16, Y - 0.46],
          ],
          a,
          z - 0.2,
          10,
          L.flat,
          pick(r, BRIGHT),
        );
      }
    });
    if (out > 0.8)
      for (let i = 0; i < 3; i++)
        m.lathe(
          [
            [0.13, 0],
            [0.17, 0.3],
            [0.18, 0.32],
            [0.15, 0.3],
            [0.12, 0.06],
            [0, 0.05],
          ],
          x0 + 0.3 + i * 0.42,
          z + 0.35,
          10,
          L.flat,
          pick(r, BRIGHT),
        );
  },
  bij(m, x0, x1, y, Y, zb, z, r, out) {
    glow(m, [x0, y + 1.2, zb + 0.03], [x1, y + 1.2, zb + 0.03], [x1, Y - 0.1, zb + 0.03], [x0, Y - 0.1, zb + 0.03], [70, 130, 70], 0.7);
    pileOfSacks(
      m,
      x0 + 0.05,
      x1 - 1.2,
      y,
      zb + 0.1,
      zb + 1.1,
      6,
      r,
      pick(r, [
        [240, 240, 236],
        [250, 236, 150],
        [206, 226, 206],
      ]),
    );
    counter(m, x1 - 1.3, x1 - 0.1, y, z - 0.6, [70, 110, 80], r);
    hang(m, x0 + 0.2, x1 - 0.2, Y - 0.05, z - 0.1, r, FARM, { step: 0.42, w: 0.3, h: 0.45 });
    if (out > 1.1) pileOfSacks(m, x0, x0 + 1.7, 0, z + 0.25, z + 0.75, 3, r, [236, 232, 220]);
  },
  soni(m, x0, x1, y, Y, zb, z, r) {
    glow(m, [x0, y + 0.3, zb + 0.03], [x1, y + 0.3, zb + 0.03], [x1, Y - 0.1, zb + 0.03], [x0, Y - 0.1, zb + 0.03], [130, 24, 36], 0.85);
    m.fine(() => {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const a = x0 + 0.2 + i * ((x1 - x0 - 0.4) / 3),
            b = y + 0.95 + j * 0.5;
          m.box(a, a + (x1 - x0) / 4, b, b + 0.38, zb + 0.03, zb + 0.07, L.lit, [60, 14, 20], { skip: 'b' });
          for (let k = 0; k < 3; k++)
            m.box(a + 0.08 + k * 0.2, a + 0.13 + k * 0.2, b + 0.08, b + 0.3, zb + 0.07, zb + 0.09, L.lit, [250, 200, 80], { skip: 'b' });
        }
    });
    counter(m, x0 + 0.05, x1 - 0.7, y, z - 0.35, [90, 30, 30], r, [
      [250, 204, 90],
      [240, 190, 70],
      [250, 240, 220],
    ]);
  },
  cha(m, x0, x1, y, Y, zb, z, r, out) {
    rack(m, x0, x1, y + 1.1, Y - 0.2, zb, 3, FOOD, r, { w: 0.18 });
    counter(
      m,
      x0 + 0.05,
      x1 - 0.7,
      y,
      z - 0.1,
      pick(r, [
        [170, 60, 50],
        [60, 110, 150],
        [210, 180, 140],
      ]),
      r,
    );
    m.lathe(
      [
        [0.12, y + 1.0],
        [0.16, y + 1.06],
        [0.15, y + 1.2],
        [0.06, y + 1.27],
        [0, y + 1.29],
      ],
      x0 + 0.5,
      z - 0.32,
      10,
      L.flat,
      [186, 188, 192],
    );
    m.fine(() => {
      for (let i = 0; i < 6; i++)
        m.lathe(
          [
            [0.03, y + 0.98],
            [0.036, y + 1.07],
          ],
          x0 + 0.85 + (i % 3) * 0.09,
          z - 0.2 - ((i / 3) | 0) * 0.1,
          6,
          L.lit,
          [206, 130, 70],
        );
      for (let i = 0; i < 5; i++)
        m.lathe(
          [
            [0.07, y + 0.98],
            [0.075, y + 1.16],
            [0.05, y + 1.2],
            [0, y + 1.21],
          ],
          x1 - 1.7 + i * 0.18,
          z - 0.36,
          8,
          L.lit,
          pick(r, FOOD),
        );
    });
    if (out > 1.4) {
      bench(m, x0 + 0.1, x0 + 1.6, 0, z + 0.9);
      stool(m, x1 - 0.7, 0, z + 0.85, pick(r, BRIGHT));
      stool(m, x1 - 0.25, 0, z + 1.0, pick(r, BRIGHT));
    }
    hang(m, x0 + 0.1, x1 - 0.1, Y - 0.04, z - 0.1, r, BRIGHT, { strips: 1, step: 0.2, h: 0.5 });
  },
  vaal(m, x0, x1, y, Y, zb, z, r) {
    m.quad(
      [x0 + 0.15, y + 0.95, zb + 0.05],
      [x1 - 0.15, y + 0.95, zb + 0.05],
      [x1 - 0.15, y + 2.0, zb + 0.05],
      [x0 + 0.15, y + 2.0, zb + 0.05],
      L.glass,
      [0, 0, 0],
    );
    m.box(x0 + 0.15, x1 - 0.15, y + 0.86, y + 0.92, zb + 0.03, zb + 0.35, L.flat, [230, 230, 232]);
    rack(m, x0 + 0.15, x1 - 0.15, y + 2.05, Y - 0.05, zb, 1, BRIGHT, r, { w: 0.1 });
    for (const a of [0.3, 0.7]) {
      const x = x0 + (x1 - x0) * a;
      m.box(x - 0.24, x + 0.24, y + 0.42, y + 0.55, zb + 0.75, zb + 1.2, L.flat, [120, 26, 32]);
      m.box(x - 0.24, x + 0.24, y + 0.55, y + 1.15, zb + 1.18, zb + 1.28, L.flat, [120, 26, 32]);
      m.pole([x, y, zb + 1], [x, y + 0.42, zb + 1], 0.05, L.flat, [180, 184, 188], 6);
    }
  },
  darji(m, x0, x1, y, Y, zb, z, r) {
    rack(m, x0, x1, y + 1.3, Y - 0.1, zb, 3, SILK, r, { w: 0.3, h: 0.8 });
    for (const a of [0.28, 0.72]) {
      const x = x0 + (x1 - x0) * a;
      m.box(x - 0.5, x + 0.5, y + 0.7, y + 0.75, z - 1.3, z - 0.8, L.planks, [170, 120, 80]);
      for (const s of [-1, 1]) m.box(x + s * 0.42 - 0.02, x + s * 0.42 + 0.02, y, y + 0.7, z - 1.2, z - 0.9, L.flat, [30, 30, 32]);
      m.fine(() => {
        m.box(x - 0.24, x + 0.2, y + 0.98, y + 1.05, z - 1.1, z - 1.0, L.flat, [24, 24, 26]);
        m.box(x + 0.1, x + 0.2, y + 0.75, y + 0.98, z - 1.1, z - 1.0, L.flat, [24, 24, 26]);
        m.box(x - 0.24, x - 0.18, y + 0.8, y + 0.98, z - 1.09, z - 1.01, L.flat, [24, 24, 26]);
      });
    }
    hang(
      m,
      x0 + 0.1,
      x1 - 0.1,
      Y - 0.05,
      z - 0.12,
      r,
      [
        [240, 240, 240],
        [90, 130, 190],
        [190, 60, 70],
        [230, 200, 120],
        [60, 70, 90],
      ],
      { step: 0.44, w: 0.42, h: 0.8 },
    );
  },
  chappal(m, x0, x1, y, Y, zb, z, r) {
    rack(m, x0, x1, y + 0.2, Y - 0.1, zb, 8, SHOE, r, { w: 0.24, h: 0.42, wood: [236, 232, 224] });
    hang(m, x0 + 0.05, x1 - 0.05, Y - 0.04, z - 0.1, r, SHOE, { step: 0.24, w: 0.16, h: 0.4 });
    m.box(x0 + 0.3, x1 - 0.3, y, y + 0.42, z - 1.4, z - 1.05, L.flat, [120, 30, 36]);
  },
  chopdi(m, x0, x1, y, Y, zb, z, r) {
    rack(m, x0, x1, y + 0.2, Y - 0.1, zb, 7, BRIGHT.concat(PALE), r, { w: 0.05, h: 0.8 });
    counter(m, x0 + 0.05, x1 - 0.8, y, z - 0.4, [70, 100, 140], r, PALE);
    hang(m, x0 + 0.2, x1 - 0.2, Y - 0.05, z - 0.1, r, BRIGHT, { step: 0.4, w: 0.3, h: 0.42 });
  },
  vij(m, x0, x1, y, Y, zb, z, r) {
    rack(
      m,
      x0,
      x1,
      y + 0.2,
      Y - 0.35,
      zb,
      5,
      [
        [230, 230, 232],
        [40, 80, 150],
        [220, 60, 50],
        [240, 200, 80],
      ],
      r,
      { w: 0.2, label: 1 },
    );
    counter(m, x0 + 0.05, x1 - 0.8, y, z - 0.45, [60, 90, 130], r);
    for (let i = 0; i < 3; i++) fan(m, x0 + 0.7 + i * 0.9, Y, z - 0.9);
    m.fine(() => {
      for (let i = 0; i < 5; i++)
        m.lathe(
          [
            [0, Y - 0.32],
            [0.045, Y - 0.28],
            [0.05, Y - 0.22],
            [0.02, Y - 0.15],
          ],
          x0 + 0.3 + i * 0.35,
          z - 0.14,
          8,
          L.lamp,
          [255, 244, 210],
        );
    });
  },
  garage(m, x0, x1, y, Y, zb, z, r, out) {
    m.quad([x0, y, zb + 0.03], [x1, y, zb + 0.03], [x1, Y, zb + 0.03], [x0, Y, zb + 0.03], L.oldplaster, [120, 110, 100], 0.6);
    rack(
      m,
      x0,
      x1,
      y + 1.2,
      Y - 0.2,
      zb,
      3,
      [
        [60, 60, 64],
        [180, 60, 50],
        [40, 80, 150],
        [220, 180, 60],
      ],
      r,
      { w: 0.17 },
    );
    for (let i = 0; i < 4; i++) tyre(m, x0 + 0.4, y + i * 0.165, z - 0.5);
    for (let i = 0; i < 3; i++) tyre(m, x1 - 0.42, y + i * 0.165, zb + 0.7, 0.34);
    m.fine(() => {
      for (let i = 0; i < 5; i++)
        m.sub(x0 + 0.4 + i * 0.62, Y - 0.62, z - 0.1, 0, () => {
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * 6.283,
              b = ((k + 1) / 10) * 6.283;
            m.quad(
              [Math.cos(a) * 0.19, Math.sin(a) * 0.19 + 0.3, 0],
              [Math.cos(a) * 0.28, Math.sin(a) * 0.28 + 0.3, 0],
              [Math.cos(b) * 0.28, Math.sin(b) * 0.28 + 0.3, 0],
              [Math.cos(b) * 0.19, Math.sin(b) * 0.19 + 0.3, 0],
              L.flat,
              [40, 39, 40],
            );
          }
        });
    });
    if (out > 1.2) {
      tyre(m, x1 - 0.3, 0, z + 0.5);
      tyre(m, x1 - 0.3, 0.165, z + 0.5);
      m.box(x0 + 0.1, x0 + 0.7, 0, 0.4, z + 0.3, z + 0.65, L.metal, [170, 50, 44]);
    }
  },
  dudh(m, x0, x1, y, Y, zb, z, r, out) {
    glow(m, [x0, y + 0.3, zb + 0.03], [x1, y + 0.3, zb + 0.03], [x1, Y - 0.1, zb + 0.03], [x0, Y - 0.1, zb + 0.03], [206, 226, 240], 0.8);
    m.box(x0 + 0.1, x0 + 0.85, y, y + 1.85, zb + 0.1, zb + 0.75, L.flat, [240, 242, 246], { ao0: 0.7 });
    counter(m, x0 + 1.0, x1 - 0.15, y, z - 0.45, [230, 232, 236], r, [
      [250, 250, 246],
      [250, 236, 180],
      [206, 226, 240],
    ]);
    for (let i = 0; i < 3; i++)
      if (out > 0.8)
        m.lathe(
          [
            [0.17, 0],
            [0.18, 0.42],
            [0.1, 0.52],
            [0.1, 0.6],
            [0.13, 0.62],
            [0, 0.66],
          ],
          x0 + 0.3 + i * 0.42,
          z + 0.35,
          11,
          L.flat,
          [198, 202, 208],
        );
  },
  shak(m, x0, x1, y, Y, zb, z, r, out) {
    rack(m, x0, x1, y + 0.2, Y - 0.3, zb, 4, VEG, r, { w: 0.4, h: 0.6 });
    crates(m, x0 + 0.05, x1 - 0.7, out > 0.9 ? 0 : y, z + (out > 0.9 ? 0.55 : -0.05), r, VEG);
    m.fine(() => {
      // bunches of bananas
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 6; k++)
          m.pole(
            [x1 - 0.4 - i * 0.4 + Math.cos(k) * 0.09, Y - 0.45 - k * 0.05, z - 0.15 + Math.sin(k) * 0.09],
            [x1 - 0.4 - i * 0.4, Y - 0.25 - k * 0.05, z - 0.15],
            0.022,
            L.lit,
            [240, 206, 60],
            5,
          );
    });
  },
  lot(m, x0, x1, y, Y, zb, z, r) {
    m.quad([x0, y, zb + 0.03], [x1, y, zb + 0.03], [x1, Y, zb + 0.03], [x0, Y, zb + 0.03], L.oldplaster, [226, 220, 210], 0.6);
    const c = (x0 + x1) / 2;
    m.box(c - 0.7, c + 0.5, y, y + 1.0, zb + 0.7, zb + 1.5, L.metal, [70, 110, 80], { ao0: 0.6 });
    m.lathe(
      [
        [0.12, y + 1.0],
        [0.45, y + 1.55],
        [0.45, y + 1.65],
      ],
      c - 0.2,
      zb + 1.1,
      4,
      L.flat,
      [150, 154, 158],
      { turn: 0.785 },
    );
    pileOfSacks(m, x0 + 0.05, x0 + 0.95, y, zb + 0.1, zb + 1.2, 4, r, [244, 240, 232]);
    counter(m, x1 - 1.1, x1 - 0.1, y, z - 0.5, [150, 110, 76], r);
  },
  vasan(m, x0, x1, y, Y, zb, z, r, out) {
    rack(m, x0, x1, y + 0.2, Y - 0.1, zb, 5, STEELS, r, { w: 0.28, h: 0.75 });
    m.fine(() => {
      for (let i = 0; i < 9; i++)
        m.lathe(
          [
            [0.02, Y - 0.42],
            [0.13, Y - 0.36],
            [0.15, Y - 0.22],
            [0.1, Y - 0.14],
            [0.12, Y - 0.1],
          ],
          x0 + 0.2 + i * 0.36,
          z - 0.12,
          9,
          L.flat,
          pick(r, STEELS),
          { shine: 1 },
        );
    });
    if (out > 0.7)
      for (let i = 0; i < 4; i++) {
        m.lathe(
          [
            [0.12, 0],
            [0.2, 0.06],
            [0.25, 0.2],
            [0.24, 0.3],
            [0.15, 0.39],
            [0.2, 0.46],
          ],
          x0 + 0.35 + i * 0.55,
          z + 0.35,
          14,
          L.flat,
          pick(r, STEELS),
          { shine: 1 },
        );
        m.lathe(
          [
            [0.2, 0.46],
            [0.16, 0.42],
            [0, 0.3],
          ],
          x0 + 0.35 + i * 0.55,
          z + 0.35,
          10,
          L.flat,
          [
            [150, 152, 156],
            [70, 70, 74],
            [30, 30, 34],
          ],
        );
      }
  },
  photo(m, x0, x1, y, Y, zb, z, r) {
    glow(m, [x0, y + 0.3, zb + 0.03], [x1, y + 0.3, zb + 0.03], [x1, Y - 0.1, zb + 0.03], [x0, Y - 0.1, zb + 0.03], [226, 216, 200], 0.75);
    m.fine(() => {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) {
          const a = x0 + 0.15 + i * ((x1 - x0 - 0.3) / 4),
            w = (x1 - x0) / 5,
            b = y + 1.0 + j * 0.75;
          m.box(a, a + w, b, b + 0.6, zb + 0.03, zb + 0.07, L.flat, [150, 104, 50], { skip: 'b' });
          glow(
            m,
            [a + 0.05, b + 0.05, zb + 0.075],
            [a + w - 0.05, b + 0.05, zb + 0.075],
            [a + w - 0.05, b + 0.55, zb + 0.075],
            [a + 0.05, b + 0.55, zb + 0.075],
            pick(r, [
              [120, 150, 180],
              [180, 140, 110],
              [140, 160, 120],
              [90, 80, 90],
            ]),
            0.9,
          );
        }
    });
    counter(m, x0 + 0.05, x1 - 0.8, y, z - 0.45, [90, 70, 60], r);
  },
};
export const TRADES = Object.keys(TRADE);

/* ---------- parts of a town building ---------- */
// what the sides without a street are made of: 0 painted like the front, 1 bare cement, 2 bare brick between concrete posts.
// It rolls its own dice; the simple far shape asks the same question, so both agree
export const bareOf = b => {
  if (b.own?.wall) return 0; // somebody has seen its colour
  if (b.t !== 'dukan' && b.t !== 'ghar' && b.t !== 'flats') return 0;
  const r = rng(b.s * 17 + 5)();
  return r < 0.27 ? 1 : r < 0.46 ? 2 : 0;
};
// the bare material itself: weathered cement or a fresher skim of it, or brick (the far shape knows them as 3, 1 and 2)
const bareSkin = (b, k) => (k === 2 ? [L.brick, [255, 244, 234]] : b.s & 1 ? [L.concrete, [255, 250, 240]] : [L.plaster, [186, 180, 168]]);
const PIPE = [
  [186, 185, 178],
  [146, 150, 154],
  [168, 160, 146],
  [120, 90, 70],
];
// pipes, wires, a cooler: what gathers on the side of a house over the years. lv: heights of the floor slabs
const clutter = (m, len, y0, y1, r, vents, lv) =>
  m.fine(() => {
    const t = pick(r, PIPE);
    // rain pipe from the roof, with its clamps
    if (len > 1.4 && r() < 0.75) {
      const x = (r() < 0.5 ? -1 : 1) * (len - 0.28);
      m.pole([x, 0.25, 0.07], [x, y1 + 0.1, 0.07], 0.045, L.flat, t, 6);
      m.pole([x, 0.27, 0.07], [x + (x > 0 ? -0.14 : 0.14), 0.1, 0.16], 0.045, L.flat, t, 6);
      for (let y = 1.2; y < y1; y += 1.6) m.box(x - 0.075, x + 0.075, y, y + 0.05, 0, 0.12, L.flat, dim(t, 0.7), { skip: 'bu' });
    }
    // waste pipe under the little bathroom windows
    const done = [];
    for (const [x, y] of vents) {
      if (done.some(q => Math.abs(q - x) < 0.8)) continue;
      done.push(x);
      m.pole([x + 0.42, 0.1, 0.09], [x + 0.42, y1 + 0.6, 0.09], 0.05, L.flat, t, 7);
      m.pole([x + 0.42, y1 + 0.6, 0.09], [x + 0.42, y1 + 0.68, 0.09], 0.075, L.flat, dim(t, 0.8), 7);
      for (const f of lv) if (f < y) m.pole([x + 0.42, f + 0.35, 0.09], [x - 0.3, f + 0.5, 0.05], 0.03, L.flat, t, 5);
    }
    // wire to the next pole, tacked along the wall; meter box
    if (r() < 0.55) {
      const y = Math.min(y1 - 0.5, 2.75 + r() * 0.5);
      for (let i = 0; i < 4; i++) {
        const a = -len + (len * i) / 2,
          e = -len + (len * (i + 1)) / 2,
          s = 0.05;
        m.pole([a, y - (i % 2) * s, 0.02], [e, y - ((i + 1) % 2) * s, 0.02], 0.009, L.flat, [30, 30, 32], 3);
      }
      const x = (r() - 0.5) * len * 1.2;
      m.box(x - 0.16, x + 0.16, 1.45, 1.9, 0, 0.13, L.flat, [196, 198, 196], { skip: 'b', ao0: 0.85 });
      m.box(x - 0.1, x + 0.1, 1.66, 1.82, 0.13, 0.134, L.flat, [58, 62, 66], { skip: 'b' });
      m.pole([x, 1.9, 0.03], [x, y, 0.03], 0.014, L.flat, [40, 40, 42], 4);
    }
    // air cooler or the outer half of an air conditioner on its bracket
    if (y1 > 3 && r() < 0.42) {
      const f = lv.length > 1 ? lv[(r() * (lv.length - 1)) | 0] : 0.4,
        x = (r() - 0.5) * len * 1.1,
        y = f + 1.75;
      if (y + 0.8 < y1) {
        if (r() < 0.55) {
          m.box(x - 0.42, x + 0.42, y, y + 0.58, 0.06, 0.36, L.flat, [226, 226, 220], { ao0: 0.8 });
          m.box(x - 0.36, x + 0.12, y + 0.06, y + 0.52, 0.36, 0.366, L.flat, [74, 76, 80], { skip: 'b' });
          for (const s of [-0.3, 0.3]) m.box(x + s - 0.02, x + s + 0.02, y - 0.22, y, 0, 0.34, L.flat, [120, 80, 60], { skip: 'b' });
        } else {
          m.box(
            x - 0.36,
            x + 0.36,
            y - 0.1,
            y + 0.72,
            0.04,
            0.62,
            L.flat,
            pick(r, [
              [190, 196, 200],
              [206, 214, 206],
              [120, 150, 176],
            ]),
            { ao0: 0.75 },
          );
          m.box(x - 0.28, x + 0.28, y, y + 0.62, 0.62, 0.626, L.hay, [220, 200, 150], { skip: 'b', ao0: 0.85 });
          for (const s of [-0.28, 0.28]) m.pole([x + s, y - 0.12, 0.56], [x + s, y - 0.62, 0.02], 0.018, L.flat, [90, 70, 60], 4);
        }
      }
    }
  });
const outside = (m, b, y0, y1, l, t, o = {}) => {
  // the three walls that are not the front
  const w = b.w / 2,
    d = b.d / 2,
    { r, c } = o,
    lv = o.lv || [],
    bare = bareOf(b),
    side = (len, s, painted) => {
      const hs = [],
        vents = [],
        k = painted ? 0 : bare,
        [l2, t0] = k ? bareSkin(b, k) : [l, t],
        t2 = k ? dim(t0, 0.9 + r() * 0.12) : t,
        n = Math.max(1, Math.round((2 * len) / 3.3)),
        q = (2 * len) / n;
      if (c && len > 1.3 && !painted)
        for (let y = y0; y < y1 - 2; y += 3.1)
          for (let i = 0; i < n; i++) {
            const x = -len + (i + 0.5) * q + (r() - 0.5) * 0.3,
              g = r();
            if (g < 0.5) hs.push(hole(x, y + 1.05, 0.85, 1.05));
            else if (g < 0.68) {
              hs.push({ ...hole(x, y + 1.95, 0.5, 0.42), vent: 1 });
              vents.push([x, y + 1.95]);
            }
          }
      m.wall(-len, len, y0, y1, 0, l2, t2, hs, {
        u: s,
        ...(k ? { band: 0.42, bl: L.concrete, bt: [206, 198, 184] } : o.band ? { band: o.band, bt: o.bt, bl: L.plaster } : {}),
      });
      hs.forEach(h =>
        h.vent
          ? windowAt(m, (h.x0 + h.x1) / 2, h.y0, 0.5, 0.42, 0, r, { ...c, wall: t2, shade: false })
          : windowAt(m, (h.x0 + h.x1) / 2, h.y0, 0.85, 1.05, 0, r, { ...c, wall: k ? [206, 200, 190] : c.wall }),
      );
      if (k === 2) {
        // the concrete frame that holds the bricks
        const g = [198, 192, 182];
        for (let i = 0; i <= n; i++) {
          const x = Math.min(Math.max(-len + i * q, -len + 0.14), len - 0.14);
          m.quad([x - 0.14, y0, 0.025], [x + 0.14, y0, 0.025], [x + 0.14, y1, 0.025], [x - 0.14, y1, 0.025], L.concrete, g, [0.65, 0.65, 0.95, 0.95], {
            u: i * 0.37,
          });
        }
        for (const y of lv) m.box(-len, len, y - 0.2, y + 0.12, 0, 0.045, L.concrete, g, { skip: 'b' });
      } else if (len > 1.6)
        m.fine(() => lv.forEach(y => m.box(-len, len, y - 0.05, y + 0.08, 0, 0.022, k ? L.concrete : l2, dim(t2, k ? 0.92 : 0.9), { skip: 'b' })));
      if (c && !painted) clutter(m, len, y0, y1, r, vents, lv);
    };
  if (!(b.side & 2)) m.sub(w, 0, 0, Math.PI / 2, () => side(d, 0.3, b.side & 16));
  else if (o.tops) m.sub(w, 0, 0, Math.PI / 2, () => m.wall(-d, d, y1 - 3.2, y1, 0, l, t));
  if (!(b.side & 1)) m.sub(-w, 0, 0, -Math.PI / 2, () => side(d, 0.7, b.side & 8));
  else if (o.tops) m.sub(-w, 0, 0, -Math.PI / 2, () => m.wall(-d, d, y1 - 3.2, y1, 0, l, t));
  if (!(b.side & 4)) m.sub(0, 0, -d, Math.PI, () => side(w, 0.1, b.side & 32));
};
const rail = (m, x0, x1, y, z, t, kind, r) => {
  // front of a balcony
  if (kind === 0) {
    // steel bars
    m.box(x0, x1, y + 0.92, y + 0.97, z - 0.03, z + 0.03, L.flat, [206, 208, 212]);
    for (const h of [0.2, 0.44, 0.68]) m.box(x0, x1, y + h, y + h + 0.025, z - 0.015, z + 0.015, L.flat, [200, 202, 208], { skip: 'u' });
    m.fine(() => {
      const n = Math.max(1, Math.round((x1 - x0) / 0.9));
      for (let i = 0; i <= n; i++)
        m.box(x0 + ((x1 - x0) * i) / n - 0.02, x0 + ((x1 - x0) * i) / n + 0.02, y, y + 0.95, z - 0.02, z + 0.02, L.flat, [190, 192, 198], { skip: 'u' });
    });
  } else if (kind === 1) {
    // plain wall with a coloured band
    m.box(x0, x1, y, y + 0.86, z - 0.06, z + 0.05, L.plaster, t, { ao0: 0.85 });
    m.box(x0, x1, y + 0.86, y + 0.93, z - 0.1, z + 0.09, L.plaster, dim(t, 0.86));
  } else {
    // pillars of cement in the shape of a vase
    m.box(x0, x1, y + 0.78, y + 0.88, z - 0.1, z + 0.1, L.plaster, t);
    m.box(x0, x1, y, y + 0.1, z - 0.09, z + 0.09, L.plaster, t);
    const n = Math.max(2, Math.round((x1 - x0) / 0.24));
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
      m.box(x - 0.045, x + 0.045, y + 0.1, y + 0.78, z - 0.045, z + 0.045, L.plaster, dim(t, 0.95), { skip: 'u' });
      m.fine(() => m.box(x - 0.075, x + 0.075, y + 0.22, y + 0.44, z - 0.075, z + 0.075, L.plaster, t));
    }
  }
};
// one upper floor of the front, from y up to y + h
const storey = (m, b, y, h, c, r, k) => {
  const w = b.w / 2,
    d = b.d / 2,
    { wall, trim } = c;
  if (k === 0) {
    // balcony that stands out over the street
    const o = Math.min(1.0, Math.max(0.55, b.free * 0.4)),
      dw = w > 1.6 ? 0.95 : 0.8,
      dx = w > 2 ? -w * 0.35 : 0,
      hs = [hole(dx, y + 0.12, dw, 2.1)];
    if (w > 1.9) hs.push(hole(w * 0.45, y + 0.95, Math.min(1.25, w * 0.6), 1.2));
    m.wall(-w, w, y, y + h, d, L.plaster, wall, hs, { u: r() });
    doorAt(m, dx, y + 0.12, dw, 2.1, d, r, { ...c, open: false });
    if (w > 1.9) windowAt(m, w * 0.45, y + 0.95, Math.min(1.25, w * 0.6), 1.2, d, r, { ...c, shade: false });
    m.box(-w, w, y - 0.02, y + 0.12, d, d + o, L.concrete, [244, 240, 232], { ao0: 0.8, lt: L.floor, skip: 'b' });
    rail(m, -w + 0.04, w - 0.04, y + 0.12, d + o - 0.08, trim, c.rail, r);
    for (const s of [-1, 1])
      m.box(s * w - 0.05 - (s > 0 ? 0.04 : -0.04), s * w + 0.05 - (s > 0 ? 0.04 : -0.04), y + 0.12, y + 1.02, d, d + o - 0.04, L.plaster, trim, { skip: 'u' });
    if (r() < 0.4) washing(m, -w + 0.3, w - 0.3, y + 1.1, d + o - 0.03, r);
  } else if (k === 1) {
    // windows with shade slabs
    const n = Math.max(1, Math.round(b.w / 2.3)),
      W = Math.min(1.2, (b.w / n) * 0.55),
      hs = [];
    for (let i = 0; i < n; i++) hs.push(hole(-w + ((i + 0.5) * b.w) / n, y + 0.95, W, 1.25));
    m.wall(-w, w, y, y + h, d, L.plaster, wall, hs, { u: r() });
    hs.forEach(q => windowAt(m, (q.x0 + q.x1) / 2, q.y0, W, 1.25, d, r, c));
    m.box(-w, w, y - 0.02, y + 0.12, d, d + 0.07, L.plaster, trim, { skip: 'b' });
    if (r() < 0.3)
      m.fine(() => {
        const x = hs[0].x0 - 0.1;
        m.box(x - 0.75, x - 0.05, y + 0.5, y + 1.0, d + 0.05, d + 0.38, L.flat, [226, 226, 222]);
        m.box(x - 0.7, x - 0.3, y + 0.55, y + 0.95, d + 0.38, d + 0.385, L.flat, [70, 72, 76], { skip: 'b' });
      });
  } else if (k === 2) {
    // glass front in metal strips, as on newer shops
    m.box(-w, w, y - 0.02, y + 0.35, d - 0.15, d + 0.05, L.plaster, trim);
    m.quad(
      [-w + 0.1, y + 0.35, d],
      [w - 0.1, y + 0.35, d],
      [w - 0.1, y + h - 0.3, d],
      [-w + 0.1, y + h - 0.3, d],
      L.glass,
      r() < 0.6 ? [150, 0, 0] : [0, 0, 0],
    );
    m.box(-w, w, y + h - 0.3, y + h, d - 0.15, d + 0.05, L.plaster, wall);
    for (const s of [-1, 1]) m.box(s > 0 ? w - 0.12 : -w, s > 0 ? w : -w + 0.12, y + 0.35, y + h - 0.3, d - 0.15, d + 0.05, L.plaster, wall);
    const n = Math.max(2, Math.round(b.w / 1.05));
    for (let i = 1; i < n; i++)
      m.box(-w + (b.w * i) / n - 0.03, -w + (b.w * i) / n + 0.03, y + 0.35, y + h - 0.3, d - 0.02, d + 0.05, L.flat, [196, 200, 206], { skip: 'btu' });
    for (const g of [0.36, 0.7]) m.box(-w + 0.1, w - 0.1, y + h * g, y + h * g + 0.06, d - 0.02, d + 0.05, L.flat, [196, 200, 206], { skip: 'b' });
  } else {
    // pierced screen over a passage
    m.wall(-w, w, y, y + h, d, L.plaster, wall, [hole(0, y + 0.6, b.w - 0.7, h - 1.1)], { u: r() });
    m.quad(
      [-w + 0.35, y + 0.6, d - 0.1],
      [w - 0.35, y + 0.6, d - 0.1],
      [w - 0.35, y + h - 0.5, d - 0.1],
      [-w + 0.35, y + h - 0.5, d - 0.1],
      L.flat,
      [60, 54, 52],
      0.7,
    );
    pickets(m, -w + 0.4, w - 0.4, y + 0.6, y + h - 0.5, d - 0.04, trim, 0.2, 0.035);
    for (const g of [0.36, 0.6]) m.box(-w + 0.35, w - 0.35, y + h * g, y + h * g + 0.08, d - 0.08, d, L.flat, trim, { skip: 'b' });
  }
};
const rooftop = (m, b, y, c, r) => {
  const w = b.w / 2,
    d = b.d / 2;
  m.box(-w - 0.02, w + 0.02, y, y + 0.14, -d - 0.02, d + 0.12, L.concrete, [236, 230, 220], { ao0: 0.85, skip: 'u' });
  const h = c.par ?? 0.7,
    e = 0.1,
    q = y + 0.14;
  if (h) {
    m.box(-w, w, q, q + h, d - e, d + 0.05, L.plaster, c.wall, { ao0: 0.85 });
    m.box(-w - 0.02, w + 0.02, q + h, q + h + 0.06, d - e - 0.03, d + 0.1, L.plaster, c.trim);
    const k = bareOf(b),
      [l, t] = k ? bareSkin(b, k) : [L.plaster, c.wall];
    for (const s of [-1, 1])
      if (!(b.side & (s < 0 ? 1 : 2)) || r() < 0.6) m.box(s > 0 ? w - e : -w, s > 0 ? w : -w + e, q, q + h, -d, d - e, l, t, { ao0: 0.85 });
    m.box(-w + e, w - e, q, q + h, -d, -d + e, l, t, { ao0: 0.85 });
  }
  if (c.tank) tankOn(m, w * 0.45 * c.tank, q, -d * 0.35, r);
  if (c.head) {
    // head of the stairs
    const x = c.head * Math.max(0, w - 1.25);
    m.box(x - 1.05, x + 1.05, q, q + 2.35, -d + 0.15, -d + 2.5, L.plaster, c.wall, { skip: 'u' });
    m.box(x - 1.2, x + 1.2, q + 2.35, q + 2.47, -d, -d + 2.7, L.concrete, [236, 230, 220]);
    m.quad([x - 0.4, q, -d + 2.52], [x + 0.4, q, -d + 2.52], [x + 0.4, q + 1.95, -d + 2.52], [x - 0.4, q + 1.95, -d + 2.52], L.planks, c.col, 0.8);
  }
  if (r() < 0.4) dish(m, -w * 0.5, q + 0.4, d * 0.4, r() * 3);
  if (r() < 0.2 && b.w > 4) clothes(m, [-w * 0.7, d * 0.1], [w * 0.7, -d * 0.2], q + 1.6, r);
  // iron rods left standing for the floor that may come one day
  if (r() < 0.35)
    m.fine(() => {
      for (const s of [-1, 1])
        for (const z of [-d + 0.25, d - 0.25])
          for (let i = 0; i < 4; i++)
            m.pole(
              [s * (w - 0.2) + (i % 2) * 0.12, q, z + (i >> 1) * 0.12],
              [s * (w - 0.2) + (i % 2) * 0.12 + (r() - 0.5) * 0.1, q + 0.8 + r() * 0.4, z + (i >> 1) * 0.12],
              0.012,
              L.flat,
              [120, 74, 54],
              3,
            );
    });
};
// how a building is painted and what stands on its roof: the simple far shape asks the same question, so both agree
export const paint = b => {
  const r = rng(b.s * 31 + 7),
    c = { wall: pick(r, TOWN), trim: pick(r, TRIM), band: pick(r, BAND), col: pick(r, DOOR), rail: (r() * 3) | 0, k: r(), q: r(), tin: pick(r, TIN) },
    big = b.w * b.d > 26,
    side = r() < 0.5 ? 1 : -1;
  c.tank = big && r() < 0.6 ? side : 0;
  c.head = big && b.d > 5.5 && r() < 0.5 ? -side : 0;
  c.par = r() < 0.88 ? 0.55 + r() * 0.45 : 0;
  c.shut = b.k === 'bandh' || r() < 0.1 || b.d < 2.4;
  return Object.assign(c, b.own);
};
const OLD = [
    [240, 230, 208],
    [226, 206, 178],
    [214, 226, 230],
    [236, 214, 190],
    [222, 196, 160],
  ],
  TILED = [
    [246, 242, 232],
    [226, 236, 238],
    [240, 226, 196],
    [214, 230, 222],
  ],
  // how tiles, bricks, mud and a cement roof look from afar
  CLAY = [151, 84, 54],
  BRICKS = [172, 104, 78],
  MUD = [186, 142, 104];
export const SLAB = [153, 146, 132];
const sheet = c => dim(c, 0.62);
// a house as seen from far away: height to the roof edge, height of the ridge above it, colours, and which face it has
// face: 0 house, 1 shop, 2 low house, 3 store with rolling doors, 4 shed, 5 room, 6 open shed, 7 block of flats
export const outline = b => {
  const c = paint(b),
    flat = { ridge: 0, roof: SLAB, tank: c.tank, head: c.head },
    up = b.f - 1;
  switch (b.t) {
    case 'dukan':
      return { ...flat, h: 0.22 + c.q * 0.25 + 3.15 + up * 3.05 + 0.14 + c.par, wall: c.wall, face: 1, shut: c.shut };
    case 'ghar':
      return { ...flat, h: 3.52 + up * 3.05 + 0.14 + c.par, wall: c.wall, face: 0 };
    case 'flats':
      return { ...flat, h: b.f * 3.05 + 0.14 + c.par, wall: c.wall, face: 7, tank: 1 };
    case 'arcade':
      return { ...flat, h: b.f * 3.3 + 0.6, wall: c.wall, face: 7, tank: 1, head: 0 };
    case 'clinic':
      return { ...flat, h: b.f * 3.3 + 1.1, wall: c.wall, face: 1, shut: 1, tank: 0, head: 0 };
    case 'juno': {
      const wall = b.own?.wall || (c.k < 0.3 ? BRICKS : OLD[(c.q * 5) | 0]),
        h = 3.33 + (b.f > 1 ? 2.7 : 0);
      return c.k < 0.62
        ? { h, ridge: Math.min(1.5, b.d * 0.24), roof: CLAY, wall, face: 0, tank: 0, head: 0 }
        : { ...flat, h: h + 0.14 + c.par, wall, face: 0 };
    }
    case 'godown': {
      const e = 4.2 + c.q * 1.2;
      return {
        h: e,
        ridge: Math.min(2.4, Math.min(b.w, b.d) * 0.16),
        roof: sheet(c.tin),
        wall: b.own?.wall || (c.k < 0.4 ? BRICKS : c.wall),
        face: 3,
        tank: 0,
        head: 0,
      };
    }
    case 'market': {
      const cows = b.zone === 'gaushala',
        e = cows ? 3.4 : 5.4;
      return { h: e + 0.1, ridge: Math.min(b.w, b.d) * 0.15, roof: sheet(c.tin), wall: [150, 146, 138], face: 6, tank: 0, head: 0 };
    }
    case 'kuti':
      return {
        h: 2.42 + c.q * 0.4,
        ridge: 0,
        roof: c.q < 0.55 ? SLAB : c.q < 0.8 ? [150, 154, 158] : CLAY,
        wall: b.own?.wall || (c.k < 0.3 ? BRICKS : c.k < 0.55 ? MUD : c.wall),
        face: 5,
        tank: 0,
        head: 0,
      };
    case 'patra':
      return { h: 2.45, ridge: 0, roof: sheet(c.tin), wall: c.k < 0.55 ? sheet(c.tin) : BRICKS, face: c.k < 0.55 ? 5 : 4, tank: 0, head: 0 };
    case 'tiled': {
      const r = rng(b.s),
        mud = r() < 0.48;
      if (!mud) r();
      return { h: 2.5, ridge: 1.3, roof: CLAY, wall: mud ? MUD : pick(r, TILED), face: 2, tank: 0, head: 0 };
    }
    case 'shed':
      return { h: 2.35, ridge: 0, roof: [150, 142, 130], wall: [168, 150, 130], face: 4, tank: 0, head: 0 };
    case 'tall': {
      const r = rng(b.s);
      return { h: 7.7, ridge: 0, roof: SLAB, wall: b.own?.wall || pick(r, PAINT), face: 0, tank: 1, head: -1 };
    }
    default: {
      const r = rng(b.s);
      r();
      return { h: 4.3, ridge: 0, roof: SLAB, wall: b.own?.wall || pick(r, PAINT), face: 2, tank: 0, head: 0 };
    }
  }
};

/* ---------- the buildings ---------- */
T.dukan = (m, b, r, S) => {
  const c = paint(b),
    w = b.w / 2,
    d = b.d / 2,
    p = 0.22 + c.q * 0.25,
    h = 3.15,
    x = w - 0.24,
    Y = p + 2.45,
    shut = c.shut,
    top = p + h;
  // front: two posts and a lintel
  for (const s of [-1, 1]) m.box(s > 0 ? x : -w, s > 0 ? w : -x, 0, top, d - 0.3, d, L.plaster, c.wall, { ao0: 0.6, skip: 'b' });
  m.box(-x, x, Y, top, d - 0.3, d, L.plaster, c.wall, { skip: 'blr' });
  if (b.free > 0.4) {
    m.box(-w + 0.05, w - 0.05, 0, p, d - 0.02, d + 0.32, L.stone, [236, 226, 210], { ao0: 0.6, lt: L.floor });
    if (p > 0.3) m.box(-w * 0.6, w * 0.6, 0, p * 0.5, d + 0.32, d + 0.6, L.stone, [226, 216, 200], { ao0: 0.6 });
  }
  if (shut) {
    const t = pick(r, [
      [86, 122, 160],
      [150, 156, 160],
      [110, 140, 120],
      [170, 96, 70],
      [190, 186, 170],
    ]);
    m.quad([-x, 0, d - 0.12], [x, 0, d - 0.12], [x, p, d - 0.12], [-x, p, d - 0.12], L.plaster, c.trim, 0.6);
    if (b.w > 4.4) {
      shutter(m, -x, -0.1, p, Y - 0.2, d - 0.02, t);
      shutter(m, 0.1, x, p, Y - 0.2, d - 0.02, t);
      m.box(-0.1, 0.1, 0, Y, d - 0.2, d - 0.02, L.plaster, c.wall, { skip: 'b' });
    } else shutter(m, -x, x, p, Y - 0.2, d - 0.02, t);
  } else {
    const zb = Math.max(-d + 0.15, d - 3.0),
      z = d - 0.05,
      K = [0.62, 0.42, 0.42, 0.62];
    m.quad([-x, p, z], [x, p, z], [x, p, zb], [-x, p, zb], L.floor, [214, 208, 200], [0.8, 0.8, 0.45, 0.45]);
    m.quad([-x, Y, zb], [x, Y, zb], [x, Y, z], [-x, Y, z], L.plaster, [226, 222, 214], 0.4);
    m.quad([-x, p, z], [-x, p, zb], [-x, Y, zb], [-x, Y, z], L.plaster, dim(c.wall, 0.95), K);
    m.quad([x, p, zb], [x, p, z], [x, Y, z], [x, Y, zb], L.plaster, dim(c.wall, 0.95), [0.42, 0.62, 0.62, 0.42]);
    m.quad([-x, p, zb], [x, p, zb], [x, Y, zb], [-x, Y, zb], L.plaster, c.wall, 0.42);
    m.quad([-x, 0, d - 0.02], [x, 0, d - 0.02], [x, p, d - 0.02], [-x, p, d - 0.02], L.plaster, c.trim, 0.65);
    m.box(-x * 0.5, x * 0.5, Y - 0.07, Y - 0.03, (z + zb) / 2 - 0.02, (z + zb) / 2 + 0.02, L.lamp, [236, 244, 255], { skip: 't' });
    m.box(-x, x, Y - 0.24, Y, d - 0.28, d - 0.06, L.metal, [150, 156, 162], { skip: 'tlr' }); // rolled-up shutter
    m.inside(d - 0.02, () => {
      (TRADE[b.k] || TRADE.kirana)(m, -x + 0.04, x - 0.04, p, Y - 0.24, zb, z, r, b.free);
      if (b.free > 1.5 && r() < 0.35) fan(m, 0, Y, d - 1.6);
    });
  }
  // name board
  const bw = Math.min(b.w - 0.12, 5.4),
    bh = Math.min(bw * 0.2, 0.92),
    by = Y + 0.42;
  m.box(-bw / 2 - 0.04, bw / 2 + 0.04, by - bh / 2 - 0.04, by + bh / 2 + 0.04, d, d + 0.13, L.flat, [90, 92, 98]);
  S(b.board || 'dukan', 0, by, d + 0.137, bw, bh, m);
  // awning
  const out = Math.min(b.free - 0.35, 1.9);
  if (out > 0.75 && r() < 0.62) {
    const y1 = by - bh / 2 - 0.08,
      y0 = y1 - 0.34 - out * 0.12,
      z1 = d + 0.05,
      z0 = d + out;
    if (r() < 0.55) {
      m.quad([-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1], L.sheet, c.tin, 1);
      m.quad([-w, y1 - 0.03, z1], [w, y1 - 0.03, z1], [w, y0 - 0.03, z0], [-w, y0 - 0.03, z0], L.sheet, [130, 130, 130], 0.5);
    } else {
      const t = pick(r, [
        [40, 90, 170],
        [60, 130, 80],
        [200, 60, 50],
        [240, 200, 80],
        [230, 230, 226],
      ]);
      m.quad([-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1], L.lipan, t, 1);
      m.quad([-w, y1 - 0.02, z1], [w, y1 - 0.02, z1], [w, y0 - 0.02, z0], [-w, y0 - 0.02, z0], L.lipan, dim(t, 0.7), 0.6);
      m.quad([-w, y0 - 0.2, z0 + 0.01], [w, y0 - 0.2, z0 + 0.01], [w, y0, z0], [-w, y0, z0], L.lipan, dim(t, 0.9), 0.9);
    }
    for (const s of [-1, 1]) m.pole([s * (w - 0.08), 0, z0 - 0.08], [s * (w - 0.08), y0, z0 - 0.08], 0.03, L.flat, [120, 122, 126], 5);
  }
  // floors above
  let y = top;
  const kind = c.k < 0.42 ? 0 : c.k < 0.66 ? 1 : c.k < 0.84 ? 2 : 3;
  for (let i = 1; i < b.f; i++, y += 3.05) storey(m, b, y, 3.05, c, r, kind);
  outside(m, b, 0, y, L.plaster, c.wall, { r, c, band: 0.7, bt: dim(c.wall, 0.8), tops: 1, lv: Array.from({ length: b.f }, (_, i) => top + i * 3.05) });
  rooftop(m, b, y, c, r);
};
T.ghar = (m, b, r, S) => {
  // town house: porch behind pillars or a grille, floors above, a yard with a gate when there is room
  const c = paint(b),
    w = b.w / 2,
    d = b.d / 2,
    p = 0.42,
    h = 3.1,
    deep = b.d > 6 && b.w > 3.6 ? 1.5 : 0.0,
    oz = d - deep,
    wide = b.w > 4.6,
    dx = wide ? -w * 0.4 : b.w > 3.2 ? -w * 0.35 : 0,
    W = Math.min(1.35, w * 0.7),
    hs = [hole(dx, p, 0.98, 2.1)];
  if (b.w > 3.2) hs.push(hole(w * 0.42, p + 0.9, W, 1.25));
  m.wall(-w, w, deep ? p : 0, p + h, oz, L.plaster, c.wall, hs, { eave: deep ? 0.4 : 0.1, shade: deep ? 0.86 : 1, u: r(), band: p + 0.75, bt: c.band });
  doorAt(m, dx, p, 0.98, 2.1, oz, r, c);
  if (b.w > 3.2) windowAt(m, w * 0.42, p + 0.9, W, 1.25, oz, r, { ...c, shade: !deep });
  if (deep) {
    m.box(-w, w, 0, p, oz, d, L.floor, [230, 224, 214], { ao0: 0.6, skip: 'b' });
    for (const s of [-1, 1]) {
      pillar(m, s * (w - 0.2), d - 0.18, p, p + h, c.trim, c.band, c.q < 0.4);
      m.sub(s * w, 0, (oz + d) / 2, (s * Math.PI) / 2, () => m.wall(-deep / 2, deep / 2, 0, p + 0.75, 0, L.plaster, c.band));
    }
    if (c.q > 0.55) {
      // iron grille across the porch, open at the steps
      m.fine(() => pickets(m, -w + 0.4, dx - 0.6, p, p + 2.5, d - 0.15, c.col, 0.12, 0.012));
      m.fine(() => pickets(m, dx + 0.6, w - 0.4, p, p + 2.5, d - 0.15, c.col, 0.12, 0.012));
      for (const y of [p + 0.05, p + 1.0, p + 2.5])
        for (const [a, e] of [
          [-w + 0.35, dx - 0.6],
          [dx + 0.6, w - 0.35],
        ])
          if (e > a) m.box(a, e, y, y + 0.05, d - 0.17, d - 0.13, L.flat, c.col, { skip: 'u' });
    } else if (r() < 0.6 && wide) charpai(m, w * 0.45, oz + 0.75, Math.PI / 2, p);
    m.quad([-w, p + h - 0.02, oz], [w, p + h - 0.02, oz], [w, p + h - 0.02, d], [-w, p + h - 0.02, d], L.plaster, [240, 236, 228], 0.45);
    m.box(-w, w, p + h - 0.35, p + h, d - 0.2, d, L.plaster, c.wall, { skip: 'u' });
  }
  if (b.free > 0.5)
    for (let i = 0; i < 2; i++)
      m.box(dx - 0.75, dx + 0.75, 0, p * (0.66 - i * 0.33), d + i * 0.28, d + (i + 1) * 0.28, L.stone, [226, 216, 202], { skip: 'bu' });
  let y = p + h;
  const kind = c.k < 0.62 ? 0 : 1;
  m.box(-w - 0.03, w + 0.03, y - 0.02, y + 0.13, d - 0.02, d + 0.22, L.concrete, c.trim, { skip: 'b' });
  for (let i = 1; i < b.f; i++, y += 3.05) storey(m, b, y, 3.05, c, r, kind);
  outside(m, b, 0, y, c.q < 0.2 ? L.oldplaster : L.plaster, c.wall, {
    r,
    c,
    band: p + 0.4,
    bt: c.band,
    lv: Array.from({ length: b.f }, (_, i) => p + h + i * 3.05),
  });
  rooftop(m, b, y, c, r);
  if (b.free > 3 && b.yard) {
    // yard in front
    const g = Math.min(b.free - 0.5, 4.2),
      z = d + g,
      gx = dx,
      t = dim(c.wall, 0.96);
    m.quad([-w, 0.03, z], [w, 0.03, z], [w, 0.03, d], [-w, 0.03, d], L.pavers, [226, 214, 200], 0.9);
    for (const s of [-1, 1]) wallRun(m, s * (w - 0.09), d, s * (w - 0.09), z, 1.15, L.plaster, t, { cap: c.trim, cl: L.plaster });
    if (gx - 1.05 > -w + 0.3) wallRun(m, -w + 0.1, z, gx - 0.85, z, 1.15, L.plaster, t, { cap: c.trim, cl: L.plaster });
    if (gx + 1.05 < w - 0.3) wallRun(m, gx + 0.85, z, w - 0.1, z, 1.15, L.plaster, t, { cap: c.trim, cl: L.plaster });
    gatePosts(m, gx, z, 1.3, 1.45, c.wall, c.trim, c.col);
    if (r() < 0.55) {
      // tulsi in its little stand
      const X = w * 0.5;
      m.box(X - 0.22, X + 0.22, 0, 0.75, z - 0.95, z - 0.51, L.plaster, [240, 150, 90]);
      m.box(X - 0.27, X + 0.27, 0.75, 0.84, z - 1.0, z - 0.46, L.plaster, [250, 240, 226]);
      m.lathe(
        [
          [0.05, 0.84],
          [0.24, 1.05],
          [0.22, 1.25],
          [0, 1.42],
        ],
        X,
        z - 0.73,
        8,
        L.flat,
        [70, 112, 56],
      );
    }
  }
};
T.juno = (m, b, r) => {
  // old house: thick limewashed walls, a wooden door, a platform to sit on, sometimes a wooden balcony and tiles
  const c = paint(b),
    w = b.w / 2,
    d = b.d / 2,
    p = 0.48,
    h = 2.85,
    wall = b.own?.wall || OLD[(c.q * 5) | 0],
    l = b.own?.wall ? L.oldplaster : c.k < 0.3 ? L.brick : c.k < 0.75 ? L.oldplaster : L.lipan,
    t = l === L.brick ? [250, 236, 226] : wall,
    col = [118, 78, 50],
    k = { wall, col, shade: false },
    dx = b.w > 3.6 ? -w * 0.3 : 0,
    hs = [hole(dx, p, 1.0, 1.95)];
  if (b.w > 3.6) hs.push(hole(w * 0.45, p + 0.85, 0.75, 0.95));
  m.wall(-w, w, 0, p + h, d, l, t, hs, { u: r(), band: p, bt: [206, 178, 150], bl: L.stone });
  doorAt(m, dx, p, 1.0, 1.95, d, r, k);
  if (b.w > 3.6) windowAt(m, w * 0.45, p + 0.85, 0.75, 0.95, d, r, k);
  // niches for lamps beside the door
  m.fine(() => {
    for (const s of [-1, 1])
      m.quad(
        [dx + s * 0.75 - 0.09, p + 1.2, d + 0.004],
        [dx + s * 0.75 + 0.09, p + 1.2, d + 0.004],
        [dx + s * 0.75 + 0.09, p + 1.45, d + 0.004],
        [dx + s * 0.75 - 0.09, p + 1.45, d + 0.004],
        L.flat,
        [70, 50, 40],
        0.7,
      );
  });
  if (b.free > 1.0) {
    const o = Math.min(0.85, b.free - 0.35);
    for (const [a, e] of [
      [-w, dx - 0.6],
      [dx + 0.6, w],
    ])
      if (e - a > 0.4) m.box(a, e, 0, p, d, d + o, L.stone, [226, 208, 184], { ao0: 0.6, lt: L.lipan, tt: [236, 220, 196], skip: 'b' });
    m.box(dx - 0.6, dx + 0.6, 0, p * 0.5, d, d + 0.35, L.stone, [220, 204, 182], { skip: 'b' });
    if (r() < 0.5) pots(m, w - 0.65, d + o * 0.5, p, r);
  }
  let y = p + h;
  if (b.f > 1) {
    const q = 2.7,
      o = Math.min(0.75, Math.max(0.4, b.free * 0.3)),
      ds = [hole(-w * 0.4, y + 0.1, 0.8, 1.85)];
    if (b.w > 3.4) ds.push(hole(w * 0.4, y + 0.1, 0.8, 1.85));
    m.wall(-w, w, y, y + q, d, l, t, ds, { u: r() });
    ds.forEach(g => doorAt(m, (g.x0 + g.x1) / 2, y + 0.1, 0.8, 1.85, d, r, { ...k, open: r() < 0.3 }));
    // wooden balcony on carved brackets
    m.box(-w, w, y, y + 0.1, d, d + o, L.planks, [150, 104, 70], { skip: 'b' });
    m.box(-w, w, y + 0.78, y + 0.86, d + o - 0.07, d + o, L.planks, col);
    m.fine(() => pickets(m, -w + 0.05, w - 0.05, y + 0.1, y + 0.8, d + o - 0.035, [140, 96, 64], 0.15, 0.025));
    const n = Math.max(2, Math.round(b.w / 1.6));
    for (let i = 0; i <= n; i++) {
      const x = -w + 0.08 + ((b.w - 0.16) * i) / n;
      m.box(x - 0.06, x + 0.06, y + 0.1, y + q - 0.25, d + o - 0.12, d + o, L.planks, [140, 96, 64], { rot: true, skip: 'u' });
      m.box(x - 0.05, x + 0.05, y - 0.32, y, d, d + o * 0.6, L.planks, [128, 88, 58], { skip: 'bt' });
    }
    m.quad([-w - 0.1, y + q - 0.35, d + o + 0.2], [w + 0.1, y + q - 0.35, d + o + 0.2], [w + 0.1, y + q, d - 0.05], [-w - 0.1, y + q, d - 0.05], L.tile, WHITE);
    m.quad(
      [-w - 0.1, y + q - 0.05, d - 0.05],
      [w + 0.1, y + q - 0.05, d - 0.05],
      [w + 0.1, y + q - 0.42, d + o + 0.2],
      [-w - 0.1, y + q - 0.42, d + o + 0.2],
      L.planks,
      WOOD,
      0.5,
    );
    y += q;
  }
  outside(m, b, 0, y, l, t, { r, c: k });
  if (c.k < 0.62) {
    const e = y - 0.02,
      R = y + Math.min(1.5, b.d * 0.24);
    if (!(b.side & 2) || !(b.side & 1)) gableEnds2(m, w, d, e, R, l, t);
    gable(m, w, d, e, R, L.tile, [248, 236, 228], 0.28);
  } else rooftop(m, b, y, { ...c, wall: t, trim: [214, 196, 170], col }, r);
};
const gableEnds2 = (m, w, d, e, k, l, t) => {
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.tri([-d, e, 0], [d, e, 0], [0, k, 0], l, t, 0.95));
};
T.flats = (m, b, r) => {
  // block of three or four floors: rows of balconies, shutters below
  const c = paint(b),
    w = b.w / 2,
    d = b.d / 2,
    h = 3.05,
    n = Math.max(2, Math.round(b.w / 3.4)),
    q = b.w / n;
  for (let i = 0; i < n; i++) {
    const a = -w + i * q + 0.18,
      e = a + q - 0.36,
      t = pick(r, [
        [86, 122, 160],
        [150, 156, 160],
        [170, 96, 70],
        [190, 186, 170],
      ]);
    if (i === ((n / 2) | 0)) {
      m.quad([a, 0.15, d - 0.6], [e, 0.15, d - 0.6], [e, 2.6, d - 0.6], [a, 2.6, d - 0.6], L.flat, [58, 50, 46], 0.6);
      m.box(a, e, 0, 0.15, d - 0.6, d + 0.3, L.floor, [214, 206, 196]);
    } else shutter(m, a, e, 0.12, 2.5, d + 0.02, t);
  }
  m.wall(
    -w,
    w,
    0,
    h,
    d,
    L.plaster,
    c.wall,
    Array.from({ length: n }, (_, i) => ({ x0: -w + i * q + 0.18, x1: -w + (i + 1) * q - 0.18, y0: 0.12, y1: 2.6 })),
    { u: r() },
  );
  for (let f = 1; f < b.f; f++) {
    const y = f * h,
      o = 0.95;
    m.wall(
      -w,
      w,
      y,
      y + h,
      d,
      L.plaster,
      c.wall,
      Array.from({ length: n }, (_, i) => hole(-w + (i + 0.5) * q, y + 0.12, q * 0.62, 2.15)),
      { u: r() },
    );
    m.box(-w, w, y - 0.03, y + 0.12, d, d + o, L.concrete, c.trim, { skip: 'b', lt: L.floor });
    for (let i = 0; i < n; i++) {
      const x = -w + (i + 0.5) * q,
        a = q * 0.31;
      m.quad(
        [x - a, y + 0.12, d - 0.1],
        [x + a, y + 0.12, d - 0.1],
        [x + a, y + 2.27, d - 0.1],
        [x - a, y + 2.27, d - 0.1],
        L.glass,
        r() < 0.5 ? [220, 0, 0] : [0, 0, 0],
      );
      m.fine(() => {
        for (const g of [-1, 0, 1]) m.box(x + g * a - 0.03, x + g * a + 0.03, y + 0.12, y + 2.27, d - 0.1, d - 0.05, L.flat, c.col, { skip: 'bu' });
      });
      m.box(-w + i * q - 0.07, -w + i * q + 0.07, y, y + h, d, d + o - 0.05, L.plaster, c.wall, { skip: 'bu' });
      rail(m, -w + i * q + 0.07, -w + (i + 1) * q - 0.07, y + 0.12, d + o - 0.08, c.trim, c.rail === 2 ? 0 : c.rail, r);
      if (r() < 0.4) washing(m, x - q * 0.38, x + q * 0.38, y + 1.1, d + o - 0.02, r);
    }
    m.box(w - 0.07, w, y, y + h, d, d + o - 0.05, L.plaster, c.wall, { skip: 'bu' });
  }
  outside(m, b, 0, b.f * h, L.plaster, c.wall, { r, c, band: 0.6, bt: dim(c.wall, 0.75), lv: Array.from({ length: b.f }, (_, i) => (i + 1) * h) });
  rooftop(m, b, b.f * h, c, r);
  tankOn(m, w * 0.2, b.f * h + 0.14, -d * 0.6, r);
};
T.godown = (m, b, r, S) => {
  // big store: brick or plaster walls, sheet roof, rolling doors
  const c = paint(b),
    w = b.w / 2,
    d = b.d / 2,
    long = b.w >= b.d,
    e = 4.2 + c.q * 1.2,
    k = e + Math.min(2.4, (long ? b.d : b.w) * 0.16),
    l = b.own?.wall ? L.plaster : c.k < 0.4 ? L.brick : c.k < 0.8 ? L.plaster : L.oldplaster,
    t = l === L.brick ? WHITE : c.wall,
    n = Math.max(1, Math.min(4, Math.round(b.w / 9))),
    hs = Array.from({ length: n }, (_, i) => hole(-w + ((i + 0.5) * b.w) / n, 0, 3.0, 3.1));
  m.wall(-w, w, 0, e, d, l, t, hs, { u: r() });
  hs.forEach(q =>
    shutter(
      m,
      q.x0,
      q.x1,
      0.05,
      2.95,
      d + 0.02,
      pick(r, [
        [86, 122, 160],
        [150, 156, 160],
        [170, 96, 70],
      ]),
    ),
  );
  for (const [f, len, g, z] of [
    [Math.PI / 2, d, w, 0],
    [-Math.PI / 2, d, -w, 0],
    [Math.PI, w, 0, -d],
  ])
    m.sub(g, 0, z, f, () => {
      m.wall(-len, len, 0, e, 0, l, t, [], { u: 0.2 });
      const v = Math.max(1, Math.round(len / 2.6));
      for (let i = 0; i < v; i++) {
        const x = -len + ((i + 0.5) * 2 * len) / v;
        m.quad([x - 0.5, e - 1.15, 0.01], [x + 0.5, e - 1.15, 0.01], [x + 0.5, e - 0.55, 0.01], [x - 0.5, e - 0.55, 0.01], L.flat, [48, 46, 46], 0.8);
        m.fine(() => pickets(m, x - 0.45, x + 0.45, e - 1.15, e - 0.55, 0.03, [150, 150, 150], 0.11, 0.012));
        m.box(x - 1.32 - 0.12, x - 1.32 + 0.12, 0, e, 0, 0.12, l, dim(t, 0.94), { skip: 'bu' });
      }
    });
  const roof = () => gable(m, long ? w : d, long ? d : w, e, k, L.tin, c.tin, 0.4);
  if (long) {
    gableEnds2(m, w, d, e, k, l, t);
    roof();
  } else
    m.sub(0, 0, 0, Math.PI / 2, () => {
      gableEnds2(m, d, w, e, k, l, t);
      roof();
    });
  // turning vents along the ridge
  m.fine(() => {
    for (let i = -1; i <= 1; i++)
      m.sub(long ? i * w * 0.55 : 0, k, long ? 0 : i * d * 0.55, 0, () =>
        m.lathe(
          [
            [0.16, -0.1],
            [0.16, 0.12],
            [0.28, 0.24],
            [0.28, 0.4],
            [0.1, 0.52],
            [0, 0.54],
          ],
          0,
          0,
          12,
          L.flat,
          [196, 200, 204],
          { ribs: [12, 0.08] },
        ),
      );
  });
  if (b.free > 3 && r() < 0.6) pileOfSacks(m, -w + 0.5, -w + 3.2, 0, d + 0.3, d + 1.4, 4, r);
};
T.market = (m, b, r, S) => {
  // long open shed on posts: auction floor of the market yard, or cattle shed at the gaushala
  const c = paint(b),
    long = b.w >= b.d,
    W = (long ? b.w : b.d) / 2,
    D = (long ? b.d : b.w) / 2,
    cows = b.zone === 'gaushala',
    e = cows ? 3.4 : 5.4,
    k = e + D * 0.3,
    n = Math.max(2, Math.round(W / 3)),
    f = cows ? 0.12 : 0.75;
  m.sub(0, 0, 0, long ? 0 : Math.PI / 2, () => {
    m.box(-W, W, 0, f, -D, D, L.concrete, [232, 226, 214], { ao0: 0.6, lt: cows ? L.chhana : L.floor, tt: cows ? [226, 206, 178] : [216, 208, 196] });
    for (let i = 0; i <= n; i++) {
      const x = -W + 0.25 + ((2 * W - 0.5) * i) / n;
      for (const s of [-1, 1]) {
        m.box(x - 0.13, x + 0.13, f, e, s * (D - 0.25) - 0.13, s * (D - 0.25) + 0.13, cows ? L.concrete : L.metal, cows ? CEM : [110, 130, 150], { skip: 'u' });
        m.pole([x, e - 0.02, s * (D - 0.25)], [x, k - 0.12, 0], 0.05, L.flat, [110, 126, 142], 4);
      }
      m.pole([x, e, -D + 0.25], [x, e, D - 0.25], 0.05, L.flat, [110, 126, 142], 4);
      m.fine(() => {
        for (const q of [-0.5, 0, 0.5]) m.pole([x, e, q * D], [x, k - Math.abs(q) * D * 0.3 - 0.12, q * D], 0.03, L.flat, [110, 126, 142], 4);
      });
    }
    gable(m, W, D, e + 0.1, k + 0.05, L.tin, c.tin, 0.7);
    if (cows) {
      m.box(-W + 0.4, W - 0.4, f, f + 0.6, -0.5, 0.5, L.concrete, CEM, { lt: L.hay, tt: [214, 220, 150] });
      for (const s of [-1, 1])
        for (const y of [0.7, 1.2]) m.pole([-W + 0.25, f + y, s * (D - 0.25)], [W - 0.25, f + y, s * (D - 0.25)], 0.035, L.flat, [150, 154, 158], 5);
    } else {
      for (let i = 0; i < n * 2; i++) {
        const x = -W + 1 + r() * (2 * W - 3.4),
          z = -D + 0.8 + r() * (2 * D - 3);
        if (r() < 0.55) pileOfSacks(m, x, x + 1.6 + r(), f, z, z + 1.0, 2 + ((r() * 4) | 0), r);
        else
          m.lathe(
            [
              [1.1, f],
              [0.7, f + 0.35],
              [0.25, f + 0.68],
              [0, f + 0.74],
            ],
            x + 1,
            z + 0.8,
            12,
            L.lipan,
            pick(r, [
              [214, 180, 120],
              [196, 160, 90],
              [170, 140, 110],
              [226, 200, 150],
            ]),
          ); // heaps of castor, cumin, mustard
      }
    }
  });
};
T.arcade = (m, b, r, S) => {
  // block of a market: a gallery runs all round it, shops behind on two floors; the top floor is only columns and a roof so far
  const c = paint(b),
    h = 3.3,
    w = b.w / 2,
    d = b.d / 2,
    o = Math.min(1.7, Math.min(b.w, b.d) * 0.2),
    bare = b.f > 2 ? b.f - 1 : 9, // the floor without walls
    top = b.f * h,
    IRONS = [56, 58, 64],
    SHUT = [
      [150, 156, 160],
      [86, 122, 160],
      [122, 128, 126],
      [170, 160, 140],
    ],
    SELLS = ['garage', 'bij', 'lokhand', 'vij', 'cha', 'mobile', 'dava', 'kirana', 'photo', 'chopdi'];
  m.box(-w, w, 0, 0.16, -d, d, L.concrete, [222, 214, 202], { ao0: 0.6, lt: L.floor, tt: [206, 198, 188] });
  // one shop at the back of the gallery, z = the wall it is in
  const shop = (x0, x1, y, z, open) => {
    if (!open) return shutter(m, x0, x1, y + 0.16, y + 2.55, z + 0.03, pick(r, SHUT));
    const Y = y + 2.55,
      p = y + 0.16,
      zb = z - 2.4;
    m.quad([x0, p, z], [x1, p, z], [x1, p, zb], [x0, p, zb], L.floor, [206, 200, 192], [0.7, 0.7, 0.42, 0.42]);
    m.quad([x0, Y, zb], [x1, Y, zb], [x1, Y, z], [x0, Y, z], L.plaster, [226, 222, 214], 0.35);
    m.quad([x0, p, z], [x0, p, zb], [x0, Y, zb], [x0, Y, z], L.plaster, c.wall, 0.45);
    m.quad([x1, p, zb], [x1, p, z], [x1, Y, z], [x1, Y, zb], L.plaster, c.wall, 0.45);
    m.quad([x0, p, zb], [x1, p, zb], [x1, Y, zb], [x0, Y, zb], L.plaster, c.wall, 0.4);
    m.box(x0, x1, Y - 0.22, Y, z - 0.16, z + 0.02, L.metal, [150, 156, 162], { skip: 'tlr' });
    const k = pick(r, SELLS);
    m.inside(z, () => TRADE[k](m, x0 + 0.04, x1 - 0.04, p, Y - 0.22, zb, z, r, 1.4));
    return k;
  };
  // one side: l = half its length, D = how far out it is; ends = it also draws the corners; busy = how many shops are open
  const side = (l, D, ends, busy) => {
    const n = Math.max(2, Math.round((2 * l) / 3.7)),
      q = (2 * l) / n,
      e = ends ? 0 : o,
      z = D - o;
    for (let f = 0; f < b.f; f++) {
      const y = f * h;
      for (let i = ends ? 0 : 1; i <= n - (ends ? 0 : 1); i++) {
        const x = Math.min(Math.max(-l + i * q, -l + 0.2), l - 0.2);
        m.box(x - 0.17, x + 0.17, y + (f ? 0 : 0.16), y + h - 0.5, D - 0.38, D - 0.04, L.plaster, c.wall, { skip: 'tu', ao0: f ? 0.86 : 0.62 });
      }
      // beam with its painted band; ceiling of the gallery and the floor on top of it
      m.box(-l, l, y + h - 0.5, y + h + 0.12, D - 0.32, D, L.plaster, c.wall, { ao0: 0.86, skip: 'b' });
      m.box(-l, l, y + h - 0.3, y + h + 0.06, D, D + 0.05, L.plaster, c.trim, { skip: 'b', ao0: 0.95 });
      m.quad(
        [-l + e, y + h - 0.12, z],
        [l - e, y + h - 0.12, z],
        [l - e, y + h - 0.12, D - 0.3],
        [-l + e, y + h - 0.12, D - 0.3],
        L.plaster,
        [216, 210, 198],
        0.5,
      );
      if (f + 1 < b.f)
        m.quad([-l + e, y + h + 0.12, D], [l - e, y + h + 0.12, D], [l - e, y + h + 0.12, z], [-l + e, y + h + 0.12, z], L.floor, [206, 198, 188], 0.8);
      if (f >= bare) {
        m.box(-l, l, y + 0.12, y + 0.62, D - 0.22, D - 0.08, L.plaster, c.wall, { ao0: 0.8, skip: 'u' });
        continue;
      }
      if (f) {
        m.box(-l, l, y + 1.02, y + 1.08, D - 0.13, D - 0.07, L.flat, IRONS);
        for (const g of [0.3, 0.55, 0.8]) m.box(-l, l, y + g, y + g + 0.03, D - 0.115, D - 0.085, L.flat, IRONS, { skip: 'u' });
        m.fine(() => pickets(m, -l + 0.2, l - 0.2, y + 0.12, y + 1.04, D - 0.1, IRONS, 0.62, 0.014));
      }
      // the shops, with their walls between
      m.quad([-l + e, y + 2.55, z], [l - e, y + 2.55, z], [l - e, y + h - 0.1, z], [-l + e, y + h - 0.1, z], L.plaster, c.wall, 0.62);
      for (let i = 0; i < n; i++) {
        const a = Math.max(-l + i * q, -l + o),
          g = Math.min(-l + (i + 1) * q, l - o);
        if (g - a < 1.3) {
          if (g > a) m.quad([a, y, z], [g, y, z], [g, y + 2.56, z], [a, y + 2.56, z], L.plaster, c.wall, 0.6);
          continue;
        }
        for (const [u, v] of [
          [a, a + 0.14],
          [g - 0.14, g],
        ])
          m.quad([u, y, z], [v, y, z], [v, y + 2.56, z], [u, y + 2.56, z], L.plaster, c.wall, 0.62);
        if (!f && ends && busy && i === n - 1) {
          // the way up
          m.quad([a + 0.14, y, z - 2.6], [g - 0.14, y, z - 2.6], [g - 0.14, y + 2.55, z - 2.6], [a + 0.14, y + 2.55, z - 2.6], L.plaster, c.wall, 0.4);
          for (const [x, u, v] of [
            [a + 0.14, z, z - 2.6],
            [g - 0.14, z - 2.6, z],
          ])
            m.quad([x, y, u], [x, y, v], [x, y + 2.55, v], [x, y + 2.55, u], L.plaster, c.wall, 0.5);
          stairs(m, (a + g) / 2, z - 0.1, -1, 2.6, g - a - 0.3, 10, [190, 184, 174]);
          continue;
        }
        const k = shop(a + 0.14, g - 0.14, y, z, !f && r() < busy),
          name = k || (r() < (f ? 0.22 : 0.45) && busy ? pick(r, SELLS) : 0);
        if (name) {
          const bw = Math.min(g - a - 0.24, 3.3);
          m.box((a + g - bw) / 2 - 0.03, (a + g + bw) / 2 + 0.03, y + 2.6, y + 3.14, z, z + 0.07, L.flat, [90, 92, 98], { skip: 'b' });
          S(name + ((r() * 3) | 0), (a + g) / 2, y + 2.87, z + 0.077, bw, 0.48, m);
        }
        // the bigger shops hang theirs outside on the beam
        if (busy && r() < 0.24) {
          const bw = Math.min(q * 0.94, 3.6),
            x = -l + (i + 0.5) * q;
          m.box(x - bw / 2 - 0.03, x + bw / 2 + 0.03, y + h - 0.52, y + h + 0.16, D + 0.05, D + 0.12, L.flat, [70, 72, 78]);
          S((name || pick(r, SELLS)) + ((r() * 3) | 0), x, y + h - 0.18, D + 0.127, bw, 0.62, m);
        }
      }
    }
  };
  side(w, d, 1, 0.55);
  if (!(b.side & 2)) m.sub(0, 0, 0, Math.PI / 2, () => side(d, w, 0, 0.3));
  if (!(b.side & 1)) m.sub(0, 0, 0, -Math.PI / 2, () => side(d, w, 0, 0.3));
  if (!(b.side & 4)) m.sub(0, 0, 0, Math.PI, () => side(w, d, 1, 0));
  // the empty floor: one goes right through between its columns
  if (bare < b.f) {
    const y = bare * h + 0.12;
    m.quad([-w + o, y, d - o], [w - o, y, d - o], [w - o, y, -d + o], [-w + o, y, -d + o], L.concrete, [196, 188, 176], 0.55);
    m.quad(
      [-w + o, top - 0.12, -d + o],
      [w - o, top - 0.12, -d + o],
      [w - o, top - 0.12, d - o],
      [-w + o, top - 0.12, d - o],
      L.concrete,
      [190, 184, 174],
      0.36,
    );
    const nx = Math.max(1, Math.round((b.w - 2 * o) / 5)),
      nz = Math.max(1, Math.round((b.d - 2 * o) / 5));
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const x = -w + o + 0.2 + ((b.w - 2 * o - 0.4) * i) / nx,
          z = -d + o + 0.2 + ((b.d - 2 * o - 0.4) * j) / nz;
        m.box(x - 0.16, x + 0.16, y, top - 0.1, z - 0.16, z + 0.16, L.plaster, c.wall, { skip: 'tu', ao0: 0.55, ao1: 0.45 });
      }
  }
  // roof: it stands out all round, with a low rim in the colour of the bands
  const g = 0.6;
  m.box(-w - g, w + g, top + 0.06, top + 0.18, -d - g, d + g, L.concrete, [214, 206, 190], { ao0: 0.8 });
  for (const [x0, x1, z0, z1] of [
    [-w - g, w + g, d + g - 0.12, d + g],
    [-w - g, w + g, -d - g, -d - g + 0.12],
    [-w - g, -w - g + 0.12, -d - g + 0.12, d + g - 0.12],
    [w + g - 0.12, w + g, -d - g + 0.12, d + g - 0.12],
  ])
    m.box(x0, x1, top + 0.02, top + 0.6, z0, z1, L.plaster, c.trim, { ao0: 0.9, tt: c.wall });
  const x = w * 0.5,
    z = -d * 0.3;
  m.box(x - 1.5, x + 1.5, top + 0.18, top + 2.6, z - 1.6, z + 1.6, L.plaster, c.wall, { skip: 'u' });
  m.box(x - 1.8, x + 1.8, top + 2.6, top + 2.72, z - 1.9, z + 1.9, L.concrete, [222, 214, 198]);
  tankOn(m, -w * 0.45, top + 0.18, -d * 0.2, r);
};
T.clinic = (m, b, r, S) => {
  // private hospital: white frame with red letters, bands of blue glass between dark sheets, a tin roof on posts on top of it all
  const c = paint(b),
    h = 3.3,
    w = b.w / 2,
    d = b.d / 2,
    top = b.f * h,
    H = top + 1.1,
    DARK = c.band,
    BLUE = [0, 0, 255],
    p = 0.3;
  const glass = (x0, x1, y0, y1, z) => {
    m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], L.glass, r() < 0.5 ? [120, 0, 255] : BLUE);
    const n = Math.max(1, Math.round((x1 - x0) / 1.25));
    m.fine(() => {
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        m.box(x - 0.018, x + 0.018, y0, y1, z, z + 0.03, L.flat, [60, 84, 102], { skip: 'btu' });
      }
      m.box(x0, x1, (y0 + y1) / 2 - 0.018, (y0 + y1) / 2 + 0.018, z, z + 0.03, L.flat, [60, 84, 102], { skip: 'blr' });
    });
  };
  // upper floors of a side of half length l at distance z: glass, sheets, a strip of windows
  const upper = (l, z) => {
    for (let f = 1; f < b.f; f++) {
      const y = f * h;
      if (f === b.f - 1) {
        m.box(-l, l, y - 0.1, y + 0.55, z - 0.2, z + 0.02, L.metal, DARK, { skip: 'b' });
        glass(-l, l, y + 0.55, top - 0.15, z);
      } else {
        m.quad([-l, y - 0.1, z], [l, y - 0.1, z], [l, y + h - 0.1, z], [-l, y + h - 0.1, z], L.metal, DARK);
        const a = l * 0.74;
        m.box(-a - 0.09, a + 0.09, y + 0.8, y + 2.35, z, z + 0.07, L.plaster, [240, 240, 238], { skip: 'b' });
        m.quad([-a, y + 0.89, z + 0.072], [a, y + 0.89, z + 0.072], [a, y + 2.26, z + 0.072], [-a, y + 2.26, z + 0.072], L.metal, dim(DARK, 0.82));
        const n = Math.max(2, Math.round(a / 1.3));
        for (let i = 0; i < n; i++) {
          const x = -a + ((i + 0.5) * 2 * a) / n;
          if (i % 2 === 0) glass(x - 0.55, x + 0.55, y + 1.02, y + 2.12, z + 0.08);
          else
            m.fine(() => {
              for (let j = 0; j < 8; j++)
                m.box(x - 0.55, x + 0.55, y + 1.02 + j * 0.14, y + 1.08 + j * 0.14, z + 0.07, z + 0.11, L.metal, dim(DARK, 0.6), { skip: 'b' });
            });
        }
      }
    }
  };
  // ground floor: glass doors behind the pillars of a porch, on the right the medical store
  m.box(-w, w, 0, p, -d, d + 0.9, L.floor, [214, 210, 204], { ao0: 0.6, lt: L.floor });
  m.box(-w * 0.3, w * 0.3, 0, p * 0.5, d + 0.9, d + 1.25, L.floor, [200, 196, 190], { ao0: 0.6 });
  const x1 = w * 0.34,
    z = d - 1.5;
  m.quad([-w, p, z], [x1, p, z], [x1, h - 0.6, z], [-w, h - 0.6, z], L.plaster, [244, 244, 242], 0.7);
  glass(-w * 0.8, w * 0.24, p + 0.06, h - 0.9, z + 0.02);
  for (const x of [-w * 0.42, -w * 0.12]) m.box(x - 0.05, x + 0.05, p + 0.9, p + 1.35, z + 0.03, z + 0.09, L.metal, [210, 214, 218]);
  m.quad([-w, h - 0.62, z], [w, h - 0.62, z], [w, h - 0.62, d], [-w, h - 0.62, d], L.plaster, [236, 236, 232], 0.6);
  m.inside(d - 0.1, () => {
    m.quad([x1 + 0.1, p, d - 3], [w - 0.3, p, d - 3], [w - 0.3, h - 0.62, d - 3], [x1 + 0.1, h - 0.62, d - 3], L.plaster, WHITE, 0.5);
    for (const [x, a, e] of [
      [x1 + 0.1, d - 0.1, d - 3],
      [w - 0.3, d - 3, d - 0.1],
    ])
      m.quad([x, p, a], [x, p, e], [x, h - 0.62, e], [x, h - 0.62, a], L.plaster, WHITE, 0.55);
    TRADE.dava(m, x1 + 0.14, w - 0.34, p, h - 0.64, d - 3, d - 0.15, r, 1.4);
  });
  for (const x of [-w + 0.25, -w * 0.33, x1, w - 0.15]) m.box(x - 0.2, x + 0.2, p, h - 0.6, d - 0.42, d, L.plaster, c.wall, { ao0: 0.7, skip: 'tu' });
  // white band over the porch with the board of the store
  m.box(-w, w, h - 0.62, h + 0.14, d - 0.4, d + 0.35, L.plaster, c.wall, { ao0: 0.85 });
  S('hosp2', w * 0.12, h - 0.24, d + 0.357, Math.min(w * 1.5, 7), 0.6, m);
  upper(w - 0.55, d);
  // the frame
  for (const s of [-1, 1]) m.box(s > 0 ? w - 0.6 : -w, s > 0 ? w : -w + 0.6, h, H, d - 0.5, d + 0.35, L.plaster, c.wall, { ao0: 0.92 });
  m.box(-w, w, top - 0.15, H, d - 0.5, d + 0.35, L.plaster, c.wall, { ao0: 0.92 });
  S('hosp', 0, (top + H) / 2 - 0.08, d + 0.357, b.w * 0.9, b.w * 0.9 * 0.082, m);
  // the other walls: glass and sheets run on round the corner, behind them plain plaster
  for (const [bit, a] of [
    [2, 1],
    [1, -1],
  ])
    if (!(b.side & bit))
      m.sub(a * w, 0, 0, (a * Math.PI) / 2, () => {
        const f = d * 0.45, // half of the part in front
          x = -a * (d - f);
        m.wall(-d, d, 0, h, 0, L.plaster, c.wall, [], { band: 0.7, bt: dim(c.wall, 0.8), bl: L.plaster });
        m.sub(x, 0, 0.02, 0, () => upper(f, 0));
        const q0 = a > 0 ? -d + 2 * f : -d,
          q1 = a > 0 ? d : d - 2 * f,
          hs = [];
        for (let k = 1; k < b.f; k++) for (let i = 0; i < 3; i++) hs.push(hole(q0 + ((i + 0.5) * (q1 - q0)) / 3, k * h + 0.95, 1.1, 1.25));
        m.wall(q0, q1, h, top, 0, L.plaster, c.wall, hs, { u: 0.4 });
        hs.forEach(q => windowAt(m, (q.x0 + q.x1) / 2, q.y0, 1.1, 1.25, 0, r, { ...c, col: [70, 74, 80] }));
        m.box(-d, d, top - 0.15, top + 0.75, -0.2, 0.06, L.plaster, c.wall, { ao0: 0.92 });
      });
  if (!(b.side & 4))
    m.sub(0, 0, -d, Math.PI, () => {
      const hs = [];
      for (let k = 0; k < b.f; k++) for (let i = 0; i < 4; i++) hs.push(hole(-w + ((i + 0.5) * b.w) / 4, k * h + 1, 1.1, 1.2));
      m.wall(-w, w, 0, top + 0.75, 0, L.plaster, c.wall, hs, { u: 0.2, band: 0.7, bt: dim(c.wall, 0.8), bl: L.plaster });
      hs.forEach(q => windowAt(m, (q.x0 + q.x1) / 2, q.y0, 1.1, 1.2, 0, r, { ...c, col: [70, 74, 80] }));
    });
  // roof, a set-back floor of dark sheets, and the tin roof on its frame
  m.box(-w + 0.05, w - 0.05, top - 0.04, top + 0.12, -d + 0.05, d - 0.45, L.concrete, [214, 208, 198]);
  const R = [-w * 0.55, w * 0.8, -d * 0.7, d * 0.55];
  m.box(R[0], R[1], top + 0.12, top + 2.5, R[2], R[3], L.metal, dim(DARK, 0.9), { skip: 'u', ao0: 0.85 });
  m.box(R[0] - 0.3, R[1] + 0.3, top + 2.5, top + 2.62, R[2] - 0.3, R[3] + 0.3, L.concrete, [120, 122, 124]);
  m.sub(-w * 0.35, 0, d * 0.35, 0, () => {
    const a = w * 0.62,
      e = d * 0.42,
      y0 = top + 2.9,
      y1 = top + 4.1,
      A = [-a - 0.4, y0, e + 0.5],
      B = [a + 0.4, y0, e + 0.5],
      C = [a + 0.4, y1, -e - 0.4],
      D = [-a - 0.4, y1, -e - 0.4];
    m.quad(A, B, C, D, L.tin, [150, 152, 156]);
    m.quad(D, C, B, A, L.tin, [84, 84, 88], 0.6);
    for (const x of [-a, 0, a]) {
      m.pole([x, top + 0.1, e], [x, y0 + 0.08, e], 0.05, L.metal, [92, 94, 98], 5);
      m.pole([x, top + 0.1, -e], [x, y1 - 0.1, -e], 0.05, L.metal, [92, 94, 98], 5);
      m.fine(() => m.pole([x, y0 + 0.02, e], [x, y1 - 0.14, -e], 0.035, L.metal, [92, 94, 98], 4));
    }
  });
  tankOn(m, w * 0.6, top + 2.62, -d * 0.4, r);
};
T.kuti = (m, b, r) => {
  // one small room: store, kitchen or washroom
  const c = paint(b),
    w = b.w / 2,
    d = b.d / 2,
    h = 2.3 + c.q * 0.4,
    l = b.own?.wall ? L.plaster : c.k < 0.3 ? L.brick : c.k < 0.55 ? L.mud : c.k < 0.8 ? L.oldplaster : L.plaster,
    t = l === L.brick || l === L.mud ? WHITE : c.wall,
    dw = Math.min(0.8, b.w * 0.42),
    dx = b.w > 2.4 ? -w * 0.3 : 0;
  m.wall(-w, w, 0, h, d, l, t, [hole(dx, 0.08, dw, 1.8)], { u: r() });
  doorAt(m, dx, 0.08, dw, 1.8, d, r, { ...c, wall: t });
  outside(m, b, 0, h, l, t, { r, c: b.w > 3 ? { ...c, shade: false } : null });
  if (c.q < 0.55) m.box(-w - 0.14, w + 0.14, h, h + 0.12, -d - 0.14, d + 0.3, L.concrete, [236, 228, 216]);
  else {
    const u = r();
    m.quad(
      [-w - 0.15, h - 0.05, d + 0.4],
      [w + 0.15, h - 0.05, d + 0.4],
      [w + 0.15, h + 0.4, -d - 0.15],
      [-w - 0.15, h + 0.4, -d - 0.15],
      c.q < 0.8 ? L.tin : L.tile,
      WHITE,
      1,
      { u, rot: c.q < 0.8 },
    );
    m.quad(
      [-w - 0.15, h + 0.34, -d - 0.15],
      [w + 0.15, h + 0.34, -d - 0.15],
      [w + 0.15, h - 0.1, d + 0.4],
      [-w - 0.15, h - 0.1, d + 0.4],
      L.planks,
      WOOD,
      0.45,
    );
    for (const s of [-1, 1])
      m.sub(s * w, 0, 0, (s * Math.PI) / 2, () =>
        m.tri(s > 0 ? [-d, h, 0] : [d, h, 0], s > 0 ? [d, h, 0] : [-d, h + 0.34, 0], s > 0 ? [d, h + 0.34, 0] : [-d, h, 0], l, t, 0.9),
      );
  }
  if (b.zone !== 'town' && r() < 0.18) hayStack(m, w + 1.7, 0, 0.6 + r() * 0.25);
};
T.patra = (m, b, r) => {
  // tin shed or lean-to
  const c = paint(b),
    w = b.w / 2,
    d = b.d / 2,
    hf = 2.5,
    hb = 2.05,
    shut = c.k < 0.55,
    l = shut ? L.tin : L.brick,
    t = shut ? c.tin : WHITE;
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, hb, 0, l, t));
  for (const s of [1, -1])
    m.sub(s * w, 0, 0, (s * Math.PI) / 2, () =>
      m.quad([-d, 0, 0], [d, 0, 0], [d, s > 0 ? hb : hf, 0], [-d, s > 0 ? hf : hb, 0], l, t, [0.65, 0.65, 0.95, 0.95], { rot: shut }),
    );
  if (shut) {
    m.wall(-w, w, 0, hf, d, l, t, [hole(0, 0.05, Math.min(1.6, w * 1.1), 2.0)]);
    m.quad(
      [-w * 0.55, 0.05, d - 0.05],
      [w * 0.55, 0.05, d - 0.05],
      [w * 0.55, 2.05, d - 0.05],
      [-w * 0.55, 2.05, d - 0.05],
      L.metal,
      c.col,
      [0.6, 0.6, 0.85, 0.85],
    );
  } else {
    for (const s of [-1, 1]) m.pole([s * (w - 0.08), 0, d - 0.1], [s * (w - 0.08), hf, d - 0.1], 0.06, L.planks, WOOD, 6);
    m.quad([-w, 0.02, d], [w, 0.02, d], [w, 0.02, -d], [-w, 0.02, -d], L.soil, [200, 170, 140], 0.6);
    m.sub(0, 0, -d + 0.12, 0, () => m.wall(-w, w, 0, hb, 0, l, t, [], { shade: 0.6 }));
    if (r() < 0.5) pileOfSacks(m, -w + 0.2, w * 0.4, 0, -d + 0.2, -d + 1.0, 3, r);
    else m.box(-w * 0.7, w * 0.5, 0, 1.1, -d + 0.3, -d * 0.2, L.hay, [240, 226, 190], { ao0: 0.6 });
  }
  const o = 0.25,
    k = pick(r, [L.sheet, L.tin, L.tin]);
  m.quad([-w - o, hf, d + 0.45], [w + o, hf, d + 0.45], [w + o, hb + 0.1, -d - 0.25], [-w - o, hb + 0.1, -d - 0.25], k, c.tin, 1, { rot: k === L.tin });
  m.quad([-w - o, hb + 0.04, -d - 0.25], [w + o, hb + 0.04, -d - 0.25], [w + o, hf - 0.06, d + 0.45], [-w - o, hf - 0.06, d + 0.45], k, [140, 138, 134], 0.5, {
    rot: k === L.tin,
  });
  m.fine(() => {
    for (let i = 0; i < 4; i++) {
      const x = (r() - 0.5) * b.w * 0.8,
        z = (r() - 0.5) * b.d * 0.8;
      m.sub(x, hb + 0.1 + ((z + d + 0.25) / (b.d + 0.7)) * (hf - hb - 0.1), z, r(), () =>
        m.box(-0.13, 0.13, 0, 0.12, -0.1, 0.1, L.stone, WHITE, { skip: 'u' }),
      );
    }
  });
};
export { pileOfSacks, openSack, bench, stool, crates, rack, counter, hang, tyre, storey, outside, rooftop, rail, VEG, BRIGHT, SILK, FOOD };
