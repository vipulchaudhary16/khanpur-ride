// What stands in the yards of the Naklang and the Shiv temple (gate, verandahs, paved court, little shrine, well, tank), the school's
// eight-sided classrooms, and the tube well in the fields. Where they stand and how big they are is by eye from above;
// colours, pillars and everything inside are guesses. Axes as in build.js: x = along the front, y = up, z = towards the front.
import { L } from '../js/mesher.js';
import { T } from '../js/buildings.js';
import { hole, windowAt, doorAt, pots, floor, stop, wallRun, kalash, dome } from '../js/parts.js';
import { stambh } from './farm.js';

const CREAM = [255, 240, 214],
  WHITE = [250, 246, 238],
  SAFFRON = [236, 138, 42],
  RED = [176, 52, 38],
  PINK = [238, 186, 166],
  CEM = [206, 202, 194],
  IRON = [92, 86, 82],
  WOOD = [120, 80, 52];
const dim = (c, k) => c.map(v => Math.min(255, v * k)),
  // a block that stops everyone
  block = (m, x0, x1, z0, z1, o = {}) => stop(m, x0, x1, z0, z1, { foot: 0, ...o });

/* ---------- the gate of the Naklang temple ---------- */
T.kaman = (m, b, r, S) => {
  const X = b.w / 2 - 0.36,
    top = 4.0;
  for (const s of [-1, 1]) {
    const x = s * X;
    m.box(x - 0.36, x + 0.36, 0, top, -0.36, 0.36, L.plaster, CREAM, { ao0: 0.6 });
    m.box(x - 0.44, x + 0.44, 0, 0.55, -0.44, 0.44, L.plaster, RED, { ao0: 0.6 });
    m.box(x - 0.44, x + 0.44, top - 0.14, top + 0.06, -0.44, 0.44, L.plaster, SAFFRON);
    for (const e of [0, Math.PI])
      m.sub(x, 0, 0, e, () => {
        // a tall niche with a lamp drawn in it
        m.box(-0.2, 0.2, 1.1, 2.7, 0.36, 0.385, L.plaster, SAFFRON, { skip: 'b' });
        m.box(-0.14, 0.14, 1.16, 2.64, 0.385, 0.395, L.plaster, WHITE, { skip: 'b' });
        m.box(-0.02, 0.02, 1.4, 1.95, 0.395, 0.405, L.flat, [196, 150, 60], { skip: 'b' });
        m.box(-0.09, 0.09, 1.95, 2.02, 0.395, 0.41, L.flat, [196, 150, 60], { skip: 'b' });
        m.box(-0.025, 0.025, 2.03, 2.16, 0.395, 0.405, L.flat, [230, 110, 30], { skip: 'b' });
      });
    // leaf of iron bars, folded back along the wall inside
    m.sub(s * (X - 0.38), 0.05, -0.2, s > 0 ? Math.PI / 2 + 0.1 : Math.PI / 2 - 0.1, () => {
      const l = 2.5,
        G = [196, 96, 44];
      for (const y of [0.1, 0.95, 1.9]) m.box(0, l, y, y + 0.05, -0.02, 0.02, L.flat, dim(G, 0.8));
      m.box(0.03, l - 0.03, 0.14, 0.92, -0.006, 0.006, L.metal, G);
      for (let i = 0; i <= 16; i++) m.box((i * l) / 16 - 0.013, (i * l) / 16 + 0.013, 0.95, 2.1, -0.013, 0.013, L.flat, G, { skip: 'u' });
    });
    block(m, x - 0.36, x + 0.36, -0.36, 0.36);
    block(m, s * (X - 0.38) - 0.12, s * (X - 0.38) + 0.12, -2.7, -0.3, { thin: 1 });
  }
  const w = X + 0.5;
  m.box(-w, w, top + 0.06, top + 1.0, -0.28, 0.28, L.plaster, CREAM);
  m.box(-w - 0.14, w + 0.14, top + 1.0, top + 1.16, -0.38, 0.38, L.plaster, SAFFRON);
  m.box(-w, w, top + 0.06, top + 0.14, -0.31, 0.31, L.plaster, RED);
  for (const x of [-X, 0, X]) {
    dome(m, x, 0, top + 1.16, x ? 0.34 : 0.5, x ? 0.42 : 0.62, L.plaster, x ? CREAM : SAFFRON, { ribs: [12, 0.04] });
    kalash(m, x, 0, top + (x ? 1.55 : 1.75), x ? 0.55 : 0.75);
  }
  S(b.sg || 'naklang', 0, top + 0.57, 0.3, 4.7, 0.69, m);
  // strings of paper flags between the posts
  m.fine(() => {
    for (let i = 0; i < 16; i++) {
      const t = (i + 0.5) / 16,
        x = -X + 0.4 + t * (2 * X - 0.8),
        y = top - 0.05 - 0.35 * Math.sin(Math.PI * t);
      m.tri([x - 0.09, y, 0.1], [x + 0.09, y, 0.1], [x, y - 0.22, 0.1], L.flat, [SAFFRON, WHITE, [40, 120, 80], [210, 50, 60]][i % 4]);
      m.tri([x + 0.09, y, 0.1], [x - 0.09, y, 0.1], [x, y - 0.22, 0.1], L.flat, [SAFFRON, WHITE, [40, 120, 80], [210, 50, 60]][i % 4]);
    }
  });
};

