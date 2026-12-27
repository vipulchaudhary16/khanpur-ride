// Parts that many buildings are made of: windows, doors, pots, water tanks, stairs, walls, gates, domes, towers, bells.
// l = which wall picture (L in mesher.js), t = its tint. r is a function that gives random numbers, always the same for one house.
import { L, WHITE, pick, dim } from './mesher.js';

/* ---------- colours people paint with ---------- */
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const PAINT = [
  0xf3ead6, 0xf7f3e8, 0xf2dfae, 0xcfe3d2, 0xbcd8e4, 0xf0c9b4, 0xe9d3e0, 0xf4d9a0, 0xdfe6c4, 0xe8e2d4, 0xa9cfd0, 0xf1b98f, 0xf8f6f0, 0xd9e8ee,
].map(hex);
export const BAND = [0x8c3b2a, 0x2f5f86, 0x3c7a5a, 0x9b5a2c, 0x6a3f63, 0xb5472f, 0x36727d, 0x7d6b55].map(hex);
export const DOOR = [0x2e6f8e, 0x3d7d4f, 0x6b4226, 0x7a2f25, 0x2c5c9a, 0x55402f, 0x1f6d69, 0x8a5a2b].map(hex);
export const CLOTH = [0xa8433a, 0x3f6f88, 0xd8b064, 0x76506f, 0xe8e4da, 0x5a8468, 0xc47f98, 0x4a5464, 0xd6d9e2, 0xc9b79a].map(hex);

/* ---------- small parts ---------- */
export const IRON = [58, 58, 62],
  WOOD = [120, 84, 56],
  CEM = [255, 255, 255];
