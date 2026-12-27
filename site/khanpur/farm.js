// The sandy road to Vipul's house: the house with its yard, the family next door, the farm pond, and what stands along the road
// (earth banks, wire nets, cactus, milkweed). Shapes are by eye from Street View (February 2024) and the satellite picture.
// Axes as in build.js: x = along the front, y = up, z = towards the front. In T.home x is east and z is the side of the road.
import { THREE, H, patch } from '../js/core.js';
import { L, rng } from '../js/mesher.js';
import { T } from '../js/buildings.js';
import {
  hole,
  windowAt,
  doorAt,
  charpai,
  pots,
  tankOn,
  dish,
  stairs,
  clothes,
  hayStack,
  chhana,
  barLeaf,
  gable,
  sack,
  place,
  floor,
  stop,
} from '../js/parts.js';
import { thambhlo, pataro, kinar, dado, bori, chhatri, CEMENT, KOTA, FLOWER } from './vado.js';

const CREAM = [252, 240, 214],
  PINK = [238, 190, 170],
  RED = [112, 62, 54], // the dark red of doors, windows and carved posts
  YEL = [246, 214, 128],
  TIN = [206, 210, 212],
  STEEL = [132, 138, 144],
  CEM = [226, 222, 216],
  WOOD = [128, 90, 60],
  DARK = [54, 44, 38],
  BRICK = [212, 210, 204];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  dim = (c, k) => c.map(v => Math.min(255, v * k));
// a block that stops everyone
export const block = (m, x0, x1, z0, z1, o = {}) => stop(m, x0, x1, z0, z1, { foot: 0, ...o });

/* ---------- parts of the house ---------- */
// cream pillar with a turned shaft, pink foot and head, as along the verandahs
export function stambh(m, x, z, y0, y1, c = CREAM, p = PINK) {
  const s = 0.15,
    h = y1 - y0;
  m.box(x - s, x + s, y0, y0 + h * 0.2, z - s, z + s, L.plaster, p, { skip: 'u' });
  m.box(x - s - 0.03, x + s + 0.03, y0 + h * 0.2, y0 + h * 0.225, z - s - 0.03, z + s + 0.03, L.plaster, c);
  m.lathe(
    [
      [0.13, y0 + h * 0.225],
      [0.09, y0 + h * 0.27],
      [0.125, y0 + h * 0.34],
      [0.115, y0 + h * 0.5],
      [0.095, y0 + h * 0.72],
      [0.13, y0 + h * 0.78],
      [0.09, y0 + h * 0.82],
    ],
    x,
    z,
    10,
    L.plaster,
    c,
  );
  m.box(x - s, x + s, y0 + h * 0.82, y1, z - s, z + s, L.plaster, p, { skip: 'tu' });
  for (const k of [-1, 1]) {
    // a small bracket on each side under the beam
    const a = x + k * s,
      b = x + k * (s + 0.3),
      q = [
        [a, y1 - 0.3, z + 0.06],
        [b, y1 - 0.06, z + 0.06],
        [b, y1, z + 0.06],
        [a, y1, z + 0.06],
      ],
      w = q.map(v => [v[0], v[1], z - 0.06]);
    k > 0 ? m.quad(...q, L.plaster, c) : m.quad(q[1], q[0], q[3], q[2], L.plaster, c);
    k > 0 ? m.quad(w[1], w[0], w[3], w[2], L.plaster, c) : m.quad(...w, L.plaster, c);
    k > 0 ? m.quad(w[0], w[1], q[1], q[0], L.plaster, c, 0.6) : m.quad(q[0], q[1], w[1], w[0], L.plaster, c, 0.6);
  }
}
// carved wooden post of the old tiled house
function lakdu(m, x, z, y0, y1) {
  const h = y1 - y0;
  m.box(x - 0.11, x + 0.11, y0, y0 + 0.16, z - 0.11, z + 0.11, L.stone, [190, 176, 160], { skip: 'u' });
  m.box(x - 0.075, x + 0.075, y0 + 0.16, y0 + h * 0.36, z - 0.075, z + 0.075, L.planks, RED, { rot: true, skip: 'u' });
  m.lathe(
    [
      [0.075, y0 + h * 0.36],
      [0.05, y0 + h * 0.4],
      [0.082, y0 + h * 0.46],
      [0.06, y0 + h * 0.52],
      [0.062, y0 + h * 0.74],
      [0.085, y0 + h * 0.79],
      [0.055, y0 + h * 0.83],
    ],
    x,
    z,
    8,
    L.planks,
    RED,
  );
  m.box(x - 0.085, x + 0.085, y0 + h * 0.83, y1 - 0.1, z - 0.085, z + 0.085, L.planks, RED, { rot: true });
  m.box(x - 0.36, x + 0.36, y1 - 0.12, y1, z - 0.07, z + 0.07, L.planks, dim(RED, 0.9));
}
// railing of turned balusters between two rails, facing +z
function kathedo(m, x0, x1, y, h, z, c = CREAM) {
  m.box(x0, x1, y, y + 0.09, z - 0.09, z + 0.09, L.plaster, c);
  m.box(x0 - 0.02, x1 + 0.02, y + h - 0.09, y + h, z - 0.11, z + 0.11, L.plaster, c);
  const n = Math.max(2, Math.round((x1 - x0) / 0.235)),
    a = y + 0.09,
    g = h - 0.18;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    if (i === 0 || i === n || i % 9 === 0) m.box(x - 0.08, x + 0.08, a, a + g, z - 0.08, z + 0.08, L.plaster, c, { skip: 'tu' });
    else
      m.fine(() =>
        m.lathe(
          [
            [0.05, a],
            [0.03, a + g * 0.12],
            [0.062, a + g * 0.36],
            [0.03, a + g * 0.72],
            [0.05, a + g],
          ],
          x,
          z,
          6,
          L.plaster,
          c,
        ),
      );
  }
}
// iron sheets or tiles over four corner heights: back left, back right, front right, front left as [x, y, z]
export function sheet(m, a, b, c, d, l, t, under = [206, 206, 202], th = 0.04) {
  m.quad(d, c, b, a, l, t, 1, { rot: l === L.tin });
  const u = p => [p[0], p[1] - th, p[2]];
  m.quad(u(a), u(b), u(c), u(d), l, under, 0.72, { rot: l === L.tin });
  m.quad(u(d), u(c), c, d, L.flat, dim(t, 0.72), 0.8);
}
// a wall whose top follows a roof: points [x, height] from left to right, facing +z
export function skyWall(m, p, z, l, t, y0 = 0, o = {}) {
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, ya] = p[i],
      [b, yb] = p[i + 1],
      e = Math.min(ya, yb);
    m.wall(
      a,
      b,
      y0,
      e,
      z,
      l,
      t,
      (o.holes || []).filter(h => h.x0 >= a && h.x1 <= b),
      { eave: 0, u: a * 0, band: o.band, bt: o.bt, bl: o.bl },
    );
    if (ya > e + 0.01) m.tri([a, e, z], [b, e, z], [a, ya, z], l, t, 0.98);
    if (yb > e + 0.01) m.tri([a, e, z], [b, e, z], [b, yb, z], l, t, 0.98);
  }
}
// steel drum or milk can
export const drum = (m, x, y, z, r, h, c) =>
  m.lathe(
    [
      [r, y],
      [r * 1.03, y + h * 0.04],
      [r, y + h * 0.08],
      [r, y + h * 0.32],
      [r * 1.04, y + h * 0.35],
      [r, y + h * 0.38],
      [r, y + h * 0.64],
      [r * 1.04, y + h * 0.67],
      [r, y + h * 0.7],
      [r, y + h * 0.95],
      [r * 1.03, y + h],
      [r * 0.9, y + h * 0.985],
      [0, y + h * 0.98],
    ],
    x,
    z,
    12,
    L.flat,
    c,
    { ao: v => 0.7 + 0.3 * Math.min((v - y) / 0.4, 1) },
  );
export const matlu = (m, x, y, z, s, c) =>
  m.lathe(
    [
      [0.06 * s, y],
      [0.15 * s, y + 0.07 * s],
      [0.18 * s, y + 0.17 * s],
      [0.14 * s, y + 0.28 * s],
      [0.075 * s, y + 0.33 * s],
      [0.1 * s, y + 0.37 * s],
      [0, y + 0.36 * s],
    ],
    x,
    z,
    10,
    L.flat,
    c,
    { ao: v => 0.65 + 0.35 * Math.min((v - y) / 0.2, 1) },
  );
// plastic chair
function khurshi(m, x, z, ry, c) {
  m.fine(() =>
    m.sub(x, 0, z, ry, () => {
      for (const a of [-0.21, 0.21]) for (const b of [-0.2, 0.2]) m.pole([a, 0.42, b], [a * 1.15, 0, b * 1.2], 0.018, L.flat, c, 4);
      m.box(-0.24, 0.24, 0.41, 0.45, -0.23, 0.24, L.flat, c);
      m.quad([-0.23, 0.45, -0.2], [0.23, 0.45, -0.2], [0.21, 0.88, -0.29], [-0.21, 0.88, -0.29], L.flat, c, 0.95);
      m.quad([0.23, 0.45, -0.22], [-0.23, 0.45, -0.22], [-0.21, 0.88, -0.31], [0.21, 0.88, -0.31], L.flat, c, 0.8);
      for (const a of [-1, 1]) m.box(a * 0.25 - 0.02, a * 0.25 + 0.02, 0.62, 0.65, -0.24, 0.2, L.flat, c);
      for (const a of [-1, 1]) m.pole([a * 0.25, 0.63, 0.18], [a * 0.23, 0.43, 0.2], 0.015, L.flat, c, 4);
    }),
  );
}
// a door with two boarded leaves and a small step of light under the lintel; shut
export const bar = (m, x, y, w, h, z, r, wall, col = RED) => doorAt(m, x, y, w, h, z, r, { wall, col, open: false }),
  bari = (m, x, y, w, h, z, r, wall, col = RED) => windowAt(m, x, y, w, h, z, r, { wall, col, shade: false });