/* ---------- verandah: a long open hall where people sit; c = 0 tin roof on cement posts (Shiv temple), 1 flat white roof ---------- */
T.varando = (m, b, r) => {
  const w = b.w / 2,
    d = b.d / 2,
    P = 0.42,
    h = P + 2.9,
    flat = b.c === 1,
    W = flat ? WHITE : [250, 232, 222],
    A = flat ? SAFFRON : PINK,
    n = Math.max(3, Math.round(b.w / 2.75));
  m.box(-w, w, 0, P, -d, d, L.plaster, dim(A, 0.92), { ao0: 0.6, lt: L.floor, tt: [236, 230, 220] });
  m.box(-w, w, 0, P / 2, d, d + 0.36, L.floor, [226, 218, 206], { ao0: 0.7 });
  // back wall with small barred windows, short side walls
  const H_ = [],
    k = Math.max(2, Math.round(b.w / 4.6));
  for (let i = 0; i < k; i++) H_.push(-w + ((i + 0.5) * b.w) / k);
  const q = H_.map(x => hole(x, P + 1.15, 0.95, 1.0));
  m.wall(-w, w, P, h, -d + 0.2, L.plaster, W, q);
  q.forEach(o => windowAt(m, (o.x0 + o.x1) / 2, o.y0, 0.95, 1.0, -d + 0.2, r, { wall: W, col: dim(A, 0.7), shade: false }));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.plaster, dim(W, 0.95)));
  for (const s of [-1, 1]) {
    m.box(Math.min(s * w, s * (w - 0.18)), Math.max(s * w, s * (w - 0.18)), P, h, -d, d * 0.1, L.plaster, W, { ao0: 0.75 });
    m.box(Math.min(s * w, s * (w - 0.18)), Math.max(s * w, s * (w - 0.18)), P, P + 0.75, d * 0.1, d - 0.32, L.plaster, W, { ao0: 0.75, tt: A });
  }
  m.box(-w + 0.18, w - 0.18, P, P + 0.8, -d + 0.2, -d + 0.215, L.plaster, A, { skip: 'btu' }); // painted lower part
  for (let i = 0; i <= n; i++) {
    const x = -w + 0.2 + ((b.w - 0.4) * i) / n;
    if (flat) stambh(m, x, d - 0.24, P, h - 0.3, CREAM, [246, 186, 120]);
    else {
      m.box(x - 0.12, x + 0.12, P, h - 0.5, d - 0.36, d - 0.12, L.plaster, W, { ao0: 0.65, skip: 'u' });
      m.box(x - 0.15, x + 0.15, P, P + 0.5, d - 0.39, d - 0.09, L.plaster, A, { ao0: 0.65 });
      m.box(x - 0.16, x + 0.16, h - 0.62, h - 0.5, d - 0.4, d - 0.08, L.plaster, A);
    }
    stop(m, x - 0.15, x + 0.15, d - 0.39, d - 0.09, { thin: 1 });
  }
  if (flat) {
    m.box(-w, w, h - 0.3, h, d - 0.38, d - 0.1, L.plaster, W);
    m.box(-w - 0.35, w + 0.35, h, h + 0.14, -d - 0.25, d + 0.6, L.concrete, [244, 240, 232], { ao0: 0.7 });
    for (const [x0, x1, z0, z1] of [
      [-w - 0.1, w + 0.1, d + 0.1, d + 0.22],
      [-w - 0.1, w + 0.1, -d - 0.05, -d + 0.07],
      [-w - 0.1, -w + 0.02, -d, d + 0.2],
      [w - 0.02, w + 0.1, -d, d + 0.2],
    ])
      m.box(x0, x1, h + 0.14, h + 0.72, z0, z1, L.plaster, W);
    m.box(-w - 0.16, w + 0.16, h + 0.72, h + 0.8, d + 0.04, d + 0.28, L.plaster, SAFFRON);
    m.box(-w - 0.1, w + 0.1, h + 0.2, h + 0.3, d + 0.22, d + 0.235, L.plaster, RED, { skip: 'b' });
  } else {
    // corrugated sheets falling to the front, on iron pipes
    const y0 = h - 0.42,
      y1 = h + 0.42;
    m.box(-w, w, h - 0.5, h - 0.4, d - 0.3, d - 0.18, L.flat, IRON);
    m.quad([-w - 0.4, y0, d + 0.75], [w + 0.4, y0, d + 0.75], [w + 0.4, y1, -d - 0.3], [-w - 0.4, y1, -d - 0.3], L.tin, [240, 240, 238], 1);
    m.quad(
      [w + 0.4, y0 - 0.03, d + 0.75],
      [-w - 0.4, y0 - 0.03, d + 0.75],
      [-w - 0.4, y1 - 0.03, -d - 0.3],
      [w + 0.4, y1 - 0.03, -d - 0.3],
      L.tin,
      [176, 176, 174],
      0.55,
    );
    for (const s of [-1, 1]) {
      const a = [s * w, h - 0.02, -d],
        c = [s * w, h - 0.44, d],
        e = [s * w, h + 0.36, -d];
      s > 0 ? m.tri(c, a, e, L.plaster, W) : m.tri(a, c, e, L.plaster, W);
    }
    for (let i = 0; i <= n; i++) {
      const x = -w + 0.2 + ((b.w - 0.4) * i) / n;
      m.pole([x, h - 0.45, d + 0.65], [x, h + 0.33, -d + 0.1], 0.035, L.flat, IRON, 5);
    }
  }
  // inside: mats, pictures of the gods in frames, a fan or two, tube light, drinking water, a chest for gifts
  const M = [
    [176, 52, 48],
    [44, 84, 128],
    [190, 140, 60],
    [70, 110, 84],
  ];
  for (let i = 0; i < Math.floor(b.w / 4.4); i++) {
    const x = -w + 1.6 + i * 4.2;
    m.quad([x, P + 0.012, d - 0.7], [x + 2.9, P + 0.012, d - 0.7], [x + 2.9, P + 0.012, -d + 1.0], [x, P + 0.012, -d + 1.0], L.flat, dim(M[i % 4], 0.8), 0.85);
    m.fine(() => {
      for (let j = 0; j < 4; j++)
        m.quad(
          [x + 0.1, P + 0.016, d - 0.9 - j * 0.62],
          [x + 2.8, P + 0.016, d - 0.9 - j * 0.62],
          [x + 2.8, P + 0.016, d - 1.02 - j * 0.62],
          [x + 0.1, P + 0.016, d - 1.02 - j * 0.62],
          L.flat,
          dim(M[(i + 2) % 4], 1.15),
          0.85,
        );
    });
  }
  m.fine(() => {
    for (let i = 0; i + 1 < k; i++) {
      const x = (H_[i] + H_[i + 1]) / 2;
      m.box(x - 0.3, x + 0.3, P + 1.45, P + 2.2, -d + 0.2, -d + 0.23, L.flat, [120, 76, 40], { skip: 'b' });
      m.box(
        x - 0.25,
        x + 0.25,
        P + 1.5,
        P + 2.15,
        -d + 0.23,
        -d + 0.24,
        L.flat,
        [
          [214, 120, 50],
          [70, 110, 160],
          [200, 70, 80],
        ][i % 3],
        { skip: 'b' },
      );
      m.lathe(
        [
          [0, P + 1.98],
          [0.1, P + 1.9],
          [0.12, P + 1.8],
          [0.05, P + 1.7],
          [0.16, P + 1.6],
          [0.18, P + 1.52],
        ],
        x,
        -d + 0.24,
        8,
        L.flat,
        [240, 206, 150],
      );
      m.box(x - 0.34, x + 0.34, P + 1.38, P + 1.42, -d + 0.23, -d + 0.27, L.flat, [240, 150, 40]);
    }
    for (const x of [-w / 2, w / 2]) {
      const y = h - (flat ? 0.45 : 0.35);
      m.pole([x, h, 0], [x, y, 0], 0.014, L.flat, WHITE, 4);
      m.lathe(
        [
          [0, y - 0.1],
          [0.11, y - 0.06],
          [0.11, y + 0.02],
          [0, y + 0.05],
        ],
        x,
        0,
        10,
        L.flat,
        [238, 234, 226],
      );
      for (let i = 0; i < 3; i++) m.sub(x, y - 0.03, 0, i * 2.094 + x, () => m.box(0.1, 0.62, -0.006, 0.006, -0.06, 0.06, L.flat, [226, 222, 214]));
    }
  });
  m.box(-0.6, 0.6, h - 0.62, h - 0.57, -d + 0.21, -d + 0.26, L.lamp, [255, 242, 220]);
  m.box(w - 1.5, w - 0.4, P, P + 0.62, -d + 0.25, -d + 0.75, L.plaster, W, { ao0: 0.7, tt: A });
  m.sub(0, P + 0.62, 0, 0, () => {
    pots(m, w - 1.15, -d + 0.5, 0, r);
    pots(m, w - 0.72, -d + 0.5, 0, r);
  });
  m.box(-w + 0.5, -w + 1.0, P, P + 0.6, -d + 0.3, -d + 0.66, L.metal, [178, 44, 38], { ao0: 0.7 });
  // shoes left on the step
  m.fine(() => {
    for (let i = 0; i < 5; i++) {
      const x = -w * 0.5 + i * 0.5 + r() * 0.3,
        z = d + 0.12 + r() * 0.1;
      for (const s of [0, 0.12])
        m.box(
          x + s,
          x + s + 0.09,
          P / 2,
          P / 2 + 0.05,
          z,
          z + 0.22,
          L.flat,
          [
            [60, 44, 36],
            [120, 60, 40],
            [40, 50, 80],
          ][i % 3],
        );
    }
  });
  floor(m, -w, w, -d, d, P, P, h - 0.05);
  floor(m, -w, w, d, d + 0.5, P, 0);
  block(m, -w, w, -d, -d + 0.2);
  for (const s of [-1, 1]) block(m, s < 0 ? -w : w - 0.18, s < 0 ? -w + 0.18 : w, -d, d - 0.32);
  stop(m, -w, w, -d, d, { foot: 0, ride: 1 });
};