export function windowAt(m, x, y, w, h, z, r, c = {}) {
  // hole edges, dark inside, frame, iron bars, shade slab
  const x0 = x - w / 2,
    x1 = x + w / 2,
    y1 = y + h,
    d = 0.13,
    zi = z - d,
    t = c.wall || [225, 220, 210],
    f = c.col || DOOR[0],
    lit = r() < 0.45 ? [255, 0, 0] : [0, 0, 0];
  m.quad([x0, y, z], [x1, y, z], [x1, y, zi], [x0, y, zi], L.plaster, t, 0.8);
  m.quad([x0, y1, zi], [x1, y1, zi], [x1, y1, z], [x0, y1, z], L.plaster, t, 0.4);
  m.quad([x0, y, z], [x0, y, zi], [x0, y1, zi], [x0, y1, z], L.plaster, t, 0.6);
  m.quad([x1, y, zi], [x1, y, z], [x1, y1, z], [x1, y1, zi], L.plaster, t, 0.6);
  m.quad([x0, y, zi], [x1, y, zi], [x1, y1, zi], [x0, y1, zi], L.glass, lit);
  const b = 0.055;
  m.fine(() => {
    for (const [a, p, q, s] of [
      [x0, x0 + b, y, y1],
      [x1 - b, x1, y, y1],
      [x - b / 2, x + b / 2, y, y1],
      [x0, x1, y, y + b],
      [x0, x1, y1 - b, y1],
    ])
      m.quad([a, q, zi + 0.04], [p, q, zi + 0.04], [p, s, zi + 0.04], [a, s, zi + 0.04], L.flat, f, 0.8);
    const n = Math.round(w / 0.14);
    for (let i = 1; i < n; i++) {
      const g = x0 + (w * i) / n;
      m.quad([g - 0.007, y, z - 0.03], [g + 0.007, y, z - 0.03], [g + 0.007, y1, z - 0.03], [g - 0.007, y1, z - 0.03], L.flat, IRON, 0.9);
    }
    for (const g of [0.33, 0.66])
      m.quad(
        [x0, y + h * g - 0.009, z - 0.028],
        [x1, y + h * g - 0.009, z - 0.028],
        [x1, y + h * g + 0.009, z - 0.028],
        [x0, y + h * g + 0.009, z - 0.028],
        L.flat,
        IRON,
        0.9,
      );
  });
  if (c.shade !== false) m.box(x0 - 0.2, x1 + 0.2, y1 + 0.1, y1 + 0.17, z - 0.02, z + 0.46, L.concrete, c.slab || CEM, { ao0: 0.8 });
}
export function doorAt(m, x, y, w, h, z, r, c = {}) {
  const x0 = x - w / 2,
    x1 = x + w / 2,
    y1 = y + h,
    zi = z - 0.15,
    t = c.wall || [225, 220, 210],
    f = c.col || DOOR[0],
    open = c.open ?? r() < 0.3;
  m.quad([x0, y1, zi], [x1, y1, zi], [x1, y1, z], [x0, y1, z], L.plaster, t, 0.4);
  m.quad([x0, y, z], [x0, y, zi], [x0, y1, zi], [x0, y1, z], L.plaster, t, 0.55);
  m.quad([x1, y, zi], [x1, y, z], [x1, y1, z], [x1, y1, zi], L.plaster, t, 0.55);
  if (open) {
    m.quad([x0, y, zi], [x1, y, zi], [x1, y1, zi], [x0, y1, zi], L.glass, [255, 255, 0], [1, 1, 0.35, 0.35]); // the dark room behind
    m.box(x1 - 0.03, x1 + 0.02, y, y1 - 0.02, z, z + w * 0.48, L.planks, f, { rot: true });
  } else {
    m.quad([x0, y, zi], [x, y, zi], [x, y1, zi], [x0, y1, zi], L.planks, f, [0.6, 0.6, 0.85, 0.85], { rot: true, u: r() });
    m.quad([x, y, zi], [x1, y, zi], [x1, y1, zi], [x, y1, zi], L.planks, f, [0.6, 0.6, 0.85, 0.85], { rot: true, u: r() });
    m.fine(() => {
      for (const s of [-1, 1])
        for (const g of [0.16, 0.56])
          m.box(x + s * w * 0.25 - w * 0.16, x + s * w * 0.25 + w * 0.16, y + h * g, y + h * (g + 0.28), zi, zi + 0.025, L.planks, dim(f, 1.15), {
            skip: 'bu',
            rot: true,
          });
      m.box(x - 0.012, x + 0.012, y, y1, zi, zi + 0.03, L.flat, dim(f, 0.6), { skip: 'bu' });
    });
  }
  const b = 0.07;
  m.fine(() => {
    m.box(x0 - b, x0, y, y1 + b, z - 0.02, z + 0.035, L.planks, dim(f, 0.8), { skip: 'b', rot: true });
    m.box(x1, x1 + b, y, y1 + b, z - 0.02, z + 0.035, L.planks, dim(f, 0.8), { skip: 'b', rot: true });
    m.box(x0, x1, y1, y1 + b, z - 0.02, z + 0.035, L.planks, dim(f, 0.8), { skip: 'b' });
    if (r() < 0.6)
      for (let i = 0; i < 11; i++) {
        const g = x0 + (w * (i + 0.5)) / 11,
          k = y1 + 0.02 - 0.03 * Math.sin((Math.PI * i) / 10);
        m.tri([g - 0.05, k, z + 0.045], [g, k - 0.13, z + 0.045], [g + 0.05, k, z + 0.045], L.flat, i % 3 ? [66, 118, 48] : [232, 142, 28], 0.95);
      }
  }); // toran of leaves and marigolds
}
export const hole = (x, y, w, h) => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h });
export function charpai(m, x, z, ry, up = 0) {
  m.fine(() => {
    m.sub(x, up, z, ry, () => {
      for (const a of [-0.42, 0.42]) for (const b of [-0.9, 0.9]) m.box(a - 0.03, a + 0.03, 0, 0.46, b - 0.03, b + 0.03, L.planks, WOOD, { rot: true });
      for (const a of [-0.42, 0.42]) m.box(a - 0.025, a + 0.025, 0.36, 0.42, -0.9, 0.9, L.planks, WOOD);
      for (const b of [-0.9, 0.9]) m.box(-0.42, 0.42, 0.36, 0.42, b - 0.025, b + 0.025, L.planks, WOOD);
      m.quad([-0.4, 0.4, 0.88], [0.4, 0.4, 0.88], [0.4, 0.4, -0.88], [-0.4, 0.4, -0.88], L.hay, [255, 246, 226], 0.95);
      m.quad([-0.4, 0.38, -0.88], [0.4, 0.38, -0.88], [0.4, 0.38, 0.88], [-0.4, 0.38, 0.88], L.hay, [190, 170, 140], 0.5);
    });
  });
}
export function pots(m, x, z, y, r) {
  m.fine(() => {
    m.box(x - 0.55, x + 0.55, y, y + 0.55, z - 0.22, z + 0.22, L.concrete, CEM);
    for (let i = 0; i < 3; i++) {
      const s = 0.9 + r() * 0.25,
        a = x - 0.36 + i * 0.36,
        c = i === 2 ? [205, 200, 190] : [176, 92, 58];
      m.lathe(
        [
          [0.05 * s, y + 0.55],
          [0.14 * s, y + 0.62],
          [0.17 * s, y + 0.72],
          [0.13 * s, y + 0.84],
          [0.07 * s, y + 0.89],
          [0.09 * s, y + 0.93],
          [0, y + 0.92],
        ],
        a,
        z,
        10,
        L.flat,
        c,
        { ao: h => 0.6 + 0.4 * Math.min((h - y - 0.55) / 0.25, 1) },
      );
    }
  });
}
export function tankOn(m, x, y, z, r) {
  const c = r() < 0.72 ? [34, 34, 37] : [232, 232, 226];
  m.box(x - 0.55, x + 0.55, y, y + 0.22, z - 0.55, z + 0.55, L.brick, CEM);
  m.lathe(
    [
      [0.5, y + 0.22],
      [0.52, y + 0.42],
      [0.5, y + 0.5],
      [0.52, y + 0.62],
      [0.5, y + 0.7],
      [0.52, y + 0.85],
      [0.5, y + 1.05],
      [0.34, y + 1.22],
      [0.2, y + 1.25],
      [0.2, y + 1.31],
      [0, y + 1.32],
    ],
    x,
    z,
    14,
    L.flat,
    c,
    { ao: h => 0.75 + 0.25 * Math.min((h - y) / 0.8, 1) },
  );
}
export function dish(m, x, y, z, ry) {
  m.fine(() => {
    m.sub(x, y, z, ry, () => {
      m.pole([0, 0, 0], [0, 0.55, 0], 0.02, L.flat, [120, 120, 122]);
      const n = 12,
        R = [[], []];
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * 6.2832;
        R[0].push([0, 0.7, 0.02]);
        R[1].push([Math.cos(a) * 0.36, 0.7 + Math.sin(a) * 0.34, 0.12]);
      }
      for (let k = 0; k < n; k++) {
        m.tri(R[0][k], R[1][k], R[1][k + 1], L.flat, [205, 205, 205], 0.9);
        m.tri(R[0][k], R[1][k + 1], R[1][k], L.flat, [170, 170, 172], 0.8);
      }
      m.pole([0, 0.42, 0.1], [0, 0.62, 0.48], 0.01, L.flat, [90, 90, 92], 4);
    });
  });
}
export function stairs(m, x, z0, dir, h, w, n, t) {
  for (let i = 0; i < n; i++) {
    const a = z0 + dir * i * 0.27,
      b = a + dir * 0.27,
      y = (h * (i + 1)) / n;
    m.box(x - w / 2, x + w / 2, Math.max(0, y - 0.55), y, Math.min(a, b), Math.max(a, b), L.concrete, t, { skip: 'u' });
  }
}
export function parapet(m, x0, x1, z0, z1, y, h, t, cap, r) {
  const e = 0.11,
    k = r() < 0.45;
  for (const [a, b, c, d] of [
    [x0, x1, z1 - e, z1],
    [x0, x1, z0, z0 + e],
    [x0, x0 + e, z0 + e, z1 - e],
    [x1 - e, x1, z0 + e, z1 - e],
  ]) {
    m.box(a, b, y, y + h, c, d, L.plaster, t, { ao0: 0.85, u: r() });
    m.box(a - 0.03, b + 0.03, y + h, y + h + 0.05, c - 0.03, d + 0.03, L.plaster, cap, { ao0: 0.8 });
  }
  if (k)
    m.fine(() => {
      const n = Math.floor((x1 - x0) / 0.62);
      for (let i = 0; i < n; i++) {
        const a = x0 + ((x1 - x0) * (i + 0.5)) / n;
        m.box(a - 0.2, a + 0.2, y + h * 0.22, y + h * 0.78, z1, z1 + 0.02, L.plaster, i % 2 ? cap : dim(t, 0.82), { skip: 'bu' });
      }
    });
}
export function clothes(m, a, b, y, r) {
  m.fine(() => {
    m.pole([a[0], 0, a[1]], [a[0], y, a[1]], 0.025, L.planks, WOOD);
    m.pole([b[0], 0, b[1]], [b[0], y, b[1]], 0.025, L.planks, WOOD);
    m.pole([a[0], y, a[1]], [b[0], y, b[1]], 0.006, L.flat, [210, 210, 205], 3);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.12 + r() * 0.2) / n,
        g = f + 0.09 + r() * 0.07,
        h = 0.5 + r() * 0.75,
        c = pick(r, CLOTH),
        N = 4,
        L_ = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        ox = (b[1] - a[1]) / L_,
        oz = -(b[0] - a[0]) / L_,
        p = (t, k, y1) => [a[0] + (b[0] - a[0]) * t + ox * k, y1, a[1] + (b[1] - a[1]) * t + oz * k];
      for (let j = 0; j < N; j++) {
        // a few folds
        const u = f + ((g - f) * j) / N,
          v = f + ((g - f) * (j + 1)) / N,
          k0 = j % 2 ? 0.02 : 0,
          k1 = j % 2 ? 0 : 0.02,
          t = dim(c, j % 2 ? 0.92 : 1),
          A = p(u, k0, y - h),
          B = p(v, k1, y - h),
          C = p(v, 0, y),
          D = p(u, 0, y);
        m.quad(A, B, C, D, L.flat, t, [0.8, 0.85, 1, 1]);
        m.quad(B, A, D, C, L.flat, t, [0.8, 0.75, 0.9, 0.9]);
      }
    }
  });
}
export function hayStack(m, x, z, s) {
  m.lathe(
    [
      [1.25 * s, 0],
      [1.38 * s, 0.5 * s],
      [1.3 * s, 1.1 * s],
      [1.0 * s, 1.75 * s],
      [0.55 * s, 2.3 * s],
      [0.12 * s, 2.65 * s],
      [0, 2.68 * s],
    ],
    x,
    z,
    14,
    L.hay,
    [255, 248, 226],
    { ao: h => 0.6 + 0.4 * Math.min(h / 0.9, 1), ribs: [7, 0.05] },
  );
}
export function chhana(m, x, z, s, ry) {
  m.sub(x, 0, z, ry, () => {
    const w = 1.5 * s,
      d = 0.75 * s,
      h = 1.15 * s,
      k = 0.32;
    m.quad([-w, 0, d], [w, 0, d], [w - k, h, d * 0.35], [-w + k, h, d * 0.35], L.chhana, WHITE, [0.6, 0.6, 1, 1]);
    m.quad([w, 0, -d], [-w, 0, -d], [-w + k, h, -d * 0.35], [w - k, h, -d * 0.35], L.chhana, WHITE, [0.6, 0.6, 1, 1]);
    m.quad([w, 0, d], [w, 0, -d], [w - k, h, -d * 0.35], [w - k, h, d * 0.35], L.chhana, WHITE, [0.6, 0.6, 1, 1]);
    m.quad([-w, 0, -d], [-w, 0, d], [-w + k, h, d * 0.35], [-w + k, h, -d * 0.35], L.chhana, WHITE, [0.6, 0.6, 1, 1]);
    m.quad([-w + k, h, d * 0.35], [w - k, h, d * 0.35], [w - k, h, -d * 0.35], [-w + k, h, -d * 0.35], L.chhana, WHITE, 1);
  });
}
export function wallRun(m, x0, z0, x1, z1, h, l, t, o = {}) {
  const n = Math.hypot(x1 - x0, z1 - z0),
    ry = Math.atan2(-(z1 - z0), x1 - x0);
  m.sub(x0, 0, z0, ry, () => {
    m.wall(0, n, 0, h, 0.09, l, t, [], { s: o.s });
    m.sub(n, 0, 0, Math.PI, () => m.wall(0, n, 0, h, 0.09, l, t, [], { s: o.s }));
    m.quad([0, 0, -0.09], [0, 0, 0.09], [0, h, 0.09], [0, h, -0.09], l, t, 0.8);
    m.quad([n, 0, 0.09], [n, 0, -0.09], [n, h, -0.09], [n, h, 0.09], l, t, 0.8);
    m.box(-0.03, n + 0.03, h, h + 0.05, -0.13, 0.13, o.cl ?? L.concrete, o.cap || CEM);
  });
}
export function gatePosts(m, x, z, w, h, t, cap, col) {
  for (const s of [-1, 1]) {
    const a = x + s * (w / 2 + 0.2);
    m.box(a - 0.2, a + 0.2, 0, h, z - 0.2, z + 0.2, L.plaster, t, { ao0: 0.65 });
    m.box(a - 0.26, a + 0.26, h, h + 0.1, z - 0.26, z + 0.26, L.plaster, cap);
    m.lathe(
      [
        [0.0, h + 0.1],
        [0.13, h + 0.16],
        [0.15, h + 0.24],
        [0.1, h + 0.34],
        [0, h + 0.4],
      ],
      a,
      z,
      8,
      L.plaster,
      cap,
    );
  }
  for (const s of [-1, 1])
    m.sub(x + (s * w) / 2, 0, z, s * 0.9, () => {
      const q = -s,
        a = Math.min(0, (q * w) / 2),
        b = Math.max(0, (q * w) / 2),
        n = 7;
      m.box(a, b, 0.12, 0.17, -0.02, 0.02, L.flat, col);
      m.box(a, b, h * 0.8, h * 0.8 + 0.05, -0.02, 0.02, L.flat, col);
      m.box(a, b, 0.17, h * 0.42, -0.008, 0.008, L.metal, col);
      for (let i = 0; i <= n; i++) {
        const g = a + ((b - a) * i) / n;
        m.box(g - 0.012, g + 0.012, 0.1, h * 0.84, -0.012, 0.012, L.flat, col, { skip: 'u' });
      }
    });
}
// two shut leaves of sheet iron between posts, along a stretch of wall
export function metalGate(m, n, h, t) {
  for (const x of [0, n]) m.box(x - 0.17, x + 0.17, 0, h + 0.25, -0.17, 0.17, L.plaster, [214, 196, 184], { ao0: 0.65 });
  for (const [a, b] of [
    [0.2, n / 2 - 0.03],
    [n / 2 + 0.03, n - 0.2],
  ]) {
    m.box(a, b, 0.12, h, -0.015, 0.015, L.metal, t, { ao0: 0.7 });
    for (const s of [-1, 1]) {
      for (const y of [0.12, h * 0.52, h - 0.05])
        m.box(
          a,
          b,
          y,
          y + 0.06,
          s * 0.015 - 0.015,
          s * 0.015 + 0.015,
          L.flat,
          t.map(v => v * 0.6),
        );
      for (const x of [a, (a + b) / 2, b - 0.05])
        m.box(
          x,
          x + 0.05,
          0.12,
          h,
          s * 0.015 - 0.015,
          s * 0.015 + 0.015,
          L.flat,
          t.map(v => v * 0.6),
        );
    }
  }
}
export const pillar = (m, x, z, y0, y1, t, cap, r) => {
  if (r) {
    m.box(x - 0.17, x + 0.17, y0, y0 + 0.28, z - 0.17, z + 0.17, L.plaster, cap);
    m.lathe(
      [
        [0.12, y0 + 0.28],
        [0.115, y0 + 1],
        [0.105, y1 - 0.24],
        [0.15, y1 - 0.16],
        [0.16, y1 - 0.1],
      ],
      x,
      z,
      10,
      L.plaster,
      t,
    );
    m.box(x - 0.18, x + 0.18, y1 - 0.1, y1, z - 0.18, z + 0.18, L.plaster, cap);
  } else {
    m.box(x - 0.14, x + 0.14, y0, y1, z - 0.14, z + 0.14, L.plaster, t);
    m.box(x - 0.18, x + 0.18, y0, y0 + 0.3, z - 0.18, z + 0.18, L.plaster, cap);
    m.box(x - 0.18, x + 0.18, y1 - 0.14, y1, z - 0.18, z + 0.18, L.plaster, cap);
  }
};