/* ---------- the house ---------- */
T.home = (m, b, r, S, F, G) => {
  /* the long house on the left: roof of cement sheets, rooms behind a verandah on red-brown pillars (Vipul's photo) */
  m.sub(-16.8, 0, -7.2, 0, () => {
    const w = 5.6,
      d = 3.05,
      p = 0.38,
      e = 2.95,
      k = 4.35,
      zr = -0.35,
      C = [250, 234, 180],
      yo = e - ((k - e) * 0.5) / d;
    m.box(
      -w,
      w,
      0,
      p,
      -d,
      d,
      L.aras,
      KOTA.map(v => v * 1.25),
      { ao0: 0.6, tt: KOTA.map(v => v * 1.12), skip: 'u' },
    );
    const O = [hole(-3.9, p, 1.05, 2.0), hole(-1.9, p + 0.95, 1.0, 1.1), hole(0.3, p, 1.05, 2.0), hole(2.3, p + 0.95, 1.0, 1.1), hole(4.3, p, 1.05, 2.0)];
    m.wall(-w, w, p, e + 1.0, zr, L.plaster, C, O, { eave: 0.5, shade: 0.88 });
    O.forEach((o, i) => (i % 2 ? bari : bar)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zr, r, C));
    dado(
      m,
      [
        [-w + 0.2, -4.43],
        [-3.37, -0.23],
        [0.83, 3.77],
        [4.83, w],
      ],
      p,
      p + 0.92,
      zr + 0.012,
      L.phul,
      FLOWER,
      0,
    );
    m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, e, 0, L.oldplaster, CREAM));
    for (const s of [1, -1])
      m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
        // at the far end the wall runs on to the front of the verandah
        m.wall(s > 0 ? 0.35 : -d, d, 0, e, 0, L.oldplaster, CREAM);
        m.tri([-d, e, 0], [d, e, 0], [0, k, 0], L.oldplaster, CREAM, 0.95);
        m.tri([d, e, -0.12], [-d, e, -0.12], [0, k, -0.12], L.oldplaster, CREAM, 0.6);
        m.box(-0.2, 0.2, e + 0.45, e + 0.85, 0.005, 0.02, L.flat, DARK, { skip: 'b' });
      });
    m.quad([-w + 0.2, p, d], [-w + 0.2, p, zr], [-w + 0.2, e + 0.95, zr], [-w + 0.2, e, d], L.plaster, C, [0.85, 0.75, 0.6, 0.8]);
    m.sub(-w + 0.2, 0, 0, Math.PI / 2, () => dado(m, [[-d, -zr]], p, p + 0.92, 0.012, L.phul, FLOWER, 0));
    m.quad([-w, 0, d + 0.002], [-w + 0.2, 0, d + 0.002], [-w + 0.2, e, d + 0.002], [-w, e, d + 0.002], L.plaster, C, [0.7, 0.7, 1, 1]);
    block(m, -w, -w + 0.2, zr, d);
    for (const s of [1, -1])
      m.sub(0, 0, 0, s > 0 ? 0 : Math.PI, () =>
        pataro(m, [-w - 0.12, k + 0.05, 0], [w + 0.12, k + 0.05, 0], [w + 0.12, yo + 0.05, d + 0.5], [-w - 0.12, yo + 0.05, d + 0.5]),
      );
    m.pole([-w - 0.1, k + 0.08, 0], [w + 0.1, k + 0.08, 0], 0.1, L.concrete, [204, 196, 184], 8);
    for (const s of [1, -1])
      kinar(
        m,
        s > 0 ? w - 0.12 : -w - 0.14,
        s > 0 ? w + 0.14 : -w + 0.12,
        [
          [d + 0.12, e - 0.03],
          [0, k],
          [-d - 0.12, e - 0.03],
        ],
        0.22,
        L.oldplaster,
        [206, 194, 172],
        [156, 146, 132],
      );
    const px = i => -w + 0.95 + (i * (2 * w - 1.15)) / 4;
    for (let i = 0; i < 5; i++) thambhlo(m, px(i), d - 0.26, p, e - 0.13, { base: 0.26, hira: 1 });
    m.box(-w, w, e - 0.13, e + 0.05, d - 0.35, d - 0.17, L.planks, [92, 56, 44]);
    m.fine(() => {
      for (let i = 0; i < 12; i++) m.pole([-w + 0.3 + i * 0.98, e + 0.02, d - 0.05], [-w + 0.3 + i * 0.98, e + 0.95, zr], 0.035, L.planks, [104, 68, 54], 4);
      // painted flowers with four petals over the windows and doors, sockets on the end wall
      const petal = (x, y, c) => {
        for (let q = 0; q < 4; q++) {
          const a = (q * Math.PI) / 2,
            u = [Math.cos(a), Math.sin(a)],
            v = [-u[1], u[0]],
            z = zr + 0.02,
            P = (f, g) => [x + u[0] * f + v[0] * g, y + u[1] * f + v[1] * g, z];
          m.quad(P(0.02, 0), P(0.1, -0.055), P(0.22, 0), P(0.1, 0.055), L.flat, c);
        }
      };
      for (const x of [-4.9, -2.9, -0.9, 1.35, 3.35]) petal(x, p + 1.72, [156, 104, 62]);
      m.sub(-w + 0.2, 0, 0, Math.PI / 2, () => {
        m.box(-1.75, -1.35, p + 1.32, p + 1.47, 0, 0.04, L.flat, [226, 224, 216], { skip: 'b' });
        m.box(-1.6, -1.42, p + 1.18, p + 1.3, 0, 0.04, L.flat, [226, 224, 216], { skip: 'b' });
        m.box(-1.3, -0.95, p + 1.6, p + 1.92, 0, 0.1, L.flat, [52, 46, 44], { skip: 'b' });
      });
      // clothes over a line at the near end
      m.pole([0.9, p + 1.75, d - 0.8], [w - 0.3, p + 1.75, d - 0.8], 0.007, L.flat, [206, 206, 200], 3);
      for (const [x, n, h, c] of [
        [1.5, 0.65, 0.9, [56, 122, 74]],
        [3.9, 0.7, 0.75, [238, 236, 228]],
        [4.7, 0.5, 0.95, [176, 44, 44]],
      ])
        for (const s of [1, -1]) {
          const q = [
            [x, p + 1.75 - h, d - 0.8 + s * 0.02],
            [x + n, p + 1.72 - h, d - 0.8 + s * 0.02],
            [x + n, p + 1.76, d - 0.8],
            [x, p + 1.76, d - 0.8],
          ];
          s > 0 ? m.quad(...q, L.flat, c, [0.8, 0.86, 1, 1]) : m.quad(q[1], q[0], q[3], q[2], L.flat, c, [0.7, 0.75, 0.9, 0.9]);
        }
      // round tins hung on the wall behind the sacks
      for (const [x, y] of [
        [-3.15, 0.55],
        [-3.1, 0.95],
      ])
        m.lathe(
          [
            [0.2, p + y],
            [0.21, p + y + 0.02],
            [0.04, p + y + 0.05],
            [0, p + y + 0.05],
          ],
          x,
          zr + 0.25,
          12,
          L.flat,
          STEEL,
        );
    });
    // grain in jute sacks: a pile lying at the wall, others standing in front of it
    const J = [
      [196, 154, 104],
      [206, 166, 116],
      [184, 142, 94],
      [212, 176, 128],
    ];
    for (let a = 0; a < 4; a++)
      for (let i = 0; i < 3 - (a > 2); i++)
        bori(m, -2.35 + i * 0.86 + (a % 2) * 0.2, p + a * 0.235, 0.12 + (a % 2) * 0.05, (r() - 0.5) * 0.22, 1, J[(a + i) % 4]);
    for (const [x, z, s, i] of [
      [-2.7, 1.0, 1.12, 1],
      [-2.1, 0.92, 1.05, 3],
      [-1.45, 1.02, 1.1, 0],
    ])
      m.sub(0, p, 0, 0, () => sack(m, x, z, s, J[i]));
    bori(m, -3.2, p, 1.55, 0.5, 0.95, J[2]);
    m.fine(() => bori(m, -4.75, p, 1.5, 1.2, 0.6, [226, 120, 156]));
    block(m, -3.6, -0.3, zr, 1.4, { thin: 1 });
    charpai(m, 3.2, 1.35, Math.PI / 2, p);
    sack(m, 5.1, 0.1, 1.1, [222, 206, 176]);
    floor(m, -w, w, zr, d, p, p, e + 0.4);
    floor(m, -w, w, d, d + 0.55, p, 0);
    block(m, -w, w, -d, zr);
    block(m, -w, w, zr, d, { ride: 1, foot: 0 });
    for (let i = 0; i < 5; i++) stop(m, px(i) - 0.24, px(i) + 0.24, d - 0.5, d - 0.02, { thin: 1 });
  });

  /* the porch before it and before the two-storey part: sheets on iron posts, red and grey paving, nests for the birds (Vipul's photo) */
  {
    const x0 = -13.9,
      x1 = 0.7,
      z0 = -4.6,
      z1 = -0.75,
      zf = -4.15,
      p = 0.04,
      zp = z1 - 0.18,
      IRON = [136, 70, 48],
      RP = [255, 150, 134],
      GP = [226, 234, 240],
      px = i => x0 + 0.12 + (i * (x1 - x0 - 0.24)) / 6,
      pave = (a, b, c, e, t) => m.quad([a, p, e], [b, p, e], [b, p, c], [a, p, c], L.pavers, t, 1, { u: a / 1.8, v: -e / 1.8 });
    pave(x0, x0 + 0.65, zf, z1, RP);
    pave(x1 - 0.65, x1, zf, z1, RP);
    for (const [a, b, t] of [
      [z1 - 0.6, z1, RP],
      [-2.7, z1 - 0.6, GP],
      [-3.3, -2.7, RP],
      [zf, -3.3, GP],
    ])
      pave(x0 + 0.65, x1 - 0.65, a, b, t);
    m.box(x0 - 0.08, x1, -0.1, p + 0.012, z1, z1 + 0.08, L.concrete, CEM, { skip: 'u' });
    m.box(x0 - 0.08, x0, -0.1, p + 0.012, zf, z1, L.concrete, CEM, { skip: 'u' });
    // step before the doors of the two-storey part
    m.box(
      -9.0,
      -1.4,
      0,
      0.32,
      -4.3,
      -3.8,
      L.aras,
      KOTA.map(v => v * 1.2),
      { skip: 'ub', ao0: 0.7 },
    );
    floor(m, -9.0, -1.4, -4.3, -3.8, 0.32, 0.32, 2.3);
    floor(m, -9.0, -1.4, -3.8, -3.4, 0.32, p);
    for (let i = 0; i < 7; i++) {
      m.box(px(i) - 0.042, px(i) + 0.042, 0, 2.3, zp - 0.042, zp + 0.042, L.flat, IRON, { skip: 'tu', ao0: 0.75 });
      stop(m, px(i) - 0.1, px(i) + 0.1, zp - 0.1, zp + 0.1, { thin: 1 });
    }
    m.box(x0, x1, 2.28, 2.36, zp - 0.04, zp + 0.04, L.flat, IRON, { ao0: 0.8 });
    pataro(m, [x0 - 0.2, 2.8, z0], [x1 + 0.2, 2.8, z0], [x1 + 0.2, 2.4, z1 + 0.35], [x0 - 0.2, 2.4, z1 + 0.35], CEMENT, 1);
    for (const i of [0, 2, 4, 6]) m.pole([px(i), 2.34, zp], [px(i), 2.68, z0 + 0.1], 0.04, L.flat, [52, 42, 40], 4);
    m.fine(() => {
      for (const f of [0.35, 0.68]) m.pole([x0, 2.35 + f * 0.36, zp + f * (z0 - zp)], [x1, 2.35 + f * 0.36, zp + f * (z0 - zp)], 0.03, L.flat, IRON, 4);
    });
    // rain pipe along the edge
    m.pole([x0 - 0.32, 2.3, z1 + 0.4], [x1 + 0.3, 2.36, z1 + 0.4], 0.07, L.flat, [214, 210, 204], 9);
    m.fine(() => {
      for (let i = 0; i < 8; i++) m.pole([x0 + 0.5 + i * 1.9, 2.24, z1 + 0.42], [x0 + 0.5 + i * 1.9, 2.42, z1 + 0.2], 0.008, L.flat, DARK, 3);
      // nests: yellow boxes and round clay pots by turns
      for (let i = 0; i < 14; i++) {
        const x = x0 + 0.55 + i * 1.02,
          z = zp - 0.02;
        if (i % 2) {
          const c = [222, 196, 58];
          m.box(x - 0.1, x + 0.1, 1.98, 2.18, z - 0.1, z + 0.1, L.flat, c, { ao0: 0.85 });
          for (const s of [-1, 1])
            m.quad(
              ...(s < 0
                ? [
                    [x - 0.13, 2.17, z + 0.13],
                    [x, 2.27, z + 0.13],
                    [x, 2.27, z - 0.13],
                    [x - 0.13, 2.17, z - 0.13],
                  ]
                : [
                    [x, 2.27, z + 0.13],
                    [x + 0.13, 2.17, z + 0.13],
                    [x + 0.13, 2.17, z - 0.13],
                    [x, 2.27, z - 0.13],
                  ]),
              L.flat,
              [126, 78, 44],
            );
          for (const s of [0, Math.PI]) m.sub(x, 0, z, s, () => m.tri([-0.1, 2.18, 0.1], [0.1, 2.18, 0.1], [0, 2.26, 0.1], L.flat, c));
          m.sub(x, 2.09, z + 0.102, 0, () => {
            for (let k = 0; k < 8; k++)
              m.tri(
                [0, 0, 0],
                [Math.cos(k * 0.785) * 0.035, Math.sin(k * 0.785) * 0.035, 0],
                [Math.cos((k + 1) * 0.785) * 0.035, Math.sin((k + 1) * 0.785) * 0.035, 0],
                L.flat,
                [40, 28, 22],
              );
          });
        } else {
          m.pole([x, 2.24, z], [x, 2.32, z], 0.006, L.flat, DARK, 3);
          m.lathe(
            [
              [0, 1.95],
              [0.08, 1.965],
              [0.13, 2.05],
              [0.12, 2.15],
              [0.06, 2.23],
              [0, 2.24],
            ],
            x,
            z,
            11,
            L.flat,
            [186, 92, 58],
            { ao: y => 0.75 + (y - 1.95) * 0.8 },
          );
          m.sub(x, 2.09, z + 0.126, 0, () => {
            for (let k = 0; k < 8; k++)
              m.tri(
                [0, 0, 0],
                [Math.cos(k * 0.785) * 0.032, Math.sin(k * 0.785) * 0.032, -0.004],
                [Math.cos((k + 1) * 0.785) * 0.032, Math.sin((k + 1) * 0.785) * 0.032, -0.004],
                L.flat,
                [40, 24, 20],
              );
          });
        }
      }
    });
    floor(m, x0, x1, zf, z1, p, p, 2.3);
    block(m, x0, x1, zf, z1, { ride: 1, foot: 0 });
    charpai(m, -11.6, -2.7, Math.PI / 2 + 0.05, p);
    khurshi(m, -9.9, -1.9, 0.5, [226, 226, 220]);
    // water stand with pots, and a swing cot
    m.sub(0, p, 0, 0, () => pots(m, -9.75, -3.7, 0, r));
    m.fine(() => {
      for (const x of [-4.1, -2.4]) for (const s of [-0.3, 0.3]) m.pole([x, 2.5, -2.1 + s * 0.3], [x, p + 0.5, -2.1 + s], 0.012, L.flat, [168, 150, 90], 4);
      m.box(-4.25, -2.25, p + 0.44, p + 0.51, -2.48, -1.72, L.planks, [150, 92, 56]);
      m.box(-4.25, -2.25, p + 0.51, p + 0.95, -2.5, -2.45, L.planks, [150, 92, 56]);
    });
  }

  /* the net to the west of the tin house: jute sacks dry on it, a sheet leans before it (net and posts: `nets` in the layout) */
  m.fine(() => {
    const z = -4.24,
      jute = (x, n, y0, y1, c) => {
        const N = 7;
        for (let i = 0; i < N; i++) {
          const f = k => 0.035 * Math.sin(k * 2.3 + x * 5),
            a = x + (n * i) / N,
            b = x + (n * (i + 1)) / N,
            lo = k => y0 + 0.05 * Math.sin(k * 1.7 + x);
          m.quad([a, lo(i), z + 0.05 + f(i)], [b, lo(i + 1), z + 0.05 + f(i + 1)], [b, y1, z + 0.03], [a, y1, z + 0.03], L.lipan, c, [0.78, 0.78, 1, 1]);
          m.quad([b, lo(i + 1), z - 0.03 + f(i + 1)], [a, lo(i), z - 0.03 + f(i)], [a, y1, z + 0.02], [b, y1, z + 0.02], L.lipan, c, [0.65, 0.65, 0.85, 0.85]);
        }
      };
    jute(-23.55, 0.72, 0.5, 1.5, [226, 170, 104]);
    jute(-26.7, 0.78, 0.72, 1.5, [232, 178, 112]);
    for (const [x, q, g] of [
      [-23.0, 0.0, 0.3],
      [-23.7, 0.02, -0.5],
      [-23.3, 0.16, 0.9],
    ])
      bori(m, x, q, z + 0.55, g, 0.85, [198, 160, 122]);
    m.pole([-24.35, 0.05, z + 0.5], [-24.05, 0.75, z + 0.14], 0.075, L.flat, [70, 150, 196], 8);
    m.sub(-26.1, 0, z + 1.1, 0.25, () => {
      pataro(m, [-0.95, 0.78, -0.5], [0.95, 0.72, -0.5], [0.95, 0, 0.05], [-0.95, 0.03, 0.05], [186, 168, 152], 1);
      m.pole([-0.98, 0, 0.5], [-0.9, 0.86, -0.52], 0.03, L.planks, [168, 110, 78], 5);
    });
  });
  block(m, -24.0, -22.5, -4.1, -3.3, { thin: 1 });

  /* cream house with an upper floor: balcony with turned balusters, sheet roof that comes down over it */
  m.sub(-5.2, 0, -7.4, 0, () => {
    const w = 3.75,
      d = 3.4,
      h = 3.15,
      zb = 0.75, // front wall of the upper room
      zr = -1.35, // ridge
      yr = 7.0,
      y1 = h + 0.17,
      roof = z => (z < zr ? 5.95 + ((yr - 5.95) * (z + d)) / (zr + d) : yr - ((yr - 5.45) * (z - zr)) / (d + 0.45 - zr));
    const O = [hole(-1.9, 0.32, 1.1, 2.1), hole(0.2, 1.15, 1.1, 1.2), hole(2.2, 0.32, 1.1, 2.1)];
    m.wall(-w, w, 0, h, d - 0.25, L.plaster, CREAM, O, { band: 1.25, bt: PINK, shade: 0.88 });
    O.forEach((o, i) => (i === 1 ? bari : bar)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, d - 0.25, r, CREAM));
    m.box(-w - 0.12, w + 0.12, h, y1, -d - 0.1, d + 0.3, L.concrete, CREAM, { ao0: 0.7 });
    m.box(-w - 0.14, w + 0.14, h - 0.04, y1 + 0.03, d + 0.3, d + 0.34, L.plaster, PINK);
    // side and back walls, up to the roof
    for (const s of [1, -1])
      m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
        const q = z => (s > 0 ? -z : z);
        m.wall(-d, d, 0, h, 0, L.plaster, CREAM);
        const P = [
          [q(-d), roof(-d)],
          [q(zr), yr - 0.02],
          [q(zb), roof(zb) - 0.02],
        ].sort((a, c) => a[0] - c[0]);
        skyWall(m, P, 0, L.plaster, CREAM, y1, { holes: [hole(q(-1.9), y1 + 1.0, 0.9, 1.1)].filter(o => s < 0 || o) });
        bari(m, q(-1.9), y1 + 1.0, 0.9, 1.1, 0, r, CREAM);
        for (const g of [-0.16, 0.16]) m.box(q(zr) + g - 0.1, q(zr) + g + 0.1, 6.15, 6.45, 0.004, 0.015, L.flat, DARK, { skip: 'b' });
      });
    m.sub(0, 0, -d, Math.PI, () => {
      m.wall(-w, w, 0, h, 0, L.plaster, CREAM);
      const q = [hole(1.8, y1 + 0.95, 1.1, 1.1), hole(-1.8, y1 + 0.95, 1.1, 1.1)];
      m.wall(-w, w, y1, 5.95, 0, L.plaster, CREAM, q);
      q.forEach(o => bari(m, (o.x0 + o.x1) / 2, o.y0, 1.1, 1.1, 0, r, CREAM));
    });
    const Q = [hole(-2.3, y1 + 0.85, 1.15, 1.2), hole(0, y1, 1.15, 2.05), hole(2.3, y1 + 0.85, 1.15, 1.2)];
    m.wall(-w, w, y1, roof(zb) - 0.03, zb, L.plaster, CREAM, Q, { shade: 0.92 });
    Q.forEach((o, i) => (i === 1 ? bar : bari)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zb, r, CREAM));
    m.fine(() => {
      for (const o of [Q[0], Q[2]]) m.box(o.x0 - 0.1, o.x1 + 0.1, o.y0 - 0.1, o.y0 - 0.02, zb, zb + 0.1, L.plaster, RED);
    });
    kathedo(m, -w, w, y1, 0.92, d + 0.14);
    for (const s of [1, -1])
      m.sub(s * (w + 0.02), 0, (zb + d + 0.14) / 2, Math.PI / 2, () => kathedo(m, -(d + 0.14 - zb) / 2, (d + 0.14 - zb) / 2, y1, 0.92, 0));
    for (const x of [-w + 0.05, 0, w - 0.05]) m.pole([x, y1, d + 0.14], [x, roof(d + 0.14) - 0.05, d + 0.14], 0.045, L.flat, x ? STEEL : [150, 92, 60], 6);
    sheet(m, [-w - 0.35, yr, zr], [w + 0.35, yr, zr], [w + 0.35, roof(d + 0.45), d + 0.45], [-w - 0.35, roof(d + 0.45), d + 0.45], L.tin, TIN);
    sheet(m, [w + 0.35, yr, zr], [-w - 0.35, yr, zr], [-w - 0.35, roof(-d) - 0.12, -d - 0.3], [w + 0.35, roof(-d) - 0.12, -d - 0.3], L.tin, TIN);
    m.box(-w - 0.35, w + 0.35, yr - 0.02, yr + 0.05, zr - 0.13, zr + 0.13, L.tin, dim(TIN, 0.94));
    dish(m, w - 0.4, y1 + 0.92, d + 0.14, 0.5);
    m.fine(() => {
      // a red quilt airs over the railing
      const z = d + 0.27;
      m.quad([-2.6, y1 + 0.15, z], [-1.3, y1 + 0.18, z], [-1.3, y1 + 0.95, z], [-2.6, y1 + 0.95, z], L.flat, [178, 58, 62], [0.8, 0.8, 1, 1]);
      for (let i = 0; i < 4; i++)
        m.quad(
          [-2.5 + i * 0.3, y1 + 0.24, z + 0.006],
          [-2.32 + i * 0.3, y1 + 0.24, z + 0.006],
          [-2.32 + i * 0.3, y1 + 0.88, z + 0.006],
          [-2.5 + i * 0.3, y1 + 0.88, z + 0.006],
          L.flat,
          [232, 176, 80],
        );
    });
    block(m, -w, w, -d, d - 0.25);
  });
  // open stair to the balcony, in the gap beside it
  m.sub(-0.93, 0, 0, 0, () => stairs(m, 0, -9.9, 1, 3.3, 0.92, 20, CEM));
  block(m, -1.45, -0.4, -10.7, -4.2);

  /* yellow rooms with a flat roof */
  m.sub(5.8, 0, -7.4, 0, () => {
    const w = 6.15,
      d = 3.15,
      p = 0.36,
      h = 3.25;
    m.box(-w, w, 0, p, -d, d + 0.95, L.stone, [222, 200, 178], { ao0: 0.6, lt: L.floor, tt: [214, 200, 186] });
    const O = [hole(-4.7, p, 1.1, 2.1), hole(-2.75, p + 0.9, 1.15, 1.2), hole(-0.6, p, 1.1, 2.1), hole(1.4, p + 0.9, 1.15, 1.2), hole(3.4, p, 1.1, 2.1)];
    m.wall(-w, w, p, h, d, L.plaster, YEL, O, { band: p + 0.8, bt: [212, 152, 116] });
    O.forEach((o, i) => (i % 2 ? bari : bar)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, d, r, YEL));
    for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.wall(-d, d, 0, h, 0, L.plaster, YEL, [], { band: p + 0.8, bt: [212, 152, 116] }));
    m.sub(0, 0, -d, Math.PI, () => {
      const q = [hole(-3.4, 1.4, 1, 1.1), hole(2.8, 1.4, 1, 1.1)];
      m.wall(-w, w, 0, h, 0, L.plaster, YEL, q);
      q.forEach(o => bari(m, (o.x0 + o.x1) / 2, o.y0, 1, 1.1, 0, r, YEL));
    });
    m.box(-w - 0.15, w + 0.15, h, h + 0.15, -d - 0.12, d + 0.95, L.concrete, [250, 236, 196], { ao0: 0.7 });
    m.box(-w - 0.16, w + 0.16, h - 0.03, h + 0.18, d + 0.95, d + 0.99, L.plaster, [212, 152, 116]);
    for (const z of [-d, d]) m.box(-w, w, h + 0.15, h + 0.5, z - 0.1, z + 0.02, L.plaster, YEL);
    for (const x of [-w, w - 0.1]) m.box(x, x + 0.1, h + 0.15, h + 0.5, -d, d, L.plaster, YEL);
    m.fine(() => {
      // rods left standing for a next floor, and dry stalks stored on the roof
      for (const x of [-w + 0.2, -2, 2, w - 0.2])
        for (const z of [-d + 0.15, d - 0.15])
          for (const k of [-0.07, 0.07]) m.pole([x + k, h + 0.4, z], [x + k * 1.6, h + 1.15 + r() * 0.25, z + k], 0.011, L.flat, [120, 66, 46], 3);
    });
    m.sub(1.5, h + 0.15, -0.6, 0.1, () => {
      for (let i = 0; i < 26; i++) {
        const z = (r() - 0.5) * 1.6,
          y = 0.08 + r() * 0.5 * (1 - Math.abs(z) / 0.95);
        m.pole([-1.6 - r() * 0.4, y, z], [1.5 + r() * 0.6, y + (r() - 0.5) * 0.12, z + (r() - 0.5) * 0.3], 0.05, L.hay, [226, 204, 160], 4);
      }
    });
    floor(m, -w, w, d, d + 0.95, p, p, h);
    floor(m, -w, w, d + 0.95, d + 1.45, p, 0);
    block(m, -w, w, -d, d);
    block(m, -w, w, d, d + 0.95, { ride: 1, foot: 0 });
    khurshi(m, -1.7, d + 1.9, 0.4, [84, 112, 160]);
    khurshi(m, -0.7, d + 2.3, -0.5, [168, 84, 78]);
  });

  /* white wash room at its right end, with the black water tank */
  m.sub(10.75, 0, -2.0, 0, () => {
    const W = [250, 248, 240];
    m.wall(-1.15, 1.15, 0, 2.35, 1.0, L.oldplaster, W, [hole(-0.3, 0.12, 0.75, 1.85)]);
    doorAt(m, -0.3, 0.12, 0.75, 1.85, 1.0, r, { wall: W, col: [86, 132, 160], open: false });
    for (const s of [1, -1]) m.sub(s * 1.15, 0, 0, (s * Math.PI) / 2, () => m.wall(-1, 1, 0, 2.35, 0, L.oldplaster, W));
    m.sub(0, 0, -1, Math.PI, () => m.wall(-1.15, 1.15, 0, 2.35, 0, L.oldplaster, W));
    m.box(-1.25, 1.25, 2.35, 2.47, -1.1, 1.1, L.concrete, CEM);
    tankOn(m, 0.25, 2.47, -0.1, () => 0);
    m.fine(() => {
      for (const x of [-1.05, -0.85]) for (const z of [-0.85, 0.85]) m.pole([x, 2.47, z], [x + 0.05, 3.3, z], 0.011, L.flat, [120, 66, 46], 3);
      m.pole([1.2, 0.05, 0.6], [1.2, 2.6, 0.6], 0.025, L.flat, [230, 230, 226], 5);
      m.pole([1.2, 2.6, 0.6], [0.7, 2.6, 0.1], 0.025, L.flat, [230, 230, 226], 5);
    });
    // tap, stone and buckets
    m.box(-1.9, -1.2, 0, 0.12, -0.3, 0.9, L.stone, [206, 196, 184]);
    m.pole([-1.25, 0.1, 0.3], [-1.25, 0.95, 0.3], 0.02, L.flat, [160, 160, 160], 5);
    m.fine(() => {
      m.pole([-1.25, 0.93, 0.3], [-1.42, 0.9, 0.3], 0.018, L.flat, [190, 160, 70], 5);
      m.lathe(
        [
          [0.1, 0.12],
          [0.14, 0.4],
          [0.15, 0.42],
          [0.12, 0.38],
          [0, 0.3],
        ],
        -1.55,
        0.25,
        10,
        L.flat,
        [52, 104, 168],
      );
      m.lathe(
        [
          [0.1, 0.12],
          [0.14, 0.4],
          [0.15, 0.42],
          [0.12, 0.38],
          [0, 0.3],
        ],
        -1.6,
        0.68,
        10,
        L.flat,
        [196, 60, 52],
      );
    });
    block(m, -1.2, 1.2, -1.05, 1.05);
  });

  /* the high cattle shed: steel posts and trusses, ridge from north to south, open sides */
  m.sub(16.8, 0, -5.4, Math.PI / 2, () => {
    const w = 6.1,
      d = 4.8,
      e = 3.7,
      k = 5.3,
      n = 4;
    for (let i = 0; i <= n; i++) {
      const x = -w + 0.1 + (i * (2 * w - 0.2)) / n;
      for (const z of [-d + 0.1, d - 0.1]) {
        m.pole([x, 0, z], [x, e, z], 0.075, L.flat, STEEL, 7);
        m.box(x - 0.18, x + 0.18, 0, 0.18, z - 0.18, z + 0.18, L.concrete, CEM);
        stop(m, x - 0.14, x + 0.14, z - 0.14, z + 0.14, { foot: 0, thin: 1 });
      }
      const y = z => k - ((k - e) * Math.abs(z)) / (d - 0.1) - 0.07;
      for (const s of [-1, 1]) {
        m.pole([x, e, s * (d - 0.1)], [x, k - 0.07, 0], 0.045, L.flat, STEEL, 5);
        for (const a of [1.2, 2.4, 3.6]) {
          m.pole([x, e, s * a], [x, y(a), s * a], 0.025, L.flat, STEEL, 4);
          m.pole([x, e, s * a], [x, y(a - 1.2), s * (a - 1.2)], 0.025, L.flat, STEEL, 4);
        }
      }
      m.pole([x, e, -d + 0.1], [x, e, d - 0.1], 0.045, L.flat, STEEL, 5);
      m.pole([x, e, 0], [x, k - 0.07, 0], 0.03, L.flat, STEEL, 4);
    }
    for (const s of [-1, 1])
      for (const a of [0.4, 1.6, 2.8, 4.0])
        m.pole([-w, k - ((k - e) * a) / (d - 0.1) - 0.03, s * a], [w, k - ((k - e) * a) / (d - 0.1) - 0.03, s * a], 0.035, L.flat, dim(STEEL, 0.9), 4);
    sheet(m, [-w - 0.35, k + 0.02, 0], [w + 0.35, k + 0.02, 0], [w + 0.35, e - 0.12, d + 0.4], [-w - 0.35, e - 0.12, d + 0.4], L.tin, [218, 222, 224]);
    sheet(m, [w + 0.35, k + 0.02, 0], [-w - 0.35, k + 0.02, 0], [-w - 0.35, e - 0.12, -d - 0.4], [w + 0.35, e - 0.12, -d - 0.4], L.tin, [218, 222, 224]);
    m.box(-w - 0.35, w + 0.35, k, k + 0.07, -0.15, 0.15, L.tin, TIN);
    // feeding troughs along the middle (gaman), fodder in them, a rail to tie the animals
    for (const s of [-1, 1]) {
      m.box(-w + 1.2, w - 0.8, 0, 0.62, s * 0.55 - 0.35, s * 0.55 + 0.35, L.oldplaster, [214, 200, 184], { ao0: 0.6, lt: L.hay, tt: [206, 200, 130] });
      for (let i = 0; i < 6; i++) m.pole([-w + 1.6 + i * 1.9, 0, s * 1.05], [-w + 1.6 + i * 1.9, 0.95, s * 1.05], 0.035, L.planks, WOOD, 5);
      m.pole([-w + 1.4, 0.9, s * 1.05], [w - 0.9, 0.9, s * 1.05], 0.03, L.planks, WOOD, 5);
    }
    block(m, -w + 1.2, w - 0.8, -1.1, 1.1, { thin: 1 });
    m.sub(0, 0, -d + 0.1, 0, () => m.box(-w, w, 0, 1.15, -0.1, 0.1, L.brick, BRICK, { lt: L.concrete })); // low wall on the west side
    block(m, -w, w, -d, -d + 0.22, { thin: 1 });
    m.box(-w - 0.05, -w + 0.15, 0, 1.15, -d, d, L.brick, BRICK, { lt: L.concrete }); // and to the north... of the ridge line's start
    block(m, -w - 0.05, -w + 0.15, -d, d, { thin: 1 });
  });

  /* the low shed in front: posts, sheet roof with dry leaves on it, brick wall at the back, dark inside */
  m.sub(15, 0, 6.2, 0, () => {
    const w = 6.1,
      d = 2.6,
      hb = 2.75,
      hf = 2.2;
    m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, hb - 0.06, 0, L.brick, BRICK));
    m.wall(-w, w, 0, hb - 0.08, -d + 0.22, L.brick, [186, 182, 176], [], { shade: 0.6 });
    for (const s of [1, -1])
      m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
        const z = v => (s > 0 ? -v : v),
          y = v => hb - ((hb - hf) * (v + d)) / (2 * d) - 0.06,
          P = [
            [z(-d), y(-d)],
            [z(-0.4), y(-0.4)],
          ].sort((a, c) => a[0] - c[0]);
        skyWall(m, P, 0, L.brick, BRICK);
        m.sub(0, 0, -0.2, Math.PI, () => skyWall(m, P.map(q => [-q[0], q[1]]).reverse(), 0, L.brick, [186, 182, 176]));
        m.sub(z(-0.4), 0, -0.1, s > 0 ? -Math.PI / 2 : Math.PI / 2, () =>
          m.quad([-0.1, 0, 0], [0.1, 0, 0], [0.1, y(-0.4), 0], [-0.1, y(-0.4), 0], L.brick, BRICK),
        );
      });
    for (let i = 0; i < 5; i++) {
      const x = -w + 0.1 + (i * (2 * w - 0.2)) / 4;
      m.pole([x, 0, d - 0.15], [x, hf, d - 0.15], 0.05, L.flat, [128, 92, 76], 6);
      m.pole([x, hf - 0.04, d], [x, hb - 0.08, -d], 0.035, L.flat, [120, 96, 84], 4);
      stop(m, x - 0.12, x + 0.12, d - 0.27, d - 0.03, { foot: 0, thin: 1 });
    }
    sheet(m, [-w - 0.25, hb, -d - 0.2], [w + 0.25, hb, -d - 0.2], [w + 0.25, hf, d + 0.3], [-w - 0.25, hf, d + 0.3], L.tin, [176, 162, 148], [156, 146, 138]);
    m.fine(() => {
      // neem leaves and twigs lie on the roof, with stones to hold the sheets
      for (let i = 0; i < 260; i++) {
        const x = (r() - 0.5) * 2 * w,
          z = -d + r() * r() * 2 * d,
          y = hb - ((hb - hf) * (z + d)) / (2 * d + 0.5) + 0.015,
          g = r() * 6.28,
          s = 0.03 + r() * 0.05;
        m.tri(
          [x, y, z],
          [x + Math.cos(g) * s, y + 0.01, z - Math.sin(g) * s],
          [x + Math.cos(g + 0.9) * s, y + 0.02, z - Math.sin(g + 0.9) * s],
          L.flat,
          [
            [150, 112, 62],
            [120, 92, 54],
            [172, 134, 80],
          ][i % 3],
        );
      }
      for (let i = 0; i < 7; i++) m.box(-w + 1 + i * 1.7, -w + 1.22 + i * 1.7, hf + 0.02, hf + 0.16, d - 0.3 + r() * 0.2, d - 0.05 + r() * 0.2, L.brick, BRICK);
    });
    m.box(-w + 0.5, w - 0.5, 0, 0.55, -d + 0.35, -d + 0.95, L.oldplaster, [206, 190, 172], { ao0: 0.5, ao1: 0.7, lt: L.hay, tt: [196, 190, 124], at: 0.7 });
    block(m, -w, w, -d, -d + 1.0);
    for (const s of [-1, 1]) block(m, s * w - 0.12, s * w + 0.12, -d, -0.4);
  });
  // pegs and ropes of the buffaloes, the round trough they eat from
  m.lathe(
    [
      [0.95, 0],
      [0.95, 0.62],
      [0.72, 0.62],
      [0.7, 0.4],
      [0, 0.44],
    ],
    5.4,
    8.4,
    18,
    L.brick,
    BRICK,
    { ao: h => 0.65 + h * 0.5 },
  );
  m.lathe(
    [
      [0.71, 0.42],
      [0.5, 0.56],
      [0, 0.68],
    ],
    5.4,
    8.4,
    12,
    L.hay,
    [198, 204, 122],
  );
  block(m, 4.5, 6.3, 7.5, 9.3, { thin: 1 });
  m.fine(() => {
    for (const [x, z] of [
      [7.4, 10.4],
      [10.7, 11.6],
      [2.6, 11.6],
    ]) {
      m.pole([x, 0, z], [x, 0.42, z], 0.035, L.planks, WOOD, 5);
      m.pole([x, 0.1, z], [x + 0.7, 0.03, z + 0.5], 0.012, L.flat, [196, 170, 110], 3);
      m.pole([x + 0.7, 0.03, z + 0.5], [x + 1.1, 0.03, z + 0.2], 0.012, L.flat, [196, 170, 110], 3);
    }
  });

  /* what stands about in the yard */
  charpai(m, 3.0, 0.9, 0.35); // cots in the shade of the neem
  charpai(m, 6.0, 1.0, -0.9);
  hayStack(m, 23.6, -13.6, 1.15);
  block(m, 22.2, 25, -15, -12.2);
  chhana(m, 24.6, -3.4, 0.9, Math.PI / 2);
  chhana(m, 24.6, -0.4, 0.75, Math.PI / 2 + 0.1);
  block(m, 23.9, 25.4, -4.8, 0.9);
  // tulsi in its little masonry stand
  m.box(-3.55, -2.45, 0, 0.16, 1.35, 2.45, L.concrete, CEM);
  m.box(-3.3, -2.7, 0.16, 0.85, 1.6, 2.2, L.plaster, [240, 150, 96], { ao0: 0.7 });
  m.box(-3.38, -2.62, 0.85, 0.95, 1.52, 2.28, L.plaster, CREAM);
  m.fine(() => {
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.28,
        q = Math.sqrt(r()) * 0.24,
        y = 0.98 + r() * 0.55 * (1 - q * 1.6),
        x = -3 + Math.cos(a) * q,
        z = 1.9 + Math.sin(a) * q,
        g = r() * 6.28,
        s = 0.05 + r() * 0.04;
      for (const f of [1, -1])
        m.tri(
          [x, y, z],
          [x + Math.cos(g) * s, y + 0.03, z + f * Math.sin(g) * s],
          [x + Math.cos(g + f) * s, y + s, z + Math.sin(g + f) * s],
          L.flat,
          i % 3 ? [74, 118, 52] : [104, 144, 66],
        );
    }
    // firewood by the kitchen wall
    for (let i = 0; i < 30; i++) {
      const y = 0.06 + ((i / 8) | 0) * 0.11,
        z = -2.9 + (i % 8) * 0.13;
      m.pole([1.5 - r() * 0.15, y, z], [2.9 + r() * 0.3, y + 0.01, z + (r() - 0.5) * 0.08], 0.05, L.bark, [178, 144, 114], 5);
    }
  });
  block(m, -3.6, -2.4, 1.3, 2.5, { thin: 1 });
};