/* ---------- the paved court of the Shiv temple, with its low wall ---------- */
T.angan = (m, b, r) => {
  const w = b.w / 2,
    d = b.d / 2,
    y = 0.1;
  m.box(-w, w, -0.15, y, -d, d, L.concrete, [216, 204, 190], { lt: L.pavers, tt: [250, 236, 222], ao0: 0.8 });
  m.fine(() => {
    // a border of darker stone, and the path to the steps
    for (const [x0, x1, z0, z1] of [
      [-w + 0.25, w - 0.25, d - 0.55, d - 0.25],
      [-w + 0.25, w - 0.25, -d + 0.25, -d + 0.55],
      [-w + 0.25, -w + 0.55, -d + 0.55, d - 0.55],
      [w - 0.55, w - 0.25, -d + 0.55, d - 0.55],
    ])
      m.quad([x0, y + 0.006, z1], [x1, y + 0.006, z1], [x1, y + 0.006, z0], [x0, y + 0.006, z0], L.floor, [206, 150, 130]);
  });
  const o = { cap: PINK, cl: L.plaster },
    c = [252, 240, 230];
  for (const [x0, z0, x1, z1] of [
    [-w, d, -w, -d],
    [-w, -d, w, -d],
    [w, -d, w, -d + 1.4],
    [w - 1.0, d, w, d],
    [w, d, w, d - 1.2],
  ]) {
    wallRun(m, x0, z0, x1, z1, 0.95, L.plaster, c, o);
    block(m, Math.min(x0, x1) - 0.1, Math.max(x0, x1) + 0.1, Math.min(z0, z1) - 0.1, Math.max(z0, z1) + 0.1);
  }
  wallRun(m, -w, d, -w + 0.85, d, 0.95, L.plaster, c, o);
  wallRun(m, -0.95, d, 2.4, d, 0.95, L.plaster, c, o);
  block(m, -w, -w + 0.85, d - 0.1, d + 0.1);
  block(m, -0.95, 2.4, d - 0.1, d + 0.1);
  for (const x of [2.55, w - 1.15]) {
    // two posts at the way in
    m.box(x - 0.17, x + 0.17, 0, 1.5, d - 0.17, d + 0.17, L.plaster, PINK, { ao0: 0.6 });
    m.box(x - 0.22, x + 0.22, 1.5, 1.6, d - 0.22, d + 0.22, L.plaster, WHITE);
    m.lathe(
      [
        [0.13, 1.6],
        [0.16, 1.7],
        [0.1, 1.82],
        [0, 1.88],
      ],
      x,
      d,
      10,
      L.plaster,
      WHITE,
    );
    block(m, x - 0.17, x + 0.17, d - 0.17, d + 0.17);
  }
  // the bed of the tree, and holy basil on its little stand
  const tx = -5.6,
    tz = 6.6;
  m.lathe(
    [
      [1.5, y],
      [1.5, y + 0.45],
      [1.28, y + 0.45],
      [1.28, y + 0.3],
      [0, y + 0.34],
    ],
    tx,
    tz,
    18,
    L.plaster,
    [250, 226, 210],
    { ao0: 0.7 },
  );
  m.lathe(
    [
      [1.27, y + 0.31],
      [0, y + 0.35],
    ],
    tx,
    tz,
    18,
    L.soil,
    [214, 180, 150],
  );
  block(m, tx - 1.3, tx + 1.3, tz - 1.3, tz + 1.3, { thin: 1 });
  const bx = 5.6,
    bz = 4.6;
  m.box(bx - 0.42, bx + 0.42, y, y + 0.2, bz - 0.42, bz + 0.42, L.plaster, WHITE, { ao0: 0.7 });
  m.box(bx - 0.27, bx + 0.27, y + 0.2, y + 0.95, bz - 0.27, bz + 0.27, L.plaster, PINK);
  m.box(bx - 0.34, bx + 0.34, y + 0.95, y + 1.05, bz - 0.34, bz + 0.34, L.plaster, WHITE);
  m.box(bx - 0.11, bx + 0.11, y + 0.42, y + 0.7, bz + 0.27, bz + 0.29, L.flat, SAFFRON, { skip: 'b' });
  m.lathe(
    [
      [0.08, y + 1.05],
      [0.17, y + 1.18],
      [0.2, y + 1.34],
      [0.13, y + 1.5],
      [0, y + 1.58],
    ],
    bx,
    bz,
    9,
    L.flat,
    [52, 78, 42],
    { ao0: 0.6 },
  );
  for (let i = 0; i < 60; i++) {
    const a = r() * 6.28,
      k = r(),
      g = 0.24 * Math.sin(0.5 + k * 2.4) * (0.75 + r() * 0.35),
      h = y + 1.06 + k * 0.46,
      s = 0.05;
    m.tri(
      [bx + Math.cos(a) * g - s, h, bz + Math.sin(a) * g],
      [bx + Math.cos(a) * g + s, h + 0.02, bz + Math.sin(a) * g],
      [bx + Math.cos(a) * g, h + 0.13, bz + Math.sin(a) * g + 0.03],
      L.flat,
      [74, 104 + r() * 30, 58],
    );
    m.tri(
      [bx + Math.cos(a) * g + s, h, bz + Math.sin(a) * g],
      [bx + Math.cos(a) * g - s, h + 0.02, bz + Math.sin(a) * g],
      [bx + Math.cos(a) * g, h + 0.13, bz + Math.sin(a) * g - 0.03],
      L.flat,
      [64, 94 + r() * 30, 50],
    );
  }
  block(m, bx - 0.42, bx + 0.42, bz - 0.42, bz + 0.42);
  floor(m, -w, w, -d, d, y);
};

