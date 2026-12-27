// "My house", the part by the road and the yard, from the photos Vipul gave on 26 December 2026: the old house with its marble
// court, the arched wall with the gate, the striped paving, and what stands under the neems. Measures are by eye.
// Axes: x runs along the road (to the east), z towards the road; z = 0 is the wall by the road, the yard lies behind it (z < 0).
import { L } from '../js/mesher.js';
import { T } from '../js/buildings.js';
import { hole, windowAt, doorAt, charpai, pots, place, floor, stop } from '../js/parts.js';
import { sheet, skyWall, drum, matlu, block, bar, bari } from './farm.js';

export const TERRA = [152, 80, 58], // the pillars
  LINE = [240, 236, 228],
  CEMENT = [214, 208, 198], // corrugated cement sheets
  KOTA = [118, 124, 124],
  TILE = [88, 78, 74], // the dark of the patterned tiles
  FLOWER = [246, 242, 226];
const CREAM = [240, 222, 176],
  OLD = [238, 218, 164],
  GREY = [196, 192, 186],
  IRON = [118, 60, 40],
  BLACK = [44, 38, 36],
  STEEL = [206, 208, 208];
const dim = (c, k) => c.map(v => Math.min(255, v * k));

/* ---------- parts ---------- */
// four sloping faces: a square that grows or shrinks from s0 to s1
const taper = (m, x, z, y0, y1, s0, s1, l, t, ao = 1) => {
  for (let k = 0; k < 4; k++)
    m.sub(x, 0, z, (k * Math.PI) / 2, () => m.quad([-s0, y0, s0], [s0, y0, s0], [s1, y1, s1], [-s1, y1, s1], l, t, [ao * 0.85, ao * 0.85, ao, ao]));
};
// square red-brown pillar with white lines at its edges, spreading foot and head. o.base = height of a tiled block under it, o.hira = painted diamonds
export function thambhlo(m, x, z, y0, y1, o = {}) {
  const s = o.s || 0.115,
    f = s / 0.115;
  let y = y0;
  if (o.base) {
    m.box(x - 0.24, x + 0.24, y, y + o.base, z - 0.24, z + 0.24, L.phul, FLOWER, { ao0: 0.7, lt: L.plaster });
    y += o.base;
  }
  const a = y + 0.4 * f,
    b = y1 - 0.26 * f;
  taper(m, x, z, y, y + 0.1 * f, 0.225 * f, 0.215 * f, L.plaster, TERRA, 0.8);
  taper(m, x, z, y + 0.1 * f, a, 0.215 * f, 0.13 * f, L.plaster, TERRA, 0.92);
  m.box(x - s, x + s, a, b, z - s, z + s, L.plaster, TERRA, { skip: 'tu', ao0: 0.9 });
  for (const g of [a, b]) m.box(x - s - 0.03, x + s + 0.03, g - 0.02, g + 0.018, z - s - 0.03, z + s + 0.03, L.plaster, LINE, { ao0: 0.95 });
  taper(m, x, z, b + 0.018, b + 0.12 * f, 0.13 * f, 0.2 * f, L.plaster, TERRA);
  m.box(x - 0.215 * f, x + 0.215 * f, b + 0.12 * f, b + 0.19 * f, z - 0.215 * f, z + 0.215 * f, L.plaster, TERRA, { ao0: 0.95 });
  m.box(x - 0.17 * f, x + 0.17 * f, b + 0.19 * f, y1, z - 0.17 * f, z + 0.17 * f, L.plaster, dim(TERRA, 0.9), { skip: 'tu' });
  for (const i of [-1, 1])
    for (const k of [-1, 1]) m.box(x + i * s - 0.012, x + i * s + 0.012, a, b, z + k * s - 0.012, z + k * s + 0.012, L.flat, LINE, { skip: 'tu', ao0: 0.9 });
  if (o.hira) {
    const n = Math.round((b - a) / 0.46);
    for (let k = 0; k < 4; k++)
      m.sub(x, 0, z, (k * Math.PI) / 2, () => {
        const w = s - 0.014,
          g = s + 0.004,
          i = m.v([-w, a, g], [0, 0, 1], -1, 0, TERRA, 0.9, L.hira);
        m.v([w, a, g], [0, 0, 1], 1, 0, TERRA, 0.9, L.hira);
        m.v([w, b, g], [0, 0, 1], 1, n, TERRA, 0.98, L.hira);
        m.v([-w, b, g], [0, 0, 1], -1, n, TERRA, 0.98, L.hira);
        m.J.push(i, i + 1, i + 2, i, i + 2, i + 3);
      });
  }
}
// roof of corrugated cement sheets over four corners (back left, back right, front right, front left); the waves are only made close by
export function pataro(m, a, b, c, d, t = CEMENT, rows = 2) {
  const V = (p, q) => [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    len = v => Math.hypot(...v),
    low = p => [p[0], p[1] - 0.035, p[2]];
  sheet(m, low(a), low(b), low(c), low(d), L.tin, t, [214, 196, 184]);
  m.fine(() => {
    const E = V(d, c),
      F = V(d, a),
      W = len(E),
      D = len(F),
      e = E.map(v => v / W),
      f = F.map(v => v / D),
      N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
      n = Math.round(W / 0.15) * 6,
      amp = 0.024;
    for (let k = 0; k < rows; k++) {
      // row 0 lies at the eave, every next one over the end of the one below
      const g0 = k ? (k * D) / rows - 0.12 : 0,
        g1 = ((k + 1) * D) / rows,
        up = k ? 0.02 : 0,
        tone = dim(t, k % 2 ? 1.03 : 0.98),
        I = [];
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * W,
          q = (i / 6) * 2 * Math.PI,
          h = amp * Math.cos(q),
          s = Math.sin(q) * 1.0,
          l = Math.hypot(1, s),
          nn = N.map((v, j) => (v + e[j] * s) / l),
          P = (g, o) => d.map((v, j) => v + e[j] * u + f[j] * g + N[j] * (h + o));
        I.push(
          m.v(P(g0, up), nn, u / 2.6, g0 / 2.6, tone, 0.84 + 0.14 * Math.cos(q), L.concrete),
          m.v(P(g1, 0), nn, u / 2.6, g1 / 2.6, tone, 0.84 + 0.14 * Math.cos(q), L.concrete),
        );
      }
      for (let i = 0; i < n; i++) {
        const [p, q, r, s] = [I[i * 2], I[i * 2 + 2], I[i * 2 + 3], I[i * 2 + 1]];
        m.J.push(p, q, r, p, r, s);
      }
    }
  });
}
// a masonry edge along the slope of a gable end: points [z, y] from the front to the back
export function kinar(m, x0, x1, P, h, l, t, top = t) {
  for (let i = 0; i + 1 < P.length; i++) {
    const [z0, y0] = P[i],
      [z1, y1] = P[i + 1];
    m.quad([x0, y0 + h, z0], [x1, y0 + h, z0], [x1, y1 + h, z1], [x0, y1 + h, z1], l, top);
    m.quad([x1, y0, z0], [x1, y1, z1], [x1, y1 + h, z1], [x1, y0 + h, z0], l, t, 0.95);
    m.quad([x0, y1, z1], [x0, y0, z0], [x0, y0 + h, z0], [x0, y1 + h, z1], l, t, 0.95);
  }
  const [zf, yf] = P[0],
    [zb, yb] = P[P.length - 1];
  m.quad([x0, yf, zf], [x1, yf, zf], [x1, yf + h, zf], [x0, yf + h, zf], l, t);
  m.quad([x1, yb, zb], [x0, yb, zb], [x0, yb + h, zb], [x1, yb + h, zb], l, t);
}
// tiles on a wall that faces +z, between its doors: gaps [[x0, x1], ...]; below them a skirting of stone
export function dado(m, gaps, y0, y1, z, l, t, sk = 0.2) {
  for (const [a, b] of gaps) {
    if (sk) m.quad([a, y0, z], [b, y0, z], [b, y0 + sk, z], [a, y0 + sk, z], L.aras, [206, 198, 188], [0.7, 0.7, 0.85, 0.85], { u: a, v: 0.02 });
    m.quad([a, y0 + sk, z], [b, y0 + sk, z], [b, y1, z], [a, y1, z], l, t, 0.88, { u: a, v: 0 });
  }
}
// full sack of jute, lying down
export function bori(m, x, y, z, ry, s = 1, t = [196, 158, 112]) {
  m.sub(x, y, z, ry, () => {
    const nu = 8,
      nv = 8,
      I = [];
    for (let i = 0; i <= nu; i++) {
      const u = (i / nu) * 2 - 1,
        k = Math.pow(Math.max(0, 1 - Math.abs(u) ** 3.2), 0.5);
      for (let j = 0; j <= nv; j++) {
        const a = (j / nv) * 2 * Math.PI,
          c = Math.cos(a),
          q = Math.sin(a);
        I.push(
          m.v(
            [u * 0.44 * s, (0.13 + q * 0.13 * (0.35 + 0.65 * k)) * s, -c * 0.27 * s * (0.55 + 0.45 * k)],
            [u * u * u * 0.8, q, -c],
            u * 0.5,
            a * 0.25,
            t,
            0.72 + 0.28 * (q * 0.5 + 0.5),
            L.lipan,
          ),
        );
      }
    }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const g = i * (nv + 1) + j;
        m.J.push(I[g], I[g + nv + 2], I[g + nv + 1], I[g], I[g + 1], I[g + nv + 2]);
      }
  });
}
// wall face with an arched hollow in it (half width a, from yb, the arch starts at ys), and a rounded band round the arch
function gokh(m, x0, x1, y0, y1, yb, ys, a, z, dep, l, t) {
  const c = (x0 + x1) / 2,
    N = 9,
    at = (i, r) => [c - r * Math.cos((Math.PI * i) / N), ys + r * Math.sin((Math.PI * i) / N)],
    q = (p0, p1, p2, p3, tt = t, ao = 1) => m.quad([p0[0], p0[1], z], [p1[0], p1[1], z], [p2[0], p2[1], z], [p3[0], p3[1], z], l, tt, ao),
    rect = (a0, a1, b0, b1, ao = 1) => m.quad([a0, b0, z], [a1, b0, z], [a1, b1, z], [a0, b1, z], l, t, ao, { u: a0 / 2.6, v: b0 / 2.6 });
  rect(x0, c - a, y0, y1);
  rect(c + a, x1, y0, y1);
  rect(c - a, c + a, y0, yb);
  for (let i = 0; i < N; i++) {
    const [xa, ya] = at(i, a),
      [xb, yb_] = at(i + 1, a);
    q([xa, ya], [xb, yb_], [xb, y1], [xa, y1]);
    m.quad([xa, ya, z - dep], [xb, yb_, z - dep], [xb, yb_, z], [xa, ya, z], l, t, 0.6);
    const o0 = at(i, a + 0.065),
      o1 = at(i + 1, a + 0.065),
      f = z + 0.03;
    m.quad([xa, ya, f], [xb, yb_, f], [...o1, f], [...o0, f], l, dim(t, 0.94));
    m.quad([...o0, f], [...o1, f], [...o1, z], [...o0, z], l, dim(t, 0.85));
  }
  m.quad([c - a, yb, z], [c - a, yb, z - dep], [c - a, ys, z - dep], [c - a, ys, z], l, t, 0.65);
  m.quad([c + a, yb, z - dep], [c + a, yb, z], [c + a, ys, z], [c + a, ys, z - dep], l, t, 0.65);
  m.quad([c - a, yb, z], [c + a, yb, z], [c + a, yb, z - dep], [c - a, yb, z - dep], l, t, 0.9);
  m.quad([c - a, yb, z - dep], [c + a, yb, z - dep], [c + a, ys + a, z - dep], [c - a, ys + a, z - dep], l, [246, 232, 196], 0.86);
  for (const k of [-0.13, 0.13]) m.box(c + k - 0.05, c + k + 0.05, yb + 0.05, ys + 0.16, z - dep, z - dep + 0.03, l, [226, 208, 164], { skip: 'b', ao0: 0.9 });
}
// one leaf of the court's gate: brown sheet below, bars above, a strip of scrolls at the foot
function patiyu(m, n, h) {
  for (const x of [0, n - 0.045]) m.box(x, x + 0.045, 0.05, h, -0.022, 0.022, L.flat, IRON);
  for (const y of [0.05, 0.26, 0.92, h - 0.05]) m.box(0, n, y, y + 0.05, -0.02, 0.02, L.flat, IRON);
  m.box(0.04, n - 0.04, 0.3, 0.93, -0.008, 0.008, L.metal, [86, 46, 32]);
  m.fine(() => {
    for (let i = 1; i < 5; i++) {
      const x = (i * n) / 5;
      m.box(x - 0.008, x + 0.008, 0.96, h - 0.04, -0.008, 0.008, L.flat, BLACK, { skip: 'tu' });
      m.box(x - 0.008, x + 0.008, 0.09, 0.27, -0.008, 0.008, L.flat, BLACK, { skip: 'tu' });
    }
    m.box(0.04, n - 0.04, 1.24, 1.27, -0.012, 0.012, L.flat, BLACK);
  });
}