/* ---------- the red gate on the road ---------- */
T.jhampo = (m, b) => {
  const w = b.w / 2,
    c = [198, 104, 78],
    P = [196, 184, 172];
  for (const s of [-1, 1]) {
    m.box(s * (w + 0.18) - 0.18, s * (w + 0.18) + 0.18, 0, 2.15, -0.18, 0.18, L.concrete, P, { ao0: 0.6 });
    m.box(s * (w + 0.18) - 0.22, s * (w + 0.18) + 0.22, 2.15, 2.24, -0.22, 0.22, L.concrete, dim(P, 0.92));
    block(m, s * (w + 0.18) - 0.2, s * (w + 0.18) + 0.2, -0.2, 0.2);
  }
  // both leaves stand open to the inside, so that you can go in
  m.sub(-w, 0, -0.05, 1.75, () => barLeaf(m, w - 0.05, 1.85, c, 0.55));
  m.sub(w, 0, -0.05, Math.PI - 1.95, () => barLeaf(m, w - 0.05, 1.85, c, 0.55));
};

/* ---------- the family next door ---------- */
T.padoshi = (m, b, r) => {
  // pink house with an upper floor behind, a lower part under red tiles in front
  const w = b.w / 2,
    d = b.d / 2,
    P = [246, 188, 176],
    Y = [250, 222, 150],
    x0 = -w + 1.5,
    zb = 0.6,
    h = 3.3,
    h2 = 6.4;
  m.box(-w, w, 0, 0.4, -d, d - 1.2, L.stone, [216, 192, 172], { ao0: 0.6, lt: L.floor });
  m.sub(0, 0, 0, 0, () => {
    const O = [hole(x0 + 2.2, h + 1.05, 1.2, 1.25), hole((x0 + w) / 2, h + 0.2, 1.1, 2.1), hole(w - 2.2, h + 1.05, 1.2, 1.25)];
    m.wall(x0, w, h, h2, zb, L.plaster, P, O);
    O.forEach((o, i) =>
      (i === 1 ? bar : windowAt)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zb, r, i === 1 ? P : { wall: P, col: [70, 110, 140] }, [70, 110, 140]),
    );
    for (const y of [h - 0.02, h2 - 0.3]) m.box(x0 - 0.03, w + 0.03, y, y + 0.16, zb, zb + 0.05, L.plaster, Y);
  });
  for (const [x, s] of [
    [w, 1],
    [x0, -1],
  ])
    m.sub(x, 0, (zb - d) / 2, (s * Math.PI) / 2, () => {
      const q = (zb + d) / 2,
        O = [hole(-1.4, h + 1.05, 1.1, 1.2), hole(1.6, 1.3, 1.1, 1.2)];
      m.wall(-q, q, 0, h2, 0, L.plaster, P, O);
      O.forEach(o => windowAt(m, (o.x0 + o.x1) / 2, o.y0, 1.1, 1.2, 0, r, { wall: P, col: [70, 110, 140] }));
      m.box(-q, q, h - 0.02, h + 0.14, 0, 0.04, L.plaster, Y, { skip: 'b' });
    });
  m.sub((x0 + w) / 2, 0, -d, Math.PI, () => m.wall(-(w - x0) / 2, (w - x0) / 2, 0, h2, 0, L.plaster, P));
  m.box(x0 - 0.2, w + 0.2, h2, h2 + 0.16, -d - 0.15, zb + 0.6, L.concrete, [250, 226, 206], { ao0: 0.7 });
  for (const [a, c, e, f] of [
    [x0, w, zb - 0.1, zb + 0.02],
    [x0, w, -d, -d + 0.12],
    [x0, x0 + 0.12, -d, zb],
    [w - 0.12, w, -d, zb],
  ])
    m.box(a, c, h2 + 0.16, h2 + 0.85, e, f, L.plaster, P);
  tankOn(m, w - 1.2, h2 + 0.16, -d + 1.4, r);
  dish(m, x0 + 1, h2 + 0.85, zb - 0.05, 0.4);
  // the low front: verandah under tiles
  const zf = d - 1.3,
    O = [hole(-4.4, 0.4, 1.1, 2.0), hole(-1.6, 1.3, 1.1, 1.1), hole(1.4, 0.4, 1.1, 2.0), hole(4.4, 1.3, 1.1, 1.1)];
  m.wall(-w, w, 0.4, h, zb + 0.06, L.plaster, Y, O, { shade: 0.86, band: 1.4, bt: [206, 116, 96] });
  O.forEach((o, i) => (i % 2 ? bari : bar)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zb + 0.06, r, Y, [70, 110, 140]));
  sheet(
    m,
    [-w - 0.35, 3.75, zb],
    [w + 0.35, 3.75, zb],
    [w + 0.35, 2.55, zf + 0.5],
    [-w - 0.35, 2.55, zf + 0.5],
    L.tile,
    [214, 184, 168],
    [196, 160, 134],
    0.09,
  );
  m.box(-w, w, 2.52, 2.66, zf - 0.25, zf - 0.1, L.planks, WOOD);
  for (let i = 0; i < 6; i++) {
    const x = -w + 0.25 + (i * (2 * w - 0.5)) / 5;
    stambh(m, x, zf - 0.18, 0.4, 2.54, Y, [214, 124, 104]);
    stop(m, x - 0.15, x + 0.15, zf - 0.33, zf - 0.03, { thin: 1 });
  }
  charpai(m, -5.2, 3.6, 1.5, 0.4);
  khurshi(m, 2.2, d + 0.6, 0.3, [60, 92, 160]);
  clothes(m, [3.2, d + 1.6], [6.6, d + 1.2], 1.9, r);
  floor(m, -w, w, zb, zf, 0.4, 0.4, 2.6);
  floor(m, -w, w, zf, zf + 0.55, 0.4, 0);
  block(m, -w, w, -d, zb + 0.08);
  block(m, -w, w, zb, zf, { ride: 1, foot: 0 });
};
// open shed on brick pillars: the tractor stands in it (life.js), and a car under a white cover
T.vahan = (m, b, r) => {
  const w = b.w / 2,
    d = b.d / 2,
    e = 3.0;
  for (const x of [-w + 0.25, -w / 3, w / 3, w - 0.25])
    for (const z of [-d + 0.25, d - 0.25]) {
      m.box(x - 0.2, x + 0.2, 0, e, z - 0.2, z + 0.2, L.brick, BRICK, { ao0: 0.6 });
      block(m, x - 0.2, x + 0.2, z - 0.2, z + 0.2, { thin: 1 });
    }
  for (const z of [-d + 0.25, 0, d - 0.25])
    m.pole([-w, e + 0.06 + (z < 0 ? 0.3 : z > 0 ? 0 : 0.15), z], [w, e + 0.06 + (z < 0 ? 0.3 : z > 0 ? 0 : 0.15), z], 0.05, L.flat, STEEL, 5);
  sheet(m, [-w - 0.4, e + 0.46, -d - 0.3], [w + 0.4, e + 0.46, -d - 0.3], [w + 0.4, e + 0.1, d + 0.5], [-w - 0.4, e + 0.1, d + 0.5], L.tin, TIN);
  m.sub(0, 0, -d + 0.05, Math.PI, () => m.wall(-w, w, 0, 1.3, 0, L.brick, BRICK));
  m.wall(-w, w, 0, 1.3, -d + 0.25, L.brick, BRICK, [], { shade: 0.75 });
  block(m, -w, w, -d, -d + 0.27, { thin: 1 });
  m.sub(w / 2 + 0.7, 0, 0.1, 0.06, () => {
    // the cover hangs loose over the car: roof, bonnet, folds down to the ground
    const nu = 26,
      nv = 22,
      I = [],
      P = (u, v) => {
        const a = Math.abs(u),
          c = Math.abs(v),
          side = Math.min(1, Math.max(0, (1 - c) / 0.2)),
          end = Math.min(1, Math.max(0, (1 - a) / 0.09)),
          top = 0.9 + 0.55 * Math.min(1, Math.max(0, (0.62 - Math.abs(u + 0.12)) / 0.24)),
          y = top * Math.min(1, side * (2 - side)) * Math.min(1, end * (2 - end)),
          f = (1 - Math.min(side, end)) * 0.05 * Math.sin(u * 23 + v * 19);
        return [v * (0.86 + 0.12 * (1 - y / 1.5)) + f, Math.max(0.02, y + 0.012 * Math.sin(u * 17) * Math.sin(v * 13)), u * 2.1 + f];
      };
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = (i / nu) * 2 - 1,
          v = (j / nv) * 2 - 1,
          p = P(u, v),
          a = P(u + 0.03, v),
          c = P(u, v + 0.03),
          e1 = a.map((q, k) => q - p[k]),
          e2 = c.map((q, k) => q - p[k]),
          n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]],
          q = Math.hypot(...n) || 1;
        I.push(
          m.v(
            p,
            n.map(z => (n[1] < 0 ? -z : z) / q),
            u,
            v,
            [232, 232, 228],
            0.72 + 0.28 * Math.min(1, p[1]),
            L.flat,
          ),
        );
      }
    const g = (i, j) => I[i * (nv + 1) + j];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) m.J.push(g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j), g(i + 1, j + 1), g(i, j + 1));
    block(m, -0.95, 0.95, -2.15, 2.15);
  });
  chhatri(m, -1.6, 0.2, 0.05, [44, 158, 156]); // of the tractor that stands here (life.js)
  drum(m, -w + 0.9, 0, -d + 0.8, 0.29, 0.88, [70, 120, 84]);
  sack(m, -0.2, -d + 0.75, 1.1, [222, 206, 176]);
  sack(m, 0.35, -d + 0.85, 1.0, [210, 190, 160]);
};