/* ---------- small things of the yards ---------- */
T.deri = (m, b) => {
  // a little white shrine, one step up
  const W = WHITE;
  m.box(-1.2, 1.2, 0, 0.3, -1.2, 1.2, L.plaster, [232, 214, 196], { ao0: 0.6 });
  for (const s of [-1, 1]) m.box(s * 0.8 - 0.12, s * 0.8 + 0.12, 0.3, 1.9, -0.9, 0.9, L.plaster, W, { ao0: 0.7 });
  m.box(-0.8, 0.8, 0.3, 1.9, -0.9, -0.76, L.plaster, W);
  m.box(-0.68, 0.68, 1.55, 1.9, 0.72, 0.9, L.plaster, W);
  m.box(-0.5, 0.5, 0.3, 0.6, -0.76, -0.2, L.plaster, [236, 200, 170]);
  m.lathe(
    [
      [0, 1.22],
      [0.12, 1.18],
      [0.17, 1.0],
      [0.24, 0.8],
      [0.26, 0.6],
    ],
    0,
    -0.48,
    10,
    L.flat,
    [214, 74, 30],
  ); // the stone, red with sindoor
  m.box(-1.08, 1.08, 1.9, 2.05, -1.08, 1.08, L.plaster, SAFFRON);
  dome(m, 0, 0, 2.05, 0.86, 1.05, L.plaster, W, { ribs: [12, 0.03] });
  kalash(m, 0, 0, 3.05, 0.6);
  block(m, -1.2, 1.2, -1.2, 1.2);
};
T.kundi = (m, b) => {
  // open cement water tank with a tap
  const w = b.w / 2,
    d = b.d / 2,
    C = [226, 218, 206];
  for (const [x0, x1, z0, z1] of [
    [-w, w, d - 0.14, d],
    [-w, w, -d, -d + 0.14],
    [-w, -w + 0.14, -d, d],
    [w - 0.14, w, -d, d],
  ])
    m.box(x0, x1, 0, 1.05, z0, z1, L.concrete, C, { ao0: 0.55 });
  m.quad([-w, 0.86, d], [w, 0.86, d], [w, 0.86, -d], [-w, 0.86, -d], L.glass, [38, 56, 58]);
  m.pole([0.5, 0.35, d], [0.5, 0.35, d + 0.16], 0.022, L.flat, [180, 150, 80], 5);
  m.pole([0.5, 0.36, d + 0.15], [0.5, 0.27, d + 0.17], 0.018, L.flat, [180, 150, 80], 5);
  m.box(0.1, 0.9, 0, 0.09, d, d + 0.6, L.concrete, [150, 146, 138]);
  m.sub(0.5, 0.09, d + 0.34, 0, () =>
    m.lathe(
      [
        [0.13, 0],
        [0.17, 0.26],
        [0.15, 0.27],
        [0.12, 0.03],
      ],
      0,
      0,
      10,
      L.metal,
      [190, 196, 200],
    ),
  );
  block(m, -w, w, -d, d);
};
T.kuvo = m => {
  // round well with a pulley between two posts
  m.lathe(
    [
      [1.5, 0],
      [1.5, 0.85],
      [1.62, 0.87],
      [1.62, 0.97],
      [1.18, 0.97],
      [1.18, 0.05],
    ],
    0,
    0,
    22,
    L.concrete,
    [226, 214, 198],
    { ao0: 0.55 },
  );
  m.lathe(
    [
      [1.18, 0.06],
      [0, 0.06],
    ],
    0,
    0,
    22,
    L.flat,
    [16, 20, 20],
  );
  for (const s of [-1, 1]) m.box(s * 1.36 - 0.11, s * 1.36 + 0.11, 0.97, 2.5, -0.11, 0.11, L.plaster, WHITE);
  m.pole([-1.36, 2.42, 0], [1.36, 2.42, 0], 0.045, L.flat, IRON, 6);
  m.sub(0, 2.3, 0, Math.PI / 2, () => m.sub(0, 0, 0, 0, () => m.pole([0, 0, -0.04], [0, 0, 0.04], 0.16, L.flat, [70, 60, 54], 12)));
  m.pole([0, 2.2, 0.15], [0, 1.15, 0.3], 0.012, L.flat, [196, 170, 120], 4);
  m.sub(0.9, 0.97, 0.95, 0, () =>
    m.lathe(
      [
        [0.11, 0],
        [0.15, 0.24],
        [0.13, 0.25],
        [0.1, 0.02],
      ],
      0,
      0,
      10,
      L.metal,
      [180, 186, 190],
    ),
  );
  block(m, -1.5, 1.5, -1.5, 1.5, { thin: 1 });
};