/* ---------- the old house, its court and the walls ---------- */
function juno(m, r) {
  const x0 = -3.5, // front of the verandah: it looks on the court (to the west)
    x1 = 4.5,
    xr = 0.2,
    zb = -7.6,
    yW = 2.85,
    yR = 4.3,
    yE = 2.3,
    P = [
      [x0, yW],
      [xr, yR],
      [x1, yE],
    ],
    t = [250, 232, 198];
  // the gable end on the road with two vents in the shape of a plus
  skyWall(m, P, 0, L.oldplaster, t);
  for (const x of [xr - 1.5, xr + 1.0]) {
    m.box(x - 0.2, x + 0.2, 2.5, 2.66, 0.003, 0.012, L.flat, BLACK, { skip: 'b' });
    m.box(x - 0.08, x + 0.08, 2.38, 2.78, 0.003, 0.012, L.flat, BLACK, { skip: 'b' });
    m.fine(() => m.box(x - 0.26, x + 0.26, 2.32, 2.35, 0, 0.03, L.plaster, t));
  }
  m.box(x0, x1, -0.6, 0.35, 0, 0.05, L.concrete, [186, 176, 166], { skip: 'b', ao0: 0.6 });
  m.sub(0, 0, zb, Math.PI, () => {
    const q = [hole(-2.6, 0.95, 0.9, 0.95)];
    skyWall(m, P.map(p => [-p[0], p[1]]).reverse(), 0, L.oldplaster, t, 0, { holes: q });
    bari(m, -2.6, 0.95, 0.9, 0.95, 0, r, t);
  });
  m.sub(x1, 0, zb / 2, Math.PI / 2, () => {
    const q = [hole(-1.5, 0.95, 0.9, 0.95), hole(2.2, 0.1, 1.0, 1.85)];
    m.wall(zb / 2, -zb / 2, 0, yE, 0, L.oldplaster, t, q);
    bari(m, -1.5, 0.95, 0.9, 0.95, 0, r, t);
    bar(m, 2.2, 0.1, 1.0, 1.85, 0, r, t, [96, 82, 70]);
  });
  block(m, x0 + 2.05, x1, zb, 0.06);

  // from here x runs along the front, from the left end wall to the road, and z out over the court
  m.sub(x0, 0, zb / 2, -Math.PI / 2, () => {
    const w = 3.8,
      n = 3.56,
      p = 0.44,
      zw = -2.05,
      yw = 3.6,
      WD = [58, 40, 34];
    // floor of dark stone with one long step
    m.box(-n, w - 0.12, 0, p, zw, 0.28, L.aras, dim(KOTA, 1.2), { skip: 'ub', tt: KOTA, ao0: 0.7, at: 0.95 });
    m.box(-w, w - 0.12, 0, 0.27, 0.28, 0.7, L.aras, dim(KOTA, 1.25), { skip: 'ub', tt: dim(KOTA, 1.1), ao0: 0.7 });
    // back wall: two doors, two windows, a wall cupboard between
    const D = [
        [-1.42, 1.1],
        [2.0, 1.0],
      ],
      W = [
        [-2.86, 0.74],
        [3.06, 0.66],
      ],
      O = [...D.map(([x, a]) => hole(x, p, a, 2.2)), ...W.map(([x, a]) => hole(x, p + 0.66, a, 1.08))];
    m.wall(-n, n, p, yw, zw, L.plaster, CREAM, O, { shade: 0.86, eave: 0.45 });
    for (const [x, a] of D) {
      doorAt(m, x, p, a, 1.84, zw, () => 0.9, { wall: CREAM, col: [104, 48, 36], open: false });
      // iron scrolls over the door
      const y = p + 1.91;
      m.quad([x - a / 2, y, zw - 0.12], [x + a / 2, y, zw - 0.12], [x + a / 2, p + 2.2, zw - 0.12], [x - a / 2, p + 2.2, zw - 0.12], L.flat, [26, 20, 18]);
      m.box(x - a / 2 - 0.07, x + a / 2 + 0.07, p + 2.2, p + 2.27, zw - 0.02, zw + 0.035, L.planks, [84, 40, 30], { skip: 'b' });
      m.fine(() => {
        for (const s of [-1, 1])
          m.box(x + (s * a) / 2 - (s < 0 ? 0.07 : 0), x + (s * a) / 2 + (s < 0 ? 0 : 0.07), y, p + 2.2, zw - 0.02, zw + 0.035, L.planks, [84, 40, 30], {
            skip: 'b',
            rot: true,
          });
        for (let i = 0; i < 6; i++) {
          const q = x - a / 2 + (a * (i + 0.5)) / 6;
          for (const s of [-1, 1]) m.pole([q, y + 0.02, zw - 0.09], [q + s * 0.07, y + 0.27, zw - 0.09], 0.009, L.flat, [70, 54, 48], 4);
        }
        // paper stickers
        for (const [i, j] of [
          [-0.24, 1.58],
          [0.26, 1.6],
          [0.25, 1.06],
        ])
          m.quad(
            [x + i - 0.08, p + j, zw - 0.12],
            [x + i + 0.08, p + j, zw - 0.12],
            [x + i + 0.08, p + j + 0.07, zw - 0.12],
            [x + i - 0.08, p + j + 0.07, zw - 0.12],
            L.flat,
            [226, 222, 214],
          );
      });
    }
    for (const [x, a] of W) {
      const y = p + 0.66,
        g = a / 2 + 0.02;
      windowAt(m, x, y, a, 1.08, zw, () => 0.6, { wall: CREAM, col: WD, shade: false });
      m.fine(() => {
        // light frame round the lower half, dark carved posts and a beam above
        const F = [214, 206, 188];
        m.box(x - g - 0.12, x + g + 0.12, y - 0.16, y - 0.02, zw, zw + 0.07, L.plaster, F, { skip: 'b' });
        for (const s of [-1, 1]) {
          m.box(x + s * (g + 0.06) - 0.06, x + s * (g + 0.06) + 0.06, y - 0.02, y + 0.5, zw, zw + 0.06, L.plaster, F, { skip: 'b' });
          m.lathe(
            [
              [0.03, y + 0.5],
              [0.05, y + 0.56],
              [0.03, y + 0.64],
              [0.05, y + 0.76],
              [0.03, y + 0.9],
              [0.05, y + 1.0],
              [0.03, y + 1.1],
            ],
            x + s * (g + 0.06),
            zw + 0.05,
            7,
            L.flat,
            BLACK,
          );
        }
        m.box(x - g - 0.13, x + g + 0.13, y + 1.1, y + 1.24, zw, zw + 0.1, L.planks, BLACK, { skip: 'b' });
        m.box(x - 0.17, x + 0.17, y + 1.13, y + 1.21, zw + 0.1, zw + 0.104, L.flat, [226, 222, 214], { skip: 'b' });
      });
    }
    {
      // the cupboard: doors below, a glass case with small things above
      const x = 0.33,
        a = 0.82,
        y = p + 0.6;
      m.box(x - a - 0.14, x + a + 0.14, y - 0.12, y, zw, zw + 0.09, L.plaster, [214, 206, 188], { skip: 'b' });
      for (const s of [-1, 1])
        m.box(x + s * (a + 0.07) - 0.07, x + s * (a + 0.07) + 0.07, y, y + 0.62, zw, zw + 0.08, L.plaster, [214, 206, 188], { skip: 'b' });
      m.box(x - a, x + a, y, y + 0.72, zw, zw + 0.05, L.planks, [98, 84, 76], { skip: 'b' });
      m.quad([x - a, y + 0.72, zw + 0.02], [x + a, y + 0.72, zw + 0.02], [x + a, y + 1.16, zw + 0.02], [x - a, y + 1.16, zw + 0.02], L.flat, [60, 56, 48]);
      m.box(x - a - 0.16, x + a + 0.16, y + 1.16, y + 1.3, zw, zw + 0.12, L.planks, BLACK, { skip: 'b' });
      m.fine(() => {
        for (let i = 1; i < 5; i++) {
          const q = x - a + (2 * a * i) / 5;
          m.box(q - 0.006, q + 0.006, y + 0.02, y + 0.7, zw + 0.05, zw + 0.056, L.flat, [40, 34, 32], { skip: 'b' });
          m.box(q + 0.03, q + 0.045, y + 0.32, y + 0.42, zw + 0.05, zw + 0.07, L.flat, STEEL, { skip: 'b' });
        }
        m.sub(x + 0.03, y + 0.36, zw + 0.057, 0, () => {
          for (let i = 0; i < 12; i++) {
            const g = (i / 12) * 6.283,
              h = ((i + 1) / 12) * 6.283;
            m.quad(
              [Math.cos(g) * 0.045, Math.sin(g) * 0.045, 0],
              [Math.cos(g) * 0.09, Math.sin(g) * 0.09, 0],
              [Math.cos(h) * 0.09, Math.sin(h) * 0.09, 0],
              [Math.cos(h) * 0.045, Math.sin(h) * 0.045, 0],
              L.flat,
              [232, 230, 224],
            );
          }
        });
        for (let i = 0; i < 26; i++) {
          const q = x - a + 0.1 + ((i % 13) * (2 * a - 0.2)) / 12,
            g = y + 0.75 + (i > 12 ? 0.2 : 0),
            h = 0.06 + r() * 0.1;
          m.box(
            q - 0.03 - r() * 0.02,
            q + 0.03 + r() * 0.02,
            g,
            g + h,
            zw + 0.025,
            zw + 0.06,
            L.flat,
            [
              [214, 200, 120],
              [220, 222, 220],
              [176, 150, 70],
              [120, 160, 150],
              [200, 96, 70],
            ][(r() * 5) | 0],
            { skip: 'bu' },
          );
        }
        m.box(x - a, x + a, y + 0.94, y + 0.955, zw + 0.02, zw + 0.07, L.flat, [150, 146, 136], { skip: 'b' });
        for (const s of [-1, 1]) {
          m.lathe(
            [
              [0.03, y + 0.62],
              [0.05, y + 0.68],
              [0.03, y + 0.78],
              [0.05, y + 0.92],
              [0.03, y + 1.06],
              [0.045, y + 1.16],
            ],
            x + s * (a + 0.08),
            zw + 0.06,
            7,
            L.flat,
            BLACK,
          );
          m.box(x + s * 0.5 - 0.19, x + s * 0.5 + 0.19, y + 1.195, y + 1.265, zw + 0.12, zw + 0.124, L.flat, [226, 222, 214], { skip: 'b' });
        }
        m.box(x - 0.15, x + 0.15, y + 1.42, y + 1.72, zw, zw + 0.015, L.flat, [120, 156, 176], { skip: 'b' }); // a calendar
        // a dark jacket on its hook
        m.quad(
          [1.27, p + 0.72, zw + 0.09],
          [1.62, p + 0.75, zw + 0.09],
          [1.52, p + 1.52, zw + 0.03],
          [1.36, p + 1.52, zw + 0.03],
          L.flat,
          [40, 46, 68],
          [0.7, 0.75, 1, 1],
        );
        for (const [s, h, c] of [
          [-0.72, 1.4, [222, 216, 204]],
          [2.62, 1.42, [222, 216, 204]],
          [-2.35, 1.88, [104, 44, 36]],
        ])
          m.box(s - 0.08, s + 0.08, p + h, p + h + 0.13, zw, zw + 0.035, L.flat, c, { skip: 'b' });
      });
    }
    const top = p + 1.0;
    dado(
      m,
      [
        [-n, -3.36],
        [-2.36, -1.97],
        [-0.87, -0.65],
        [1.31, 1.5],
        [2.5, 2.6],
        [3.52, n],
      ],
      p,
      top,
      zw + 0.012,
      L.bhat,
      TILE,
    );
    dado(
      m,
      [
        [-3.36, -2.36],
        [-0.65, 1.31],
        [2.6, 3.52],
      ],
      p,
      p + 0.49,
      zw + 0.012,
      L.bhat,
      TILE,
    );
    // end walls of the verandah, tiled inside and at their front
    for (const s of [-1, 1]) {
      const a = s < 0 ? -w : n,
        b = s < 0 ? -n : w,
        X = s * n;
      m.quad([a, 0, 0.02], [b, 0, 0.02], [b, yW, 0.02], [a, yW, 0.02], L.oldplaster, OLD, [0.7, 0.7, 1, 1]);
      const q = [
        [X, p, 0.02],
        [X, p, zw],
        [X, yw, zw],
        [X, yW, 0.02],
      ];
      s < 0 ? m.quad(...q, L.oldplaster, OLD, [0.8, 0.7, 0.55, 0.75]) : m.quad(q[1], q[0], q[3], q[2], L.oldplaster, OLD, [0.7, 0.8, 0.75, 0.55]);
      m.sub(X, 0, 0, (-s * Math.PI) / 2, () =>
        dado(
          m,
          [s < 0 ? [0, -zw] : [zw, 0]].map(g => (s < 0 ? [-0.02, -zw] : [zw, 0.02])),
          p,
          top,
          0.012,
          L.bhat,
          TILE,
        ),
      );
      if (s < 0) m.quad([a, 0.27, 0.032], [b, 0.27, 0.032], [b, top, 0.032], [a, top, 0.032], L.bhat, TILE, 0.92, { u: a, v: 0 });
      block(m, a, b, zw, 0.1);
    }
    for (const x of [-2.55, -0.85, 0.85, 2.55]) {
      thambhlo(m, x, 0.02, p, 2.6);
      m.box(x - 0.09, x + 0.09, 2.62, 2.8, zw, 0.2, L.plaster, [216, 200, 164], { ao0: 0.7, skip: 'b' });
      stop(m, x - 0.15, x + 0.15, -0.13, 0.17, { thin: 1 });
    }
    m.box(-n, n, 2.6, 2.8, -0.1, 0.13, L.plaster, [226, 210, 174], { ao0: 0.8 });
    const y = z => (z > -3.7 ? yW + 0.06 + ((yR - yW) * -z) / 3.7 : yR + 0.06 - ((yR - yE) * (-z - 3.7)) / 4.3);
    m.fine(() => {
      for (let i = 0; i < 9; i++)
        m.pole([-n + 0.3 + i * 0.82, y(0.42) - 0.09, 0.42], [-n + 0.3 + i * 0.82, y(zw) - 0.09, zw], 0.035, L.planks, [128, 98, 72], 5);
    });
    pataro(m, [-n + 0.02, y(-3.7), -3.7], [n - 0.02, y(-3.7), -3.7], [n - 0.02, y(0.5), 0.5], [-n + 0.02, y(0.5), 0.5]);
    pataro(m, [w + 0.25, y(-3.7), -3.7], [-w - 0.25, y(-3.7), -3.7], [-w - 0.25, y(-8.4), -8.4], [w + 0.25, y(-8.4), -8.4], dim(CEMENT, 0.96));
    m.pole([-w, yR + 0.09, -3.7], [w, yR + 0.09, -3.7], 0.1, L.concrete, [204, 196, 184], 8);
    for (const s of [-1, 1])
      kinar(
        m,
        s < 0 ? -w - 0.03 : n - 0.04,
        s < 0 ? -n + 0.04 : w + 0.03,
        [
          [0.12, yW - 0.03],
          [-3.75, yR],
        ],
        0.26,
        L.oldplaster,
        [206, 194, 172],
        [158, 148, 134],
      );

    // things in the verandah
    m.fine(() => {
      // steel bench with a dark seat and a red cushion
      const bx = 0.05,
        z0 = -0.98,
        z1 = -0.5;
      for (const x of [bx - 0.55, bx + 0.55]) {
        m.pole([x, p, z1], [x, p + 0.44, z1], 0.02, L.flat, STEEL, 6);
        m.pole([x, p, z0], [x, p + 0.88, z0], 0.02, L.flat, STEEL, 6);
        m.pole([x, p + 0.43, z0], [x, p + 0.43, z1], 0.02, L.flat, STEEL, 6);
      }
      for (const [q, z] of [
        [0.43, z1],
        [0.34, z1],
        [0.43, z0],
        [0.88, z0],
        [0.7, z0],
      ])
        m.pole([bx - 0.55, p + q, z], [bx + 0.55, p + q, z], 0.018, L.flat, STEEL, 6);
      m.box(bx - 0.53, bx + 0.53, p + 0.44, p + 0.49, z0 + 0.03, z1 + 0.02, L.flat, [64, 54, 52]);
      bori(m, bx - 0.2, p + 0.48, z0 + 0.2, 0.1, 0.62, [168, 40, 44]);
      // ceiling fan
      m.pole([0.45, 2.55, -1.0], [0.45, y(-1) - 0.1, -1.0], 0.014, L.flat, [60, 44, 40], 5);
      m.lathe(
        [
          [0, 2.44],
          [0.09, 2.46],
          [0.11, 2.52],
          [0.05, 2.58],
          [0, 2.59],
        ],
        0.45,
        -1.0,
        12,
        L.flat,
        [70, 48, 42],
      );
      for (let k = 0; k < 3; k++)
        m.sub(0.45, 2.5, -1.0, 0.5 + k * 2.094, () =>
          m.quad([0.1, 0.0, 0.05], [0.66, -0.01, 0.075], [0.66, 0.02, -0.075], [0.1, 0.01, -0.05], L.flat, [76, 54, 48]),
        );
      for (let k = 0; k < 3; k++)
        m.sub(0.45, 2.496, -1.0, 0.5 + k * 2.094, () =>
          m.quad([0.1, 0.01, -0.05], [0.66, 0.02, -0.075], [0.66, -0.01, 0.075], [0.1, 0.0, 0.05], L.flat, [76, 54, 48], 0.6),
        );
      // white standing fan
      m.sub(3.12, p, -0.55, -0.5, () => {
        const c = [236, 236, 232];
        m.lathe(
          [
            [0.2, 0],
            [0.2, 0.025],
            [0.06, 0.05],
            [0.025, 0.09],
            [0.022, 0.8],
          ],
          0,
          0,
          14,
          L.flat,
          c,
        );
        m.lathe(
          [
            [0.02, 0.8],
            [0.07, 0.83],
            [0.08, 0.95],
            [0.05, 1.02],
            [0, 1.03],
          ],
          0,
          -0.06,
          10,
          L.flat,
          c,
        );
        for (let i = 0; i < 16; i++) {
          const g = (i / 16) * 6.283,
            h = ((i + 1) / 16) * 6.283,
            q = (a, R, z) => [Math.cos(a) * R, 0.94 + Math.sin(a) * R, z];
          m.pole(q(g, 0.21, 0.05), q(h, 0.21, 0.05), 0.007, L.flat, c, 4);
          m.pole(q(g, 0.03, 0.11), q(g, 0.21, 0.05), 0.003, L.flat, c, 3);
        }
        for (let k = 0; k < 3; k++) {
          const a = k * 2.094 + 0.3;
          for (const f of [1, -1]) {
            const u = [Math.cos(a - 0.4 * f) * 0.18, 0.94 + Math.sin(a - 0.4 * f) * 0.18, 0.05],
              v = [Math.cos(a + 0.4 * f) * 0.18, 0.94 + Math.sin(a + 0.4 * f) * 0.18, 0.06];
            m.tri([0, 0.94, 0.05], u, v, L.flat, [180, 196, 204]);
          }
        }
      });
      // washing line over the court with a red cloth
      const A = [2.55, 2.3, 0.14],
        B = [3.5, 1.95, 7.7],
        q = k => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k - 0.32 * Math.sin(Math.PI * k), A[2] + (B[2] - A[2]) * k];
      for (let i = 0; i < 10; i++) m.pole(q(i / 10), q((i + 1) / 10), 0.007, L.flat, [222, 220, 228], 3);
      const [a, b] = [q(0.25), q(0.32)],
        dn = s => [s[0], s[1] - 0.34, s[2]];
      m.quad(dn(a), dn(b), b, a, L.flat, [142, 26, 34], [0.8, 0.8, 1, 1]);
      m.quad(dn(b), dn(a), a, b, L.flat, [142, 26, 34], [0.7, 0.7, 0.9, 0.9]);
    });
    stop(m, -0.55, 0.65, -1.0, -0.46, { thin: 1 });
    stop(m, 2.92, 3.32, -0.75, -0.35, { thin: 1 });
    floor(m, -n, n, zw, 0.28, p, p, 2.55);
    floor(m, -n, n, 0.28, 0.85, p, 0.1);
    block(m, -n, n, zw, 0.7, { ride: 1, foot: 0 });
  });

  /* the tall wall by the road: grey outside, inside its cream paint comes off, with a long crack and tiles along the foot */
  const xw = -12.12,
    H = 2.85;
  m.box(xw, x0, -0.6, H, -0.2, 0, L.concrete, [206, 200, 194], { ao0: 0.6, skip: 'brt' });
  m.quad([xw, 0, -0.21], [xw, 0, 0.005], [xw, H, 0.005], [xw, H, -0.21], L.oldplaster, [240, 216, 152]);
  m.box(xw - 0.02, x0, H, H + 0.05, -0.24, 0.04, L.concrete, [168, 160, 150]);
  m.sub(0, 0, -0.21, Math.PI, () => {
    m.wall(-x0, -xw, 0, H, 0, L.oldplaster, [212, 200, 172]);
    m.quad([-x0, 0.1, 0.012], [-xw, 0.1, 0.012], [-xw, 0.5, 0.012], [-x0, 0.5, 0.012], L.bhat, TILE, 0.92, { u: 0, v: 0.1 });
    m.box(-x0, -xw, 0.5, 0.55, 0, 0.035, L.concrete, GREY, { skip: 'b' });
    m.fine(() => {
      const K = [
        [6.75, 2.86],
        [6.66, 2.5],
        [6.72, 2.22],
        [6.5, 1.96],
        [6.33, 1.78],
        [6.42, 1.35],
        [6.37, 0.95],
        [6.45, 0.56],
      ];
      for (let i = 0; i + 1 < K.length; i++) {
        const [a, c] = K[i],
          [b, d] = K[i + 1],
          e = 0.008 + 0.014 * ((i * 7) % 3) * 0.5;
        m.quad([b - 0.01, d, 0.004], [b + e, d, 0.004], [a + e, c, 0.004], [a - 0.01, c, 0.004], L.flat, [34, 30, 28]);
      }
    });
  });
  block(m, xw - 0.03, x0, -0.24, 0.04);

  /* the court, paved with pale marble */
  m.box(xw + 0.1, x0 - 0.68, -0.1, 0.1, -6.9, -0.2, L.concrete, GREY, { skip: 'ub', lt: L.aras, tt: [226, 222, 212] });
  floor(m, xw + 0.1, x0 - 0.7, -6.95, -0.2, 0.1);

  /* the low cream wall with arched hollows and the gate, on the side of the yard */
  m.sub(-12, 0, -3.45, -Math.PI / 2, () => {
    const h = 1.6,
      e = 0.12,
      c = [238, 222, 176],
      S = [
        [-3.45, -2.4],
        [-2.4, -1.35],
        [-1.35, -0.3],
        [1.45, 2.4],
        [2.4, 3.25],
      ];
    for (const [a, b] of S)
      for (const s of [0, Math.PI])
        m.sub(0, 0, 0, s, () => {
          const [u, v] = s ? [-b, -a] : [a, b],
            q = (u + v) / 2;
          m.wall(u, v, 0, 0.78, e, L.oldplaster, c);
          gokh(m, u, v, 0.78, h, 0.92, 1.14, Math.min(0.35, (v - u) / 2 - 0.14), e, 0.07, L.oldplaster, c);
          m.box(u, v, 0.78, 0.86, e, e + 0.045, L.concrete, GREY, { skip: 'b' });
          m.fine(() => {
            for (const k of [-0.16, 0, 0.16]) m.box(q + k - 0.035, q + k + 0.035, 0.6, 0.72, e, e + 0.03, L.plaster, LINE, { skip: 'b' });
          });
        });
    m.box(-3.45, -0.3, h, h + 0.05, -e - 0.03, e + 0.03, L.concrete, [178, 170, 160]);
    m.box(1.45, 3.25, h, h + 0.05, -e - 0.03, e + 0.03, L.concrete, [178, 170, 160]);
    for (const x of [-3.36, -2.4, -1.35, 2.4]) {
      m.box(x - 0.09, x + 0.09, 0, h + 0.1, -e - 0.04, e + 0.04, L.oldplaster, dim(c, 0.92), { ao0: 0.7, skip: 'tu' });
      m.box(x - 0.13, x + 0.13, h + 0.1, h + 0.17, -e - 0.08, e + 0.08, L.concrete, [186, 176, 164]);
    }
    // gate posts, yellow at the edge, a slab over them, iron scroll above the leaves
    for (const [a, b] of [
      [-0.3, -0.04],
      [1.19, 1.45],
    ]) {
      m.box(a, b, 0, 1.98, -0.16, 0.16, L.oldplaster, [214, 204, 186], { ao0: 0.65, skip: 'tu' });
      const o = a < 0 ? [a, a + 0.09] : [b - 0.09, b];
      m.box(o[0], o[1], 0.45, 1.98, 0.16, 0.175, L.plaster, [232, 172, 66], { skip: 'b' });
      block(m, a, b, -0.17, 0.17);
    }
    m.box(-0.75, 1.62, 1.98, 2.05, -0.24, 0.24, L.concrete, [190, 182, 172], { ao0: 0.7 });
    for (const [x, g] of [
      [-0.04, 1.68],
      [1.19, Math.PI - 1.72],
    ])
      m.sub(x, 0, -0.02, g, () => patiyu(m, 0.6, 1.56));
    m.fine(() => {
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const k = j => {
            const a = (j / 7) * 4.6;
            return [0.575 + s * (0.17 - Math.cos(a) * 0.13 * (1 - j * 0.06)), 1.8 + Math.sin(a) * 0.13 * (1 - j * 0.06), 0];
          };
          m.pole(k(i), k(i + 1), 0.013, L.flat, BLACK, 4);
        }
      m.pole([-0.04, 1.66, 0], [1.19, 1.66, 0], 0.014, L.flat, BLACK, 4);
      // bedding put out on the wall to air
      bori(m, -2.9, h + 0.04, 0, 0.06, 0.72, [122, 166, 206]);
      bori(m, -2.15, h + 0.04, 0.02, -0.1, 0.62, [222, 226, 230]);
    });
    block(m, -3.45, -0.3, -0.16, 0.16, { thin: 1 });
    block(m, 1.45, 3.45, -0.16, 0.16, { thin: 1 });
    for (const x of [-0.06, 1.21]) block(m, x - 0.05, x + 0.05, -0.62, -0.02, { thin: 1 });
    block(m, -0.1, 1.25, -0.1, 0.1, { ride: 1, foot: 0, thin: 1 }); // people go in, vehicles do not
  });

  /* the house under red tiles: its verandah looks on the court too */
  m.sub(-8.05, 0, -9.1, 0, () => {
    const w = 3.95,
      d = 2.2,
      p = 0.34,
      e = 2.68,
      k = 3.95,
      zr = -0.05,
      t = [248, 232, 194];
    m.box(-w, w, 0, p, -d, d, L.aras, dim(KOTA, 1.2), { ao0: 0.6, tt: KOTA });
    const O = [hole(-2.4, p + 0.8, 0.9, 1.0), hole(0, p, 1.1, 1.95), hole(2.4, p + 0.8, 0.9, 1.0)];
    m.wall(-w, w, p, e + 0.6, zr, L.plaster, t, O, { eave: 0.5, shade: 0.84 });
    O.forEach((o, i) => (i === 1 ? bar : bari)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zr, r, t, i === 1 ? [104, 48, 36] : [84, 48, 40]));
    dado(
      m,
      [
        [-w, -0.62],
        [0.62, w],
      ],
      p,
      p + 0.72,
      zr + 0.012,
      L.bhat,
      TILE,
      0.15,
    );
    m.sub(0, 0, -d, Math.PI, () => {
      const q = [hole(-1.2, 0.12, 1.0, 1.9)];
      m.wall(-w, w, 0, e, 0, L.oldplaster, t, q);
      bar(m, -1.2, 0.12, 1.0, 1.9, 0, r, t, [84, 42, 34]);
    });
    for (const s of [1, -1])
      m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
        m.wall(s > 0 ? 0.05 : -d, s > 0 ? d : -0.05, 0, e, 0, L.oldplaster, t);
        m.tri([-d, e, 0], [d, e, 0], [0, k, 0], L.oldplaster, t, 0.95);
        m.tri([d, e, -0.12], [-d, e, -0.12], [0, k, -0.12], L.oldplaster, t, 0.6);
        m.box(-0.17, 0.17, e + 0.36, e + 0.7, 0.004, 0.02, L.flat, BLACK, { skip: 'b' });
      });
    T_gable(m, w, d, e, k);
    m.box(-w, w, e - 0.14, e + 0.02, d - 0.3, d - 0.12, L.planks, [104, 66, 48]);
    for (const x of [-w + 0.2, -1.3, 1.3, w - 0.2]) {
      thambhlo(m, x, d - 0.21, p, e - 0.14, { s: 0.085 });
      stop(m, x - 0.12, x + 0.12, d - 0.32, d - 0.08, { thin: 1 });
    }
    m.fine(() => {
      for (let i = 0; i < 11; i++) m.pole([-w + 0.2 + i * 0.75, e - 0.04, d + 0.2], [-w + 0.2 + i * 0.75, e + 0.62, zr], 0.032, L.planks, [128, 90, 60], 4);
    });
    // white rain pipe under the edge of the tiles
    m.pole([-w - 0.3, e - 0.24, d + 0.5], [w + 0.35, e - 0.32, d + 0.5], 0.062, L.flat, [226, 222, 212], 9);
    m.fine(() => {
      for (const x of [-3, 0, 3]) m.pole([x, e - 0.34, d + 0.5], [x, e - 0.02, d + 0.36], 0.008, L.flat, BLACK, 3);
      m.lathe(
        [
          [0.02, e - 0.98],
          [0.11, e - 0.92],
          [0.07, e - 0.75],
          [0.02, e - 0.55],
          [0.008, e - 0.35],
        ],
        w - 0.5,
        d + 0.32,
        8,
        L.flat,
        BLACK,
      );
    });
    charpai(m, 2.3, 1.1, Math.PI / 2 - 0.05, p);
    m.sub(0, p, 0, 0, () => pots(m, -3.1, 0.35, 0, r));
    drum(m, -1.5, p, 0.35, 0.2, 0.52, [196, 202, 208]);
    m.fine(() => matlu(m, -1.95, p, 0.35, 1.1, [204, 208, 212]));
    floor(m, -w, w, zr, d, p, p, e + 0.2);
    floor(m, -w, w, d, d + 0.5, p, 0.1);
    block(m, -w, w, -d, zr);
    block(m, -w, w, zr, d, { ride: 1, foot: 0 });
    m.box(-w, w, 0, 0.2, d, d + 0.34, L.aras, dim(KOTA, 1.2), { skip: 'ub', tt: dim(KOTA, 1.1) });
  });
}
// tiled gable roof with a wooden edge
function T_gable(m, w, d, e, k, o = 0.42) {
  const y = e - ((k - e) * o) / d,
    t = [206, 160, 140];
  for (const s of [0, Math.PI])
    m.sub(0, 0, 0, s, () => {
      m.quad([-w - 0.3, y, d + o], [w + 0.3, y, d + o], [w + 0.3, k, 0], [-w - 0.3, k, 0], L.tile, t);
      m.quad([w + 0.3, y - 0.05, d + o], [-w - 0.3, y - 0.05, d + o], [-w - 0.3, k - 0.05, 0], [w + 0.3, k - 0.05, 0], L.planks, [128, 90, 60], 0.5);
      m.box(-w - 0.3, w + 0.3, y - 0.06, y + 0.02, d + o - 0.03, d + o + 0.01, L.tile, dim(t, 0.8));
    });
  m.box(-w - 0.3, w + 0.3, k - 0.03, k + 0.08, -0.13, 0.13, L.tile, dim(t, 0.9));
}