/* ---------- the farm pond: a square hole with a white plastic lining on an earth bank ---------- */
T.khetar = (m, b, r) => {
  m.y = 0; // not the bottom of the hole
  const w = b.w / 2,
    R = [
      // [distance from the middle, height]
      [w + 6.2, -0.5],
      [w + 2.6, 0.62],
      [w + 1.8, 0.66],
      [w + 1.5, 0.6],
      [w - 3.4, -1.5],
    ],
    N = 12;
  for (let k = 0; k < 4; k++)
    m.sub(0, 0, 0, (k * Math.PI) / 2, () => {
      for (let i = 0; i + 1 < R.length; i++) {
        const [a, ya] = R[i],
          [c, yc] = R[i + 1],
          plastic = i > 1,
          l = plastic ? L.flat : L.sand;
        for (let j = 0; j < N; j++) {
          const f = (q, t) => -q + (2 * q * t) / N,
            wob = (q, t) => (plastic ? 0.03 : 0.09) * Math.sin(f(q, t) * 0.9 + k * 2 + i),
            tone = plastic ? dim([236, 238, 236], 0.93 + 0.07 * Math.sin(j * 2.1 + k)) : dim([226, 196, 168], 0.95 + 0.06 * Math.sin(j * 1.7 + k * 3));
          m.quad(
            [f(a, j), ya + wob(a, j), a],
            [f(a, j + 1), ya + wob(a, j + 1), a],
            [f(c, j + 1), yc + (i === R.length - 2 ? 0 : wob(c, j + 1)), c],
            [f(c, j), yc + (i === R.length - 2 ? 0 : wob(c, j)), c],
            l,
            tone,
            i ? 1 : [0.75, 0.75, 1, 1],
          );
        }
      }
      // the edge of the plastic is held down by earth and stones
      m.fine(() => {
        for (let j = 0; j < 16; j++)
          m.sub(-w + r() * 2 * w, 0.62, w + 2.05 + r() * 0.4, r() * 3, () =>
            m.box(-0.12, 0.12, 0, 0.09 + r() * 0.06, -0.08, 0.08, L.stone, [206, 186, 166], { skip: 'u' }),
          );
      });
      block(m, -w - 2.6, w + 2.6, w + 1.2, w + 2.6, { thin: 1 });
    });
  // pipe from the bore well
  m.pole([w + 5.5, 0.3, w - 3], [w + 2, 0.86, w - 3], 0.06, L.flat, [232, 232, 226], 7);
  m.pole([w + 2, 0.86, w - 3], [w + 0.6, 0.42, w - 3], 0.06, L.flat, [232, 232, 226], 7);
};