/* ---------- a classroom of the primary school: eight sides, white, with a low pointed roof ---------- */
T.athkon = (m, b, r) => {
  const R = b.w / 2 - 0.35,
    a = R * Math.tan(Math.PI / 8),
    h = 3.1,
    W = [252, 248, 240],
    Bl = [120, 160, 186],
    P = [246, 206, 196];
  for (let i = 0; i < 8; i++)
    m.sub(0, 0, 0, (i * Math.PI) / 4, () => {
      const door = i === 0,
        q = i % 2 || door ? [hole(0, door ? 0.3 : 1.15, door ? 1.05 : 1.3, door ? 2.1 : 1.25)] : [];
      m.wall(-a, a, 0, h, R, L.plaster, W, q, { eave: 0.4 });
      if (door) doorAt(m, 0, 0.3, 1.05, 2.1, R, r, { wall: W, col: Bl, open: false });
      else if (q.length) windowAt(m, 0, 1.15, 1.3, 1.25, R, r, { wall: W, col: Bl, shade: false });
      m.box(-a, a, 0, 0.75, R, R + 0.02, L.plaster, P, { skip: 'btu' });
      const e = R + 0.45,
        k = e * Math.tan(Math.PI / 8),
        top = h + 1.35;
      m.quad([-k, h - 0.02, e], [k, h - 0.02, e], [0.32, top, 0.77], [-0.32, top, 0.77], L.concrete, W);
      m.quad([k, h - 0.02, e], [-k, h - 0.02, e], [-a, h, R], [a, h, R], L.plaster, [210, 204, 196], 0.6);
      m.box(-k, k, h - 0.04, h + 0.06, e - 0.03, e + 0.03, L.plaster, Bl);
    });
  m.lathe(
    [
      [0.84, h + 1.3],
      [0.9, h + 1.4],
      [0.5, h + 1.62],
      [0, h + 1.72],
    ],
    0,
    0,
    8,
    L.concrete,
    W,
  );
  m.box(-0.8, 0.8, 0, 0.3, R, R + 0.8, L.concrete, CEM, { ao0: 0.7 });
  for (const t of [0, Math.PI / 4]) (m.sub(0, 0, 0, t, () => block(m, -R, R, -a, a)), m.sub(0, 0, 0, t + Math.PI / 2, () => block(m, -R, R, -a, a)));
};