/* ---------- landmarks ---------- */
export const SAFFRON = [236, 138, 42],
  CREAM = [250, 243, 226],
  RED = [176, 44, 34],
  GOLD = [226, 172, 60];
export const kalash = (m, x, z, y, s) =>
  m.lathe(
    [
      [0.05 * s, y],
      [0.16 * s, y + 0.06 * s],
      [0.07 * s, y + 0.14 * s],
      [0.2 * s, y + 0.26 * s],
      [0.24 * s, y + 0.4 * s],
      [0.14 * s, y + 0.56 * s],
      [0.07 * s, y + 0.62 * s],
      [0.1 * s, y + 0.68 * s],
      [0.03 * s, y + 0.86 * s],
      [0, y + 1.0 * s],
    ],
    x,
    z,
    12,
    L.flat,
    GOLD,
  );
export const dome = (m, x, z, y, R, h, l, t, o) =>
  m.lathe(
    Array.from({ length: 9 }, (_, i) => {
      const a = ((i / 8) * Math.PI) / 2;
      return [R * Math.cos(a) * (1 + 0.05 * Math.sin(a * 2)), y + h * Math.sin(a)];
    }),
    x,
    z,
    20,
    l,
    t,
    o,
  );
// carved temple tower: square with stepped corners, curving in towards the top
export const tower = (m, x0, zs, s0, y0, Hh, base, stripe, rib, slim) => {
  const Q = 13,
    ring = k => {
      const q = s0 * (slim ? 1 - 0.34 * k - 0.32 * Math.pow(k, 4) : 1 - 0.1 * k - 0.72 * Math.pow(k, 2.3)),
        o = [];
      for (let e = 0; e < 4; e++)
        for (const [a, c] of [
          [-1, 0.8],
          [-0.62, 0.8],
          [-0.62, 0.92],
          [-0.3, 0.92],
          [-0.3, 1.03],
          [0.3, 1.03],
          [0.3, 0.92],
          [0.62, 0.92],
          [0.62, 0.8],
        ]) {
          const x = a * 0.8 * q,
            z = c * q,
            g = (e * Math.PI) / 2;
          o.push([x * Math.cos(g) + z * Math.sin(g), -x * Math.sin(g) + z * Math.cos(g)]);
        }
      return o;
    };
  let A = ring(0);
  for (let i = 0; i < Q; i++) {
    const k = (i + 1) / Q,
      B = ring(k),
      ya = y0 + (Hh * i) / Q,
      yb = y0 + (Hh * (i + 1)) / Q,
      st = i % 3 === 2;
    for (let j = 0; j < A.length; j++) {
      const n = (j + 1) % A.length;
      m.quad(
        [x0 + A[j][0], ya, zs + A[j][1]],
        [x0 + A[n][0], ya, zs + A[n][1]],
        [x0 + B[n][0], yb, zs + B[n][1]],
        [x0 + B[j][0], yb, zs + B[j][1]],
        L.plaster,
        st ? stripe : j % 9 === 4 ? rib : base,
        [0.78, 0.78, 0.98, 0.98],
      );
    }
    A = B;
  }
};
// roller shutter in a frame
export const shutter = (m, x0, x1, y0, y1, z, t) => {
  m.quad([x0, y0, z - 0.1], [x1, y0, z - 0.1], [x1, y1, z - 0.1], [x0, y1, z - 0.1], L.shutter, t, [0.75, 0.75, 0.9, 0.9]);
  for (const x of [x0, x1]) m.box(x - 0.04, x + 0.04, y0, y1, z - 0.1, z + 0.02, L.flat, dim(t, 0.7));
  m.box(x0, x1, y1 - 0.02, y1 + 0.2, z - 0.1, z + 0.04, L.metal, dim(t, 0.85));
};
// upright bars with rails, for fences and railings
export const pickets = (m, x0, x1, y0, y1, z, t, gap = 0.13, half = 0.022) => {
  const n = Math.max(1, Math.round((x1 - x0) / gap));
  for (let i = 0; i <= n; i++) m.box(x0 + ((x1 - x0) * i) / n - half, x0 + ((x1 - x0) * i) / n + half, y0, y1, z - 0.012, z + 0.012, L.flat, t, { skip: 'bu' });
};
// roof with two slopes; the ridge runs along the front. e = eave height, k = ridge height
export const gable = (m, w, d, e, k, l, t, o = 0.35) => {
  const y = e - ((k - e) * o) / d;
  m.quad([-w - o, y, d + o], [w + o, y, d + o], [w + o, k, 0], [-w - o, k, 0], l, t, 1, { rot: l === L.tin });
  m.quad([w + o, y, -d - o], [-w - o, y, -d - o], [-w - o, k, 0], [w + o, k, 0], l, t, 1, { rot: l === L.tin });
  m.quad([w + o, y - 0.05, d + o], [-w - o, y - 0.05, d + o], [-w - o, k - 0.05, 0], [w + o, k - 0.05, 0], L.planks, WOOD, 0.5);
  m.quad([-w - o, y - 0.05, -d - o], [w + o, y - 0.05, -d - o], [w + o, k - 0.05, 0], [-w - o, k - 0.05, 0], L.planks, WOOD, 0.5);
  m.box(-w - o, w + o, y - 0.13, y - 0.02, d + o - 0.03, d + o, L.planks, WOOD);
  m.box(-w - o, w + o, k - 0.03, k + 0.07, -0.12, 0.12, l === L.tin ? L.tin : L.tile, dim(t, 0.9));
};
// overhead water tank with a winding stair beside it: y = height of the foot of the bowl, R = its radius,
// B, Y = paint, cols = number of posts under it (0 = one round shaft)
export const overhead = (m, { y, R, B, Y, cols }) => {
  if (cols) {
    // ring of posts tied together by beams, and the pipe up the middle
    const q = R * 0.72,
      n = Math.round(y / 3.9);
    for (let i = 0; i < cols; i++) {
      const a = (i / cols) * 6.2832 + 0.2,
        c = ((i + 1) / cols) * 6.2832 + 0.2;
      m.pole([Math.sin(a) * q, 0, Math.cos(a) * q], [Math.sin(a) * q, y + 0.6, Math.cos(a) * q], 0.24, L.concrete, [236, 230, 220], 8);
      for (let j = 0; j <= n; j++) {
        const h = j ? (y * j) / n : 0.25;
        m.pole([Math.sin(a) * q, h, Math.cos(a) * q], [Math.sin(c) * q, h, Math.cos(c) * q], j ? 0.2 : 0.3, L.concrete, [226, 220, 210], 4);
      }
    }
    m.pole([0, 0, 0], [0, y + 0.8, 0], 0.16, L.flat, [70, 104, 140], 8);
    m.pole([0.45, 0, 0.2], [0.45, y + 0.8, 0.2], 0.1, L.flat, [70, 104, 140], 6);
    m.lathe(
      [
        [R * 0.72 + 0.35, y + 0.2],
        [R * 0.72 + 0.35, y + 0.75],
        [R * 0.6, y + 0.8],
      ],
      0,
      0,
      28,
      L.plaster,
      B,
      { ao: () => 0.8 },
    );
  } else
    m.lathe(
      [
        [1.9, 0],
        [1.9, 0.5],
        [1.35, 0.6],
        [1.35, y - 0.2],
      ],
      0,
      0,
      20,
      L.plaster,
      B,
      { ao: h => 0.7 + 0.28 * Math.min(h / 2, 1) },
    );
  if (!cols) m.box(-0.5, 0.5, 5.2, 6.6, 1.3, 1.38, L.flat, [236, 240, 244], { skip: 'b' });
  m.lathe(
    [
      ...(cols
        ? [
            [0.6, y + 0.15],
            [R * 0.7, y + 0.6],
          ]
        : [
            [1.35, y - 0.4],
            [1.6, y],
          ]),
      [R - 0.15, y + (cols ? 1.7 : 3)],
      [R, y + (cols ? 1.8 : 3.1)],
      [R, y + 3.7],
      [R - 0.15, y + 3.75],
      [0, y + 4.1],
    ],
    0,
    0,
    28,
    L.plaster,
    [B, Y, Y, cols ? Y : B, cols ? Y : B, [236, 236, 228], [236, 236, 228]],
    { ao: h => (h < y + 1 ? 0.7 : 0.96) },
  );
  // stair on its own post, in front of the bowl; a short bridge leads from its last step to the roof
  const top = y + 3.75,
    N = Math.round(top / 0.2),
    turn = 0.36,
    D = R + 1.186,
    P = [D * 0.4613, D * 0.8872],
    way = Math.atan2(P[0], P[1]), // from the middle of the tank to the stair
    ry = way + Math.PI - N * turn;
  for (let i = 0; i < 24; i++) {
    const a = way + ((i + 1.2) / 24) * 6.2832,
      c = way + ((i + 2.2) / 24) * 6.2832,
      p = (g, h) => [Math.sin(g) * (R - 0.1), y + 3.7 + h, Math.cos(g) * (R - 0.1)];
    m.pole(p(a, 0), p(a, 1.0), 0.025, L.flat, B, 4);
    if (i < 21) for (const h of [0.5, 1.0]) m.pole(p(a, h), p(c, h), 0.022, L.flat, B, 4);
  }
  m.sub(P[0], 0, P[1], ry, () => {
    m.pole([0, 0, 0], [0, top + 1.1, 0], 0.13, L.flat, B, 8);
    const at = (i, q, u = 0) => [Math.sin(i * turn) * q, (i * top) / N + u, Math.cos(i * turn) * q];
    for (let i = 1; i <= N; i++) {
      const [x, h, z] = at(i, 0.58);
      m.sub(x, h, z, i * turn, () => m.box(-0.19, 0.19, -0.05, 0, -0.48, 0.48, L.flat, B));
      if (i < N - 1) m.pole(at(i, 1.06, 0.95), at(i + 1, 1.06, 0.95), 0.025, L.flat, B, 4);
      if (i % 2 === 0 && i < N) m.pole(at(i, 1.06), at(i, 1.06, 0.95), 0.018, L.flat, B, 4);
    }
  });
  const o = [Math.sin(way), Math.cos(way)],
    n = [o[1], -o[0]],
    at = (r, q, h) => [o[0] * r + n[0] * q, h, o[1] * r + n[1] * q];
  for (const h of [0.34, 0.69, 0.95]) m.pole(at(D, 0, h * y), at(cols ? R * 0.7 : 1.32, 0, h * y), 0.06, L.flat, B, 5);
  m.sub(0, 0, 0, way, () => {
    m.box(-0.5, 0.5, top - 0.07, top - 0.005, R - 0.45, D - 0.5, L.flat, B);
    for (const e of [-0.5, 0.5]) {
      for (const h of [0.5, 1.0]) m.pole([e, top + h, R - 0.25], [e, top + h, D - 0.95], 0.022, L.flat, B, 4);
      for (const z of [R - 0.25, D - 0.95]) m.pole([e, top, z], [e, top + 1.0, z], 0.022, L.flat, B, 4);
    }
  });
  // a hatch and the pipe on the roof
  m.box(-1.5, -0.8, top + 0.1, top + 0.42, -1.6, -0.9, L.flat, [150, 160, 168]);
  m.pole([1.6, top - 0.1, -2.6], [1.6, top + 0.9, -2.6], 0.07, L.flat, B, 7);
  {
    const [x, , z] = m.w(...at(D, 0, 0)),
      [X, , Z] = m.w(0, 0, 0);
    FEET.tank = { x, z, X, Z, y: m.y, top, N, turn, ry: m.ry + ry, D, R: R - 0.5 };
  }
};
// one leaf of a gate made of upright bars with points on top, from 0 to n along x; low = sheet iron up to this height
export const barLeaf = (m, n, h, c, low = 0) => {
  const N = Math.max(3, Math.round(n / 0.135)),
    k = c.map(v => v * 0.82);
  for (const x of [0.03, n - 0.03]) m.box(x - 0.03, x + 0.03, 0.08, h, -0.025, 0.025, L.flat, c);
  for (const y of [0.1, h * 0.5, h - 0.2]) m.box(0, n, y, y + 0.05, -0.022, 0.022, L.flat, k);
  if (low) m.box(0.04, n - 0.04, 0.12, low, -0.008, 0.008, L.metal, c);
  for (let i = 1; i < N; i++) {
    const x = (i * n) / N;
    m.box(x - 0.012, x + 0.012, low || 0.12, h - 0.02, -0.012, 0.012, L.flat, c, { skip: 'tu' });
    m.fine(() => {
      for (const s of [0, Math.PI]) m.sub(x, h - 0.02, 0, s, () => m.tri([-0.028, 0, 0], [0.028, 0, 0], [0, 0.11, 0], L.flat, c));
    });
  }
};
export const sack = (m, x, z, s, t) =>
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
/* ---------- small temples: plinth with a railing, open porch, tower ---------- */
// what people on foot can use: floors {y at the back edge .. y at the front edge, ceiling}, walls only they meet, bells, the tank's stair
export const FEET = {};
export const newFeet = () => Object.assign(FEET, { floors: [], walls: [], bells: [], tank: null });
export const place = (m, x0, x1, z0, z1) => {
  const [x, , z] = m.w((x0 + x1) / 2, 0, (z0 + z1) / 2);
  return { x, z, c: m.c, s: m.s, w: (x1 - x0) / 2, d: (z1 - z0) / 2 };
};
export const floor = (m, x0, x1, z0, z1, yb, yf = yb, top) =>
    FEET.floors.push({ ...place(m, x0, x1, z0, z1), yb: m.y + yb, yf: m.y + yf, top: top ? m.y + top : 0 }),
  // o.thin: the camera looks past it
  stop = (m, x0, x1, z0, z1, o = {}) => FEET.walls.push({ ...place(m, x0, x1, z0, z1), foot: 1, ...o }),
  bell = (m, x, y, z, low, s = 1) => {
    // hangs from y, its mouth at the height `low`
    const p = m.w(x, y, z);
    FEET.bells.push({ x: p[0], y: p[1], z: p[2], ry: m.ry, len: y - low, s });
  };