/* ---------- farm machines and what else lies in the yard ---------- */
// cloth roof of a tractor; same axes as the vehicle, z = 0 between its wheels
export function chhatri(m, x, z, ry, c) {
  m.sub(x, 0, z, ry, () => {
    const F = [52, 50, 50],
      y = 2.32;
    for (const s of [-0.56, 0.56]) {
      m.pole([s, 0.95, 0.42], [s * 1.04, y, 0.5], 0.022, L.flat, F, 5);
      m.pole([s, 1.05, -0.75], [s * 1.04, y, -0.95], 0.022, L.flat, F, 5);
      m.pole([s * 1.04, y, 0.5], [s * 1.04, y, -0.95], 0.018, L.flat, F, 5);
    }
    // the cloth sags between its four bars and hangs down a hand's width at the edges
    const n = 6,
      P = (i, j) => {
        const u = (i / n) * 2 - 1,
          v = (j / n) * 2 - 1;
        return [u * 0.74, y + 0.09 - 0.1 * (1 - Math.cos(u * 2.2)) * 0.6 - 0.03 * Math.cos(v * 3), -0.22 + v * 0.92];
      };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const [a, b, d, e] = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)];
        m.quad(a, b, d, e, L.flat, dim(c, 0.95 + 0.07 * ((i + j) % 2)));
        m.quad(b, a, e, d, L.flat, c, 0.5);
      }
    for (const [a, b] of [
      [P(0, n), P(n, n)],
      [P(n, n), P(n, 0)],
      [P(n, 0), P(0, 0)],
      [P(0, 0), P(0, n)],
    ]) {
      const lo = q => [q[0], q[1] - 0.17, q[2]];
      m.quad(lo(a), lo(b), b, a, L.flat, dim(c, 0.9), 0.95);
      m.quad(lo(b), lo(a), a, b, L.flat, dim(c, 0.8), 0.7);
    }
  });
}
// cultivator: a frame with two rows of curved tines
function hal(m, c = [112, 66, 48]) {
  for (const z of [-0.32, 0.32]) m.box(-1.05, 1.05, 0.5, 0.58, z - 0.04, z + 0.04, L.metal, c);
  for (const x of [-1.0, -0.35, 0.35, 1.0]) m.box(x - 0.035, x + 0.035, 0.5, 0.58, -0.3, 0.3, L.metal, c, { skip: 'fb' });
  for (let i = 0; i < 9; i++) {
    const x = -0.96 + i * 0.24,
      z = i % 2 ? 0.32 : -0.32;
    m.pole([x, 0.55, z], [x, 0.3, z - 0.16], 0.02, L.flat, dim(c, 0.8), 4);
    m.pole([x, 0.3, z - 0.16], [x, 0.03, z + 0.02], 0.02, L.flat, dim(c, 0.8), 4);
    m.box(x - 0.04, x + 0.04, 0, 0.1, z - 0.01, z + 0.05, L.flat, [120, 112, 106]);
  }
  for (const x of [-0.32, 0.32]) m.pole([x, 0.55, 0.32], [0, 1.12, 0.36], 0.03, L.flat, c, 5);
  m.pole([0, 1.12, 0.36], [0, 0.56, -0.32], 0.028, L.flat, c, 5);
  block(m, -1.1, 1.1, -0.5, 0.45, { thin: 1 });
}
// rotavator: orange housing over the blades, gear box on top
function rotavator(m, c = [224, 84, 32]) {
  const w = 0.92;
  for (const [a, ya, za, b, zb] of [
    [0, 0.62, 0.42, 0.74, 0.12],
    [1, 0.74, 0.12, 0.7, -0.24],
    [2, 0.7, -0.24, 0.3, -0.58],
  ]) {
    m.quad([w, ya, za], [-w, ya, za], [-w, b, zb], [w, b, zb], L.metal, c, 0.6);
    m.quad([-w, ya + 0.015, za], [w, ya + 0.015, za], [w, b + 0.015, zb], [-w, b + 0.015, zb], L.metal, c);
  }
  for (const s of [-1, 1]) m.box(s * w - 0.02, s * w + 0.02, 0.1, 0.72, -0.4, 0.38, L.metal, dim(c, 0.95));
  m.box(-0.2, 0.2, 0.72, 1.02, -0.16, 0.2, L.metal, dim(c, 0.8));
  for (const x of [-0.4, 0.4]) m.pole([x, 0.72, 0.2], [0, 1.28, 0.24], 0.032, L.flat, c, 5);
  m.pole([0, 1.28, 0.24], [0, 0.72, -0.24], 0.03, L.flat, c, 5);
  m.pole([-w, 0.24, 0], [w, 0.24, 0], 0.05, L.flat, [70, 62, 58], 7);
  m.fine(() => {
    for (let i = 0; i < 14; i++) {
      const x = -0.84 + i * 0.13,
        a = i * 1.7;
      m.pole([x, 0.24, 0], [x + 0.05, 0.24 + Math.cos(a) * 0.23, Math.sin(a) * 0.23], 0.018, L.flat, [96, 86, 80], 4);
    }
  });
  block(m, -w - 0.05, w + 0.05, -0.6, 0.45, { thin: 1 });
}