/* ---------- the tube well: pump room, iron pipe, tank. The water itself is made in khet.js ---------- */
export const BOR = { pipe: [1.5, 1.42, 5.55], tank: [0.05, 3.15, 5.3, 8.1], level: 0.8, out: [1.5, 8.1] };
T.bor = (m, b, r) => {
  const w = b.w / 2,
    d = b.d / 2,
    h = 2.45,
    W = [240, 206, 188],
    C = [206, 200, 190];
  m.wall(-w, w, 0, h, d, L.oldplaster, W, [hole(-0.5, 0.1, 0.95, 1.85)], { eave: 0.4 });
  doorAt(m, -0.5, 0.1, 0.95, 1.85, d, r, { wall: W, col: [92, 118, 126], open: false });
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.wall(-d, d, 0, h, 0, L.brick, [255, 226, 212]));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.brick, [255, 226, 212]));
  m.box(-w - 0.3, w + 0.3, h, h + 0.12, -d - 0.25, d + 0.45, L.concrete, [214, 206, 196], { ao0: 0.6 });
  // switch box and meter, a bulb over the door
  m.box(0.55, 1.05, 1.15, 1.75, d, d + 0.16, L.metal, [150, 156, 160]);
  m.box(0.68, 0.76, 1.4, 1.48, d + 0.16, d + 0.18, L.flat, [40, 150, 70]);
  m.box(0.84, 0.92, 1.4, 1.48, d + 0.16, d + 0.18, L.flat, [200, 40, 36]);
  m.box(-0.56, -0.44, 2.12, 2.24, d + 0.05, d + 0.15, L.lamp, [255, 236, 200]);
  m.pole([0.8, 1.15, d + 0.06], [0.8, 0, d + 0.06], 0.02, L.flat, [40, 40, 42], 4);
  m.pole([0.8, 0.03, d + 0.06], [1.5, 0.03, 3.1], 0.02, L.flat, [40, 40, 42], 4);
  // the pipe comes up out of the ground, bends over and ends above the tank
  const [px, py, pz] = BOR.pipe,
    I = [104, 116, 128];
  m.lathe(
    [
      [0.2, 0],
      [0.2, 0.1],
      [0.13, 0.1],
      [0.13, 0.35],
    ],
    px,
    3.0,
    12,
    L.flat,
    [120, 74, 52],
  );
  const R0 = 0.32,
    pts = [
      [px, 0, 3.0],
      [px, py - R0, 3.0],
    ];
  for (let i = 1; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    pts.push([px, py - R0 + Math.sin(a) * R0, 3.0 + R0 - Math.cos(a) * R0]);
  }
  pts.push([px, py, pz]);
  for (let i = 0; i + 1 < pts.length; i++) m.pole(pts[i], pts[i + 1], 0.09, L.flat, I, 10);
  for (const z of [3.6, pz - 0.1]) m.pole([px, py, z - 0.03], [px, py, z + 0.03], 0.15, L.flat, [80, 90, 100], 12);
  m.pole([px, py - 0.02, pz - 0.2], [px, py - 0.02, pz + 0.002], 0.078, L.flat, [30, 34, 38], 10);
  m.pole([px, 0.7, 3.0], [px + 0.3, 0.7, 3.0], 0.03, L.flat, I, 5); // valve with a red wheel
  m.pole([px + 0.28, 0.7, 3.0], [px + 0.32, 0.7, 3.0], 0.13, L.flat, [186, 40, 34], 12);
  m.box(px - 0.12, px + 0.12, 0, py - 0.09, pz - 1.0, pz - 0.8, L.brick, [230, 210, 200]);
  // the tank
  const [x0, x1, z0, z1] = BOR.tank,
    t = 0.17,
    H = 1.0;
  m.box(x0, x1, 0, H, z0, z0 + t, L.concrete, C, { ao0: 0.55 });
  m.box(x0, x0 + t, 0, H, z0 + t, z1 - t, L.concrete, C, { ao0: 0.55 });
  m.box(x1 - t, x1, 0, H, z0 + t, z1 - t, L.concrete, C, { ao0: 0.55 });
  const [ox] = BOR.out;
  m.box(x0, ox - 0.24, 0, H, z1 - t, z1, L.concrete, C, { ao0: 0.55 });
  m.box(ox + 0.24, x1, 0, H, z1 - t, z1, L.concrete, C, { ao0: 0.55 });
  m.box(ox - 0.24, ox + 0.24, 0, BOR.level - 0.05, z1 - t, z1, L.concrete, [150, 156, 140], { ao0: 0.55 });
  m.box(x0 + t, x1 - t, 0, 0.12, z0 + t, z1 - t, L.concrete, [120, 126, 112]);
  for (const s of [-1, 1]) m.box(ox + s * 0.24 - 0.05, ox + s * 0.24 + 0.05, BOR.level - 0.12, BOR.level + 0.14, z1, z1 + 0.3, L.concrete, C);
  m.box(ox - 0.24, ox + 0.24, BOR.level - 0.12, BOR.level - 0.05, z1, z1 + 0.3, L.concrete, [150, 156, 140]);
  m.box(x0 - 1.1, x0, 0, 0.14, z0 + 0.4, z1 - 0.5, L.concrete, [186, 180, 170]); // slab for washing
  m.sub(x0 - 0.5, 0.14, z0 + 1.0, 0, () =>
    m.lathe(
      [
        [0.14, 0],
        [0.19, 0.3],
        [0.17, 0.31],
        [0.13, 0.03],
      ],
      0,
      0,
      12,
      L.metal,
      [60, 110, 170],
    ),
  );
  block(m, -w, w, -d, d);
  block(m, x0, x1, z0, z1);
  block(m, px - 0.18, px + 0.18, 2.8, z0, { thin: 1 });
};
for (const k of ['kaman', 'varando', 'angan', 'deri', 'kundi', 'kuvo', 'athkon', 'bor']) T[k].own = 1; // they set their own blocks