// a room with a door in its front wall, instead of a solid block; half = half the door's width
export function shrineRoom(m, s0, y, y1, zs, half, high, l, t, inner, o = {}) {
  const k = 0.2,
    zb = zs - s0,
    zf = zs + s0,
    a = { ao0: 0.7 },
    A = [0.72, 0.72, 0.62, 0.62],
    X = s0 - k,
    face = (a, b, c, d, w = inner) => m.quad(a, b, c, d, L.plaster, w, A);
  m.box(-s0, -X, y, y1, zb, zf, l, t, { ...a, skip: 'r' });
  m.box(X, s0, y, y1, zb, zf, l, t, { ...a, skip: 'l' });
  m.box(-X, X, y, y1, zb, zb + k, l, t, { ...a, skip: 'flr' });
  for (const s of [-1, 1]) {
    const [p, q] = s < 0 ? [-X, -half] : [half, X];
    m.box(p, q, y, y1, zf - k, zf, l, t, { ...a, skip: 'b' });
    face([q, y, zf - k], [p, y, zf - k], [p, y1, zf - k], [q, y1, zf - k]);
    stop(m, p - (s < 0 ? k : 0), q + (s > 0 ? k : 0), zf - k, zf);
    stop(m, s < 0 ? -s0 : X, s < 0 ? -X : s0, zb, zf);
  }
  m.box(-half, half, high, y1, zf - k, zf, l, t, { ...a, skip: 'lrt' });
  face([-X, y, zf], [-X, y, zb], [-X, y1, zb], [-X, y1, zf]);
  face([X, y, zb], [X, y, zf], [X, y1, zf], [X, y1, zb]);
  face([-X, y, zb + k], [X, y, zb + k], [X, y1, zb + k], [-X, y1, zb + k]);
  m.quad([-X, y1 - 0.12, zb], [X, y1 - 0.12, zb], [X, y1 - 0.12, zf], [-X, y1 - 0.12, zf], L.plaster, inner, 0.4);
  m.quad([-X, y + 0.015, zf], [X, y + 0.015, zf], [X, y + 0.015, zb], [-X, y + 0.015, zb], L.floor, o.floor || [226, 214, 200], 0.6);
  stop(m, -s0, s0, zb, zb + k);
}
const MARI = [
  [250, 158, 24],
  [252, 206, 40],
  [214, 60, 36],
];
// a string of marigolds from a to b, sagging by h
export const mala = (m, a, b, h, n, r = 0.04) =>
  m.fine(() => {
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        [x, y, z] = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * t - (j === 1 ? h * 4 * t * (1 - t) : 0));
      m.box(x - r, x + r, y - r, y + r, z - r, z + r, L.flat, MARI[i % 4 ? 0 : 1 + ((i / 4) % 2)]);
    }
  });