/* ---------- plants by the road ---------- */
T.thor = (m, b, r) => {
  // cactus hedge (euphorbia): many ribbed upright arms, yellow-green, with side arms that turn up
  const C = [
      [150, 162, 78],
      [132, 150, 74],
      [166, 172, 96],
      [118, 138, 70],
    ],
    arm = (x, y, z, h, t, lx, lz, c) => {
      const n = 4,
        q = i => [x + lx * Math.sin(((i / n) * Math.PI) / 2), y + h * (i / n) ** 1.15, z + lz * Math.sin(((i / n) * Math.PI) / 2)],
        S = 5,
        I = [];
      for (let i = 0; i <= n; i++) {
        const p = q(i),
          e = i === n ? 0.25 : 1 - 0.18 * (i % 2);
        for (let k = 0; k <= S; k++) {
          const a = (k / S) * 6.2832 + c * 0.7;
          I.push(
            m.v(
              [p[0] + Math.cos(a) * t * e, p[1], p[2] + Math.sin(a) * t * e],
              [Math.cos(a), i === n ? 0.7 : 0.1, Math.sin(a)],
              k / S,
              i * 0.3,
              dim(C[c % 4], 0.86 + 0.18 * (k % 2)),
              0.55 + 0.45 * Math.min(1, p[1] / 0.7),
              L.flat,
            ),
          );
        }
      }
      for (let i = 0; i < n; i++)
        for (let k = 0; k < S; k++) {
          const g = i * (S + 1) + k;
          m.J.push(I[g], I[g + S + 1], I[g + S + 2], I[g], I[g + S + 2], I[g + 1]);
        }
    };
  for (let i = 0; i < 20; i++) {
    const a = r() * 6.28,
      e = Math.sqrt(r()),
      x = (Math.cos(a) * e * b.w) / 2,
      z = (Math.sin(a) * e * b.d) / 2,
      h = (0.55 + r() * 1.15) * (1.15 - e * 0.5),
      c = (r() * 4) | 0;
    arm(x, -0.04, z, h, 0.05 + r() * 0.025, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, c);
    for (let k = 0; k < 2; k++) {
      const g = r() * 6.28;
      arm(x, h * (0.3 + r() * 0.3), z, h * (0.35 + r() * 0.3), 0.042, Math.cos(g) * 0.24, Math.sin(g) * 0.24, c);
    }
  }
  block(m, -b.w * 0.4, b.w * 0.4, -b.d * 0.4, b.d * 0.4, { thin: 1 });
};
T.aakdo = (m, b, r) => {
  // milkweed: pale thick stems, broad grey-green leaves in pairs, small whitish-violet flowers on top
  const leaf = (p, a, l, up, c) => {
    const o = [Math.cos(a), Math.sin(a)],
      s = [-o[1] * l * 0.3, o[0] * l * 0.3],
      q = [p[0] + o[0] * l * 0.55, p[1] + l * up, p[2] + o[1] * l * 0.55],
      e = [p[0] + o[0] * l, p[1] + l * up * 0.8, p[2] + o[1] * l],
      A = [q[0] + s[0], q[1] + 0.02, q[2] + s[1]],
      B = [q[0] - s[0], q[1] + 0.02, q[2] - s[1]];
    m.quad(p, B, e, A, L.flat, c, [0.8, 1, 1, 1]);
    m.quad(p, A, e, B, L.flat, dim(c, 1.1), [0.7, 0.85, 0.9, 0.85]);
  };
  for (let i = 0; i < 9; i++) {
    const g = (i / 9) * 6.28 + r(),
      h = 0.7 + r() * 0.75,
      o = [Math.cos(g) * (0.25 + r() * 0.4), Math.sin(g) * (0.25 + r() * 0.4)],
      f = t => [o[0] * (0.25 + t * 1.1), h * t, o[1] * (0.25 + t * 1.1)],
      n = 7;
    m.pole(f(0), f(0.5), 0.022, L.flat, [176, 170, 140], 4);
    m.pole(f(0.5), f(1), 0.015, L.flat, [160, 168, 130], 4);
    for (let k = 1; k <= n; k++) {
      const a = k * 1.571 + g,
        l = 0.21 * (1.15 - (k / n) * 0.55),
        c = [
          [146, 162, 128],
          [128, 148, 112],
          [160, 172, 138],
        ][(r() * 3) | 0];
      leaf(f(0.22 + (k / n) * 0.78), a, l, 0.45 + (k / n) * 0.4, c);
      leaf(f(0.22 + (k / n) * 0.78), a + 3.14, l, 0.45 + (k / n) * 0.4, c);
    }
    const t = f(1.03);
    if (i % 2)
      m.fine(() => {
        for (let k = 0; k < 7; k++)
          m.sub(t[0] + (r() - 0.5) * 0.12, t[1] + r() * 0.05, t[2] + (r() - 0.5) * 0.12, r() * 3, () =>
            m.box(-0.017, 0.017, 0, 0.03, -0.017, 0.017, L.flat, k % 3 ? [222, 206, 222] : [160, 120, 164]),
          );
      });
  }
};
// a neem cut back for its leaves: thick trunk, stumps of arms, young shoots
T.thunth = (m, b, r) => {
  const z = b.z || 1,
    C = [176, 150, 128],
    h = 2.3 * z,
    // young shoots: each carries pairs of narrow leaves and bends over at its end
    tuft = (p, n, s) =>
      m.fine(() => {
        for (let i = 0; i < n; i++) {
          const a = r() * 6.28,
            out = 0.25 + r() * 0.75,
            l = s * (0.6 + r() * 0.7),
            up = 0.5 + r() * 0.8,
            at = t => [p[0] + Math.cos(a) * l * out * t, p[1] + l * (up * t - 0.55 * t * t), p[2] + Math.sin(a) * l * out * t],
            c = [
              [92, 128, 56],
              [118, 150, 66],
              [78, 112, 50],
            ][(r() * 3) | 0];
          m.pole(at(0), at(0.55), 0.007, L.flat, [120, 124, 74], 3);
          m.pole(at(0.55), at(1), 0.004, L.flat, [120, 134, 74], 3);
          for (let k = 2; k <= 10; k++)
            for (const e of [-1, 1]) {
              const q = at(k / 10),
                g = a + e * (1.05 + r() * 0.3),
                z = 0.12 * (1.1 - k / 18),
                o = [q[0] + Math.cos(g) * z, q[1] - 0.02 - r() * 0.03, q[2] + Math.sin(g) * z],
                w = 0.014,
                u = [q[0] + Math.cos(g) * z * 0.4 - Math.sin(g) * w, q[1] + 0.006, q[2] + Math.sin(g) * z * 0.4 + Math.cos(g) * w],
                v = [q[0] + Math.cos(g) * z * 0.4 + Math.sin(g) * w, q[1] + 0.006, q[2] + Math.sin(g) * z * 0.4 - Math.cos(g) * w];
              m.quad(q, u, o, v, L.flat, c, 0.95);
              m.quad(q, v, o, u, L.flat, dim(c, 0.9), 0.85);
            }
        }
      });
  const lean = [(r() - 0.5) * 0.4, (r() - 0.5) * 0.4],
    top = [lean[0], h, lean[1]];
  m.pole([0, -0.15, 0], [lean[0] * 0.45, h * 0.5, lean[1] * 0.45], 0.2 * z, L.bark, C, 8);
  m.pole([lean[0] * 0.45, h * 0.47, lean[1] * 0.45], top, 0.17 * z, L.bark, C, 8);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.28 + r(),
      l = (0.5 + r() * 0.5) * z,
      e = [top[0] + Math.cos(a) * l, top[1] + l * (0.6 + r() * 0.5), top[2] + Math.sin(a) * l];
    m.pole([top[0], top[1] - 0.1, top[2]], e, 0.075 * z, L.bark, C, 6);
    tuft(e, 30, 0.95 * z);
  }
  block(m, -0.28, 0.28, -0.28, 0.28, { thin: 1 });
};
// the gate of a field: poles, blue sheet, thorn on top
T.falka = (m, b, r) => {
  const w = b.w / 2;
  for (const s of [-1, 1]) m.pole([s * w, 0, 0], [s * w + 0.04, 1.75, 0], 0.06, L.planks, WOOD, 6);
  m.box(-w + 0.1, w - 0.1, 0.12, 1.32, -0.012, 0.012, L.metal, [84, 134, 186]);
  for (const y of [0.3, 0.8, 1.3]) m.pole([-w, y, 0.04], [w, y + 0.05, 0.04], 0.03, L.planks, WOOD, 5);
  m.pole([-w, 0.2, 0.05], [w, 1.3, 0.05], 0.025, L.planks, WOOD, 5);
  block(m, -w, w, -0.1, 0.1, { thin: 1 });
};
for (const k of ['home', 'jhampo', 'padoshi', 'vahan', 'khetar', 'thor', 'aakdo', 'thunth', 'falka']) T[k].own = 1; // they set their own blocks