T.vado = (m, b, r) => {
  juno(m, r);
  chhatri(m, -17.9, -5.4, 0.06, [198, 124, 94]); // of the tractor that stands there (life.js)
  // the wall by the road is grey cement on this side, with dark stains
  m.sub(0, 0, -0.16, Math.PI, () => {
    m.wall(12.2, 29.2, 0, 1.68, 0, L.concrete, [186, 190, 192]);
    m.quad([12.2, 1.68, 0], [29.2, 1.68, 0], [29.2, 1.7, -0.3], [12.2, 1.7, -0.3], L.concrete, [150, 148, 142]);
  });
  /* striped paving before the arched wall */
  const X0 = -16.6,
    X1 = -12.05,
    Z0 = -11.25,
    Z1 = -0.05;
  for (let z = Z1, i = 0; z > Z0 + 0.01; z -= 0.56, i++) {
    const q = Math.max(Z0, z - 0.56);
    m.quad([X0, 0, z], [X1, 0, z], [X1, 0, q], [X0, 0, q], L.pavers, i % 2 ? [255, 176, 172] : [222, 236, 255], i ? 1 : [0.75, 0.75, 1, 1], { v: -z / 1.8 });
  }
  m.box(X0 - 0.1, X0, -0.1, 0.012, Z0, Z1, L.concrete, GREY, { skip: 'ur' });
  m.box(X0 - 0.1, X1, -0.1, 0.012, Z0 - 0.1, Z0, L.concrete, GREY, { skip: 'uf' });
  floor(m, X0, X1 + 0.1, Z0, Z1, 0, 0);
  m.fine(() => {
    // fallen neem leaves, most of them along the edge
    for (let i = 0; i < 420; i++) {
      const e = i % 3,
        x = e ? X0 - 0.25 - r() * r() * 1.5 : X0 + r() * 4.4,
        z = Z0 + 0.4 + r() * 10.6,
        g = r() * 6.28,
        s = 0.03 + r() * 0.035,
        y = e ? -0.028 : 0.006;
      m.tri(
        [x, y, z],
        [x + Math.cos(g) * s, y + 0.004, z - Math.sin(g) * s],
        [x + Math.cos(g + 0.8) * s, y + 0.012, z - Math.sin(g + 0.8) * s],
        L.flat,
        [
          [206, 176, 60],
          [186, 146, 52],
          [150, 128, 58],
          [214, 190, 88],
        ][i % 4],
      );
    }
  });

  /* under the neems, from the road wall outwards */
  m.sub(-22.5, 0, -3.7, 0.35, () => hal(m));
  m.fine(() => {
    for (const [x, z, q, h] of [
      [-21.0, -2.3, 0.27, 0.2],
      [-24.9, -1.7, 0.2, 0.26],
    ])
      m.lathe(
        [
          [q * 0.8, 0],
          [q, h],
          [q * 1.06, h + 0.02],
          [q * 0.9, h - 0.02],
          [0, h * 0.45],
        ],
        x,
        z,
        12,
        L.flat,
        [46, 44, 46],
      );
  });
  // a heap under an old dark cloth by the wall
  m.lathe(
    [
      [1.25, -0.02],
      [1.1, 0.14],
      [0.75, 0.34],
      [0.35, 0.46],
      [0, 0.48],
    ],
    -15.9 - 2.6,
    -1.35,
    11,
    L.mud,
    [104, 94, 88],
    { ribs: [5, 0.12] },
  );
  block(m, -19.4, -17.6, -2.2, -0.5, { thin: 1 });

  /* the netted plot: what stands and leans in its near corner (posts and net: `nets` in the layout) */
  m.sub(-22.7, 0, -8.2, 1.3, () => {
    // old engine on its frame
    m.box(-0.5, 0.5, 0.05, 0.16, -0.26, 0.26, L.metal, [70, 60, 56]);
    m.box(-0.3, 0.2, 0.16, 0.62, -0.18, 0.18, L.metal, [66, 70, 66]);
    m.fine(() => {
      m.pole([-0.05, 0.62, 0], [-0.05, 0.94, 0], 0.045, L.flat, [60, 54, 52], 7);
      m.sub(0.34, 0.36, 0, 0, () => {
        for (let i = 0; i < 14; i++) {
          const q = a => [0.04, Math.cos(a) * 0.24, Math.sin(a) * 0.24];
          m.pole(q((i / 14) * 6.283), q(((i + 1) / 14) * 6.283), 0.03, L.flat, [74, 62, 56], 5);
        }
      });
      m.box(-0.8, -0.55, 0, 0.4, -0.15, 0.15, L.brick, [212, 210, 204]);
    });
    block(m, -0.85, 0.65, -0.35, 0.35, { thin: 1 });
  });
  m.fine(() => {
    m.sub(-21.62, 0, -9.7, 0, () => m.quad([0, 0, 0], [-0.1, 0, -0.32], [-0.52, 1.0, -0.42], [-0.42, 1.0, -0.1], L.planks, [96, 80, 72], 1, { rot: true }));
    m.pole([-21.5, 0.02, -7.2], [-21.75, 1.32, -9.9], 0.05, L.planks, [150, 126, 102], 5);
    m.pole([-21.95, 0.02, -6.2], [-21.95, 0.85, -7.3], 0.04, L.planks, [130, 104, 82], 5);
  });
  // corrugated sheet lying in front of it
  m.sub(-20.75, 0.1, -8.1, 1.44, () => {
    pataro(m, [-1.7, 0.04, -0.42], [1.7, 0.1, -0.42], [1.7, 0.07, 0.42], [-1.7, 0.01, 0.42], [206, 212, 218], 1);
    m.box(-0.1, 0.1, -0.12, -0.02, 0.3, 0.6, L.planks, [150, 110, 80]);
  });
  // long black pipe across the yard
  {
    const K = [
        [-21.5, -6.0],
        [-20.0, -8.9],
        [-17.8, -11.0],
        [-15.2, -12.0],
        [-12.2, -12.25],
        [-9.2, -12.3],
        [-5.6, -12.35],
      ],
      at = s => {
        const i = Math.min(K.length - 2, Math.floor(s)),
          u = s - i,
          q = j => K[Math.max(0, Math.min(K.length - 1, j))],
          [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
        return [0, 1].map(
          k => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u),
        );
      },
      n = 40;
    for (let i = 0; i < n; i++) {
      const [a, c] = at((i / n) * (K.length - 1)),
        [e, f] = at(((i + 1) / n) * (K.length - 1));
      m.pole([a, 0.005, c], [e, 0.005, f], 0.045, L.flat, [36, 36, 40], 6);
    }
  }
  /* further out: rotavator, a pile of sheets, the stand of a pump */
  m.sub(-31.2, 0, -5.6, 0.5, () => rotavator(m));
  m.sub(-30.1, 0, -7.7, 0.25, () => {
    for (let i = 0; i < 7; i++)
      m.box(-0.85 + (i % 2) * 0.03, 0.85 + (i % 3) * 0.02, i * 0.055, i * 0.055 + 0.045, -0.45, 0.45 + (i % 2) * 0.03, L.concrete, [214, 220, 224]);
    block(m, -0.9, 0.9, -0.5, 0.5, { thin: 1 });
  });
  m.sub(-32.8, 0, -7.6, 0.2, () => {
    for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) m.pole([x * 1.3, 0, z * 1.3], [x * 0.6, 0.95, z * 0.6], 0.03, L.flat, [116, 70, 54], 5);
    m.box(-0.3, 0.42, 0.95, 1.2, -0.17, 0.17, L.metal, [168, 122, 92]);
    m.pole([-0.3, 1.1, 0], [-0.62, 1.08, 0], 0.075, L.flat, [226, 226, 222], 8);
    m.pole([-0.62, 1.1, 0], [-0.72, 0.7, 0], 0.075, L.flat, [226, 226, 222], 8);
    block(m, -0.75, 0.45, -0.35, 0.35, { thin: 1 });
  });
};
T.vado.own = 1;