export const diya = (m, x, y, z) => {
  m.lathe(
    [
      [0.03, y],
      [0.075, y + 0.03],
      [0.06, y + 0.035],
    ],
    x,
    z,
    8,
    L.flat,
    [176, 96, 52],
  );
  m.lathe(
    [
      [0.012, y + 0.035],
      [0.022, y + 0.065],
      [0, y + 0.125],
    ],
    x,
    z,
    6,
    L.lamp,
    [255, 196, 84],
  );
};
// inside the shrine, all of it a plain guess: a red cloth that glows in the evening, flowers, lamps, and the god as villages often show them
export function sanctum(m, kind, y, zb, X, top) {
  const W = Math.min(X * 0.82, 1.5),
    z = zb + 0.75,
    h = 0.62;
  m.quad([-W, y + h, zb + 0.03], [W, y + h, zb + 0.03], [W, top - 0.35, zb + 0.03], [-W, top - 0.35, zb + 0.03], L.lamp, [70, 15, 12], 0.8);
  mala(m, [-W, top - 0.38, zb + 0.08], [0, top - 0.38, zb + 0.08], 0.2, 16);
  mala(m, [0, top - 0.38, zb + 0.08], [W, top - 0.38, zb + 0.08], 0.2, 16);
  if (kind === 'shiv') {
    // the ling on its base in the middle of the floor, a trident behind it
    const K = [52, 50, 54],
      c = zb + X * 0.95;
    m.lathe(
      [
        [0.52, y],
        [0.56, y + 0.08],
        [0.4, y + 0.16],
        [0.4, y + 0.22],
        [0.58, y + 0.3],
        [0.58, y + 0.38],
        [0.3, y + 0.35],
      ],
      0,
      c,
      22,
      L.flat,
      K,
    );
    m.box(-0.12, 0.12, y + 0.28, y + 0.37, c - 0.95, c - 0.45, L.flat, K);
    m.lathe(
      [
        [0.2, y + 0.33],
        [0.2, y + 0.66],
        [0.17, y + 0.76],
        [0.09, y + 0.83],
        [0, y + 0.85],
      ],
      0,
      c,
      16,
      L.flat,
      [40, 38, 42],
    );
    for (const q of [-0.03, 0, 0.03]) m.box(-0.1, 0.1, y + 0.6 + q, y + 0.612 + q, c + 0.188, c + 0.204, L.flat, [236, 232, 220]);
    m.pole([0.34, y, zb + 0.28], [0.34, y + 1.7, zb + 0.28], 0.016, L.flat, [196, 170, 110], 5);
    for (const q of [-1, 1]) {
      m.pole([0.34, y + 1.42, zb + 0.28], [0.34 + q * 0.12, y + 1.5, zb + 0.28], 0.014, L.flat, [196, 170, 110], 4);
      m.pole([0.34 + q * 0.12, y + 1.5, zb + 0.28], [0.34 + q * 0.1, y + 1.74, zb + 0.28], 0.013, L.flat, [196, 170, 110], 4);
    }
    // the pot that drips water
    m.pole([0, top - 0.14, c], [0, y + 1.75, c], 0.008, L.flat, [120, 96, 50], 4);
    m.lathe(
      [
        [0.02, y + 1.42],
        [0.13, y + 1.52],
        [0.15, y + 1.64],
        [0.09, y + 1.75],
        [0.11, y + 1.79],
      ],
      0,
      c,
      12,
      L.flat,
      [206, 124, 62],
    );
    for (const q of [-0.8, 0.8]) diya(m, q, y + 0.02, c + 0.2);
    stop(m, -0.58, 0.58, c - 0.9, c + 0.58);
    return;
  }
  m.box(-W, W, y, y + h, zb, z + 0.4, L.floor, [240, 226, 210], { ao0: 0.5, ao1: 0.75, at: 0.7 });
  m.box(-W * 0.9, W * 0.9, y + h, y + h + 0.02, zb + 0.2, z + 0.34, L.flat, [206, 40, 40], { ao0: 0.7 });
  const b = y + h + 0.02;
  if (kind === 'hanuman') {
    // a standing stone covered in vermilion, with silver eyes
    const O = [232, 92, 34];
    m.lathe(
      [
        [0.34, b],
        [0.37, b + 0.3],
        [0.3, b + 0.62],
        [0.22, b + 0.72],
        [0.25, b + 0.88],
        [0.2, b + 1.04],
        [0.08, b + 1.16],
        [0, b + 1.18],
      ],
      0,
      z - 0.2,
      16,
      L.flat,
      O,
    );
    for (const q of [-0.085, 0.085]) m.box(q - 0.045, q + 0.045, b + 0.88, b + 0.93, z + 0.01, z + 0.05, L.flat, [246, 246, 240]);
    for (const q of [-0.085, 0.085]) m.box(q - 0.014, q + 0.014, b + 0.89, b + 0.92, z + 0.05, z + 0.056, L.flat, [20, 16, 16]);
    m.box(-0.02, 0.02, b + 0.96, b + 1.06, z - 0.02, z + 0.02, L.flat, [250, 214, 90]);
    m.pole([0.52, b, z - 0.1], [0.52, b + 0.85, z - 0.1], 0.022, L.flat, GOLD, 6);
    m.lathe(
      [
        [0.03, b + 0.78],
        [0.13, b + 0.86],
        [0.14, b + 0.98],
        [0.04, b + 1.08],
        [0, b + 1.14],
      ],
      0.52,
      z - 0.1,
      10,
      L.flat,
      GOLD,
    );
  } else if (kind === 'naklang') {
    // a silver parasol over a pair of wooden sandals on a cushion
    m.box(-0.42, 0.42, b, b + 0.16, z - 0.42, z + 0.18, L.flat, [226, 128, 36], { ao0: 0.7 });
    for (const q of [-0.12, 0.12]) {
      m.box(q - 0.055, q + 0.055, b + 0.17, b + 0.2, z - 0.28, z + 0.04, L.flat, [120, 72, 40]);
      m.pole([q, b + 0.2, z - 0.04], [q, b + 0.27, z - 0.04], 0.012, L.flat, GOLD, 5);
    }
    m.pole([0, b, zb + 0.22], [0, b + 1.5, zb + 0.22], 0.018, L.flat, [200, 200, 206], 5);
    m.lathe(
      [
        [0.5, b + 1.38],
        [0.36, b + 1.54],
        [0.12, b + 1.64],
        [0, b + 1.72],
      ],
      0,
      z - 0.2,
      16,
      L.flat,
      [214, 214, 220],
    );
  } else {
    // the Mother: a trident wrapped in a red and gold cloth, under a crown
    m.lathe(
      [
        [0.42, b],
        [0.34, b + 0.4],
        [0.2, b + 0.78],
        [0.13, b + 0.86],
      ],
      0,
      z - 0.18,
      14,
      L.flat,
      [
        [230, 176, 56],
        [204, 32, 42],
        [204, 32, 42],
        [230, 176, 56],
      ],
    );
    m.lathe(
      [
        [0.12, b + 0.84],
        [0.13, b + 0.98],
        [0.1, b + 1.08],
      ],
      0,
      z - 0.18,
      12,
      L.flat,
      [70, 44, 36],
    );
    m.lathe(
      [
        [0.15, b + 1.06],
        [0.17, b + 1.2],
        [0.07, b + 1.3],
        [0, b + 1.4],
      ],
      0,
      z - 0.18,
      10,
      L.flat,
      GOLD,
    );
    for (const q of [-0.045, 0.045]) m.box(q - 0.024, q + 0.024, b + 0.96, b + 0.985, z - 0.06, z - 0.045, L.flat, [246, 246, 240]);
    for (const q of [-0.5, 0.5]) {
      m.pole([q, b, z - 0.25], [q, b + 1.15, z - 0.25], 0.013, L.flat, GOLD, 5);
      for (const e of [-1, 0, 1]) m.pole([q + e * 0.07, b + 0.98, z - 0.25], [q + e * 0.085, b + (e ? 1.2 : 1.27), z - 0.25], 0.01, L.flat, GOLD, 4);
      m.pole([q - 0.07, b + 0.98, z - 0.25], [q + 0.07, b + 0.98, z - 0.25], 0.01, L.flat, GOLD, 4);
    }
  }
  mala(m, [-0.34, b + 0.72, z + 0.1], [0.34, b + 0.72, z + 0.1], kind === 'naklang' ? 0.1 : 0.34, 14, 0.035);
  for (const q of [-W * 0.72, W * 0.72]) diya(m, q, b, z + 0.12);
  stop(m, -W, W, zb, z + 0.4);
}
export const STONE = [
  { a: [236, 186, 160], b: [214, 156, 130], c: [246, 206, 184] }, // pink sandstone
  { a: [250, 240, 220], b: [206, 74, 48], c: [252, 226, 188] }, // cream and red
  { a: [252, 246, 236], b: [226, 120, 40], c: [250, 222, 160] }, // white and saffron
  { a: [248, 238, 228], b: [222, 160, 132], c: [250, 224, 206] }, // white with pink stone
  { a: [232, 194, 152], b: [204, 160, 118], c: [242, 212, 176] }, // tan sandstone
];
// leaves of a shrub or a climber, loose triangles in a ball R wide and h high round x, y, z (y: the middle)
export const leaves = (m, r, { x = 0, y = 0, z = 0, R = 1, h = 1, n = 100, big = 0.3, tones }) => {
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283,
      e = (r() * 2 - 1) * 1.5,
      k = 0.55 + Math.sqrt(r()) * 0.5,
      X = x + Math.cos(a) * Math.cos(e) * R * k,
      Y = y + Math.sin(e) * h * 0.5 * k,
      Z = z + Math.sin(a) * Math.cos(e) * R * k,
      s = big * (0.7 + r() * 0.6),
      b = r() * 6.283,
      A = [X - Math.cos(b) * s, Y - s * 0.4, Z - Math.sin(b) * s],
      B = [X + Math.cos(b) * s, Y - s * 0.3, Z + Math.sin(b) * s],
      C = [X + (r() - 0.5) * s, Y + s * 0.8, Z + (r() - 0.5) * s],
      t = dim(pick(r, tones), 0.8 + r() * 0.3),
      o = 0.72 + 0.28 * Math.sin(e);
    m.tri(A, B, C, L.flat, t, o);
    m.tri(A, C, B, L.flat, dim(t, 0.86), o);
  }
};
// a cloth pennant on a pole
export const pennant = (m, x, z, y0, y1, c, n = 1.1) => {
  m.pole([x, y0, z], [x, y1, z], 0.03, L.flat, [150, 146, 140], 5);
  const a = [x, y1 - 0.04, z],
    e = [x, y1 - 0.75, z],
    f = [x + n, y1 - 0.62, z + 0.12];
  m.tri(e, f, a, L.flat, c);
  m.tri(a, f, e, L.flat, c, 0.8);
};
export const spearRail = (m, y, x0, z0, x1, z1) => {
  const n = Math.hypot(x1 - x0, z1 - z0),
    N = Math.max(1, Math.round(n / 2)),
    K = [44, 42, 44];
  m.sub(x0, y, z0, Math.atan2(-(z1 - z0), x1 - x0), () => {
    for (const q of [0.12, 0.84]) m.box(0, n, q, q + 0.04, -0.02, 0.02, L.flat, K);
    for (let i = 0; i <= N; i++) m.box((i * n) / N - 0.035, (i * n) / N + 0.035, 0, 1.1, -0.035, 0.035, L.flat, K);
    m.fine(() => {
      for (let x = 0.16; x < n; x += 0.16) m.box(x - 0.009, x + 0.009, 0.05, 1.02, -0.009, 0.009, L.flat, K, { skip: 'tu' });
    });
  });
};