/* ---------- along the road: earth banks and wire nets ---------- */
export function buildSides(scene, V, data, roads) {
  const q = {},
    nz = (x, y) => 0.5 * Math.sin(x * 0.61 + y * 0.37) + 0.3 * Math.sin(x * 1.7 - y * 1.1 + 2) + 0.2 * Math.sin(x * 3.1 + y * 2.3 + 1);
  for (const b of data.banks || []) {
    const r = roads.by[b.r],
      hw = r.w / 2,
      // [metres from the road's middle, share of the height]
      C = [
        [hw + 0.35, 0],
        [hw + 0.8, 0.42],
        [hw + 1.35, 0.9],
        [hw + 1.9, 1],
        [hw + 2.7, 0.72],
        [hw + 3.9, 0],
      ],
      n = Math.max(2, Math.ceil((b.b - b.a) / 1.7)),
      at = (s, u) => {
        roads.pos(r, s, q);
        const x = q.x + q.dy * u * b.sd * -1 * -1,
          y = q.y - q.dx * u * b.sd;
        return [x, y];
      },
      hgt = (s, i) => {
        const [x, y] = at(s, C[i][0]),
          e = Math.min(1, (s - b.a) / 2.2, (b.b - s) / 2.2);
        return [x, y, H(x, y) - 0.06 + (C[i][1] ? b.h * C[i][1] * Math.max(0, e) * (1 + 0.32 * nz(x, y)) + 0.05 : -0.06)];
      };
    let last = null,
      m = null;
    for (let j = 0; j <= n; j++) {
      const s = b.a + ((b.b - b.a) * j) / n,
        row = C.map((_, i) => hgt(s, i)),
        m2 = V.get(row[2][0], row[2][1]);
      const put = (M, R, S) =>
        R.map((p, i) => {
          const a = R[Math.max(0, i - 1)],
            c = R[Math.min(C.length - 1, i + 1)],
            f = hgt(Math.min(b.b, S + 0.8), i),
            g = hgt(Math.max(b.a, S - 0.8), i),
            e1 = [c[0] - a[0], c[2] - a[2], -(c[1] - a[1])],
            e2 = [f[0] - g[0], f[2] - g[2], -(f[1] - g[1])],
            k = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]],
            l = (Math.hypot(...k) || 1) * (k[1] < 0 ? -1 : 1),
            t = 0.93 + 0.1 * nz(p[0] * 0.7, p[1] * 0.7);
          return M.v(
            [p[0], p[2], -p[1]],
            k.map(v => v / l),
            p[0] / 3,
            p[1] / 3,
            [238 * t, 206 * t, 176 * t],
            i && i < C.length - 1 ? 0.96 : 0.82,
            L.sand,
          );
        });
      m2.at(0, 0, 0, 0);
      const O = put(m2, row, s);
      if (last) {
        const A = m === m2 ? last.i : put(m2, last.row, last.s),
          up = b.sd > 0;
        for (let i = 0; i + 1 < C.length; i++) {
          const [a, c, d, e] = [A[i], A[i + 1], O[i + 1], O[i]];
          up ? m2.J.push(a, d, c, a, e, d) : m2.J.push(a, c, d, a, d, e);
        }
      }
      last = { i: O, row, s };
      m = m2;
    }
    // nobody goes over them
    for (let s = b.a; s < b.b - 0.5; s += 5) {
      const l = Math.min(5, b.b - s),
        [x, y] = at(s + l / 2, hw + 2.1),
        a = Math.atan2(q.dy, q.dx);
      V.solids.push({ x, z: -y, c: Math.cos(a), s: Math.sin(a), w: l / 2 + 0.1, d: 0.85, thin: 1, ride: b.h < 0.45 ? 1 : 0 });
    }
  }
  /* wire nets on concrete posts with red heads, barbed wire on irons above */
  const P = [],
    N = [],
    UV = [],
    I = [];
  for (const [p, plain] of [...(data.mesh || []).map(v => [v, 0]), ...(data.nets || []).map(v => [v, 1])])
    for (let i = 0, u = 0; i < p.length; i++) {
      const [x, y] = p[i],
        h = H(x, y),
        e = p[i + 1],
        m = V.get(x, y),
        a = e ? Math.atan2(e[1] - y, e[0] - x) : 0;
      m.at(x, h, -y, a);
      if (plain) {
        if (e || Math.hypot(x - p[0][0], y - p[0][1]) > 0.1)
          m.box(-0.075, 0.075, -0.1, 1.72, -0.075, 0.075, L.concrete, [226, 222, 214], { ao0: 0.7, skip: 'u' });
      } else {
        m.box(-0.055, 0.055, -0.1, 1.45, -0.055, 0.055, L.concrete, [236, 230, 222], { ao0: 0.7, skip: 'u' });
        m.box(-0.06, 0.06, 1.45, 1.66, -0.06, 0.06, L.flat, [186, 62, 48]);
        m.fine(() => m.pole([0, 1.6, 0], [0, 2.0, 0.22], 0.018, L.flat, [96, 60, 50], 4));
      }
      if (!e) continue;
      const l = Math.hypot(e[0] - x, e[1] - y),
        g = H(...e),
        n = [Math.sin(a), 0, Math.cos(a)],
        k = P.length / 3;
      for (const [w, t] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        P.push(x + (e[0] - x) * w, (w ? g : h) + 0.04 + t * 1.42, -(y + (e[1] - y) * w));
        N.push(...n);
        UV.push(u + l * w, t * 1.42);
      }
      I.push(k, k + 1, k + 2, k, k + 2, k + 3);
      if (!plain)
        m.fine(() => {
          for (const [y0, z] of [
            [1.72, 0.09],
            [1.98, 0.2],
          ])
            m.pole([0, y0, z], [l, y0 + g - h, z], 0.006, L.flat, [120, 112, 106], 3);
        });
      u += l;
      V.solids.push({ x: (x + e[0]) / 2, z: -(y + e[1]) / 2, c: Math.cos(a), s: Math.sin(a), w: l / 2, d: 0.1, thin: 1 });
    }
  if (!P.length) return;
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  G.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  G.setIndex(I);
  const net = new THREE.Mesh(
    G,
    patch(new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), {
      key: 'net',
      vpars: 'varying vec2 vN;',
      vbegin: 'vN=uv;',
      fpars: 'varying vec2 vN;',
      // diamonds of wire, 6 cm wide; from far away only a grey veil is left of them
      fmap: `vec2 d_=vec2(vN.x+vN.y,vN.x-vN.y)/.085; vec2 w_=fwidth(d_); vec2 l_=abs(fract(d_-.5)-.5); float th=.035; vec2 c_=clamp((th+w_*.5-l_)/max(w_,vec2(1e-4)),0.,1.); float a_=max(c_.x,c_.y); a_=mix(a_,.13,smoothstep(.35,.9,max(w_.x,w_.y))); if(a_<.02) discard; diffuseColor=vec4(.36,.37,.36,a_);`,
    }),
  );
  net.frustumCulled = false;
  net.renderOrder = 3;
  scene.add(net);
}
