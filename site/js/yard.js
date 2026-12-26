// What stands about in the yards and streets: walls, hedges and gates round the houses, charpoys, haystacks, cattle
// corners, handcarts, heaps. Where they stand comes from village.json (for Bhabhar worked out in map/bhabhar/yards.py).
import { THREE, H, b64, patch } from './core.js';
import { L, WHITE, rng, pick, dim } from './mesher.js';
import { WOOD, CLOTH, IRON, clothes, gatePosts, tankOn, hayStack, chhana, wallRun, pickets } from './parts.js';
import { tyre, pileOfSacks, rack, crates, hang, bench as plank, stool, BRIGHT, SILK, FOOD, VEG } from './street.js';

/* ---------- unpacking ---------- */
const FENCE = { MUD: 0, THORN: 1, BRICK: 2, BLOCK: 3, PLASTER: 4 },
  MUDS = [
    [255, 246, 232],
    [240, 226, 208],
    [255, 240, 220],
    [228, 212, 196],
  ],
  LIME = [
    [244, 236, 218],
    [236, 214, 178],
    [214, 230, 226],
    [244, 214, 190],
    [226, 234, 208],
    [250, 226, 158],
    [214, 220, 236],
  ],
  GATE = [
    [60, 104, 140],
    [70, 120, 86],
    [150, 64, 48],
    [96, 100, 108],
    [44, 96, 104],
    [140, 96, 56],
  ];
// every stretch of wall as { k, h, c, p: [[x, y] …] }
export function fences(data) {
  const f = data.fences;
  if (!f) return [];
  const u = k => b64(f[k], Uint8Array),
    K = u('k'),
    Hh = u('h'),
    C = u('c'),
    M = u('m'),
    O = b64(f.o, Int32Array),
    P = b64(f.p, Int16Array),
    out = [];
  for (let i = 0, j = 0; i < f.n; i++) {
    let x = O[i * 2],
      y = O[i * 2 + 1];
    const p = [[x / 100, y / 100]];
    for (let n = 1; n < M[i]; n++, j++) p.push([(x += P[j * 2]) / 100, (y += P[j * 2 + 1]) / 100]);
    out.push({ k: K[i], h: Hh[i] / 50, c: C[i], p });
  }
  return out;
}
// the same in pieces short enough to follow the ground
const pieces = (f, max) => {
  const o = [];
  for (let i = 0; i + 1 < f.p.length; i++) {
    const [ax, ay] = f.p[i],
      [bx, by] = f.p[i + 1],
      l = Math.hypot(bx - ax, by - ay),
      n = Math.max(1, Math.round(l / max));
    for (let j = 0; j < n; j++) o.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n, ax + ((bx - ax) * (j + 1)) / n, ay + ((by - ay) * (j + 1)) / n]);
  }
  return o;
};
export function things(data) {
  const t = data.things;
  if (!t) return [];
  const K = b64(t.t, Uint8Array),
    Q = b64(t.q, Uint8Array),
    R = b64(t.r, Uint8Array),
    P = b64(t.p, Int32Array);
  return Array.from(K, (k, i) => ({ k: t.kinds[k], q: Q[i], r: (R[i] / 256) * 2 * Math.PI, x: P[i * 2] / 100, y: P[i * 2 + 1] / 100, i }));
}

/* ---------- walls and hedges ---------- */
// a flat picture of dry thorny branches, drawn here once
const branches = () => {
  const c = document.createElement('canvas'),
    w = (c.width = 512),
    h = (c.height = 256),
    x = c.getContext('2d'),
    r = rng(41);
  x.lineCap = 'round';
  const grow = (X, Y, a, l, t, col) => {
    const n = Math.max(3, Math.round(l / 13));
    for (let i = 0; i < n; i++) {
      a += (r() - 0.5) * 0.6;
      const A = X + (Math.cos(a) * l) / n,
        B = Y + (Math.sin(a) * l) / n;
      for (const o of [-w, 0, w]) {
        x.lineWidth = t * (1 - (0.6 * i) / n);
        x.strokeStyle = col;
        x.beginPath();
        x.moveTo(X + o, Y);
        x.lineTo(A + o, B);
        x.stroke();
        if (t > 2 && i % 2) {
          // the thorns stand in pairs
          x.lineWidth = 1.5;
          for (const s of [-1, 1]) {
            x.beginPath();
            x.moveTo(A + o, B);
            x.lineTo(A + o + Math.cos(a + s * 1.2) * 11, B + Math.sin(a + s * 1.2) * 11);
            x.stroke();
          }
        }
      }
      if (l > 40 && r() < 0.42) grow(A, B, a + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.7), l * (0.35 + r() * 0.3), t * 0.72, col);
      X = A;
      Y = B;
    }
  };
  // dark ones behind, light ones in front; thick at the foot, thin at the top
  for (const [n, k, y0] of [
    [15, 0.4, 0.5],
    [15, 0.68, 0.42],
    [13, 1, 0.34],
  ])
    for (let i = 0; i < n; i++) {
      const g = 0.86 + r() * 0.28,
        up = r() < 0.55;
      grow(
        r() * w,
        h * (y0 + r() * (1 - y0)),
        up ? -1.57 + (r() - 0.5) * 2 : (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.7,
        (up ? 95 : 170) * (0.6 + r() * 0.7),
        3.4 + r() * 2.6,
        `rgb(${[178, 152, 122].map(v => Math.round(v * k * g))})`,
      );
    }
  return c;
};
export const twigMaterial = () => {
  const t = new THREE.CanvasTexture(branches());
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return patch(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, alphaToCoverage: true }), {
    key: 'twig',
    vpars: 'attribute float aE; varying float vE;',
    vbegin: 'vE=aE;',
    fpars: 'varying float vE;',
    // thinner towards both ends of a card, so that no straight edge shows
    fmap: `vec4 t_=texture2D(map,vMapUv,-.5); float D=distance(vW,cameraPosition),a_=t_.a*(1.+min(D*.03,1.6))*(1.-smoothstep(.72,1.,abs(vE)+.16*sin(vMapUv.y*23.+vMapUv.x*31.))); float cv=clamp((a_-.4)/max(fwidth(a_),1e-3)+.5,0.,1.); if(cv<.03) discard; diffuseColor=vec4(t_.rgb*mix(.5,1.,smoothstep(0.,.5,vMapUv.y)),cv);`,
  });
};
// one card of branches from [x0, z0] to [x1, z1], y0 to y1 high; at the top it leans by dx, dz
const card = (m, x0, z0, x1, z1, y0, y1, dx, dz, u) => {
  const { P, N, T, E, I } = m.twigs,
    i = P.length / 3,
    l = Math.hypot(x1 - x0, z1 - z0),
    k = l / Math.max((y1 - y0) * 2, 0.6);
  if (i > 65000) return;
  for (const [x, y, z, a, b] of [
    [x0, y0, z0, 0, 0],
    [x1, y0, z1, k, 0],
    [x1 + dx, y1, z1 + dz, k, 1],
    [x0 + dx, y1, z0 + dz, 0, 1],
  ]) {
    P.push(...m.w(x, y, z));
    N.push(m.s * 50, 105, m.c * 50, 0);
    T.push(u + a, b);
    E.push(a ? 1 : -1);
  }
  I.push(i, i + 1, i + 2, i, i + 2, i + 3);
};
// two thin leaves back to back, so a twig or a scrap can be seen from both sides
const both = (m, a, b, c, l, t, ao) => {
  m.tri(a, b, c, l, t, ao);
  m.tri(a, c, b, l, dim(t, 0.86), ao);
};
const twigs = (m, r, n, at, len, t) =>
  m.fine(() => {
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at(),
        a = r() * 6.283,
        e = (r() - 0.2) * 1.2,
        l = len * (0.5 + r() * 0.8),
        q = [x + Math.cos(a) * Math.cos(e) * l, Math.max(0.02, y + Math.sin(e) * l), z + Math.sin(a) * Math.cos(e) * l],
        w = 0.014 + r() * 0.012;
      both(
        m,
        [x - Math.sin(a) * w, y, z + Math.cos(a) * w],
        [x + Math.sin(a) * w, y + w, z - Math.cos(a) * w],
        q,
        L.flat,
        dim(pick(r, t), 0.8 + r() * 0.4),
        0.8,
      );
    }
  });
const DRY = [
  [126, 104, 82],
  [104, 84, 66],
  [146, 124, 98],
  [118, 112, 78],
];
function drawFence(m, f) {
  const r = rng(f.c * 977 + Math.round(f.p[0][0] * 7) + Math.round(f.p[0][1] * 13));
  if (f.k === FENCE.MUD || f.k === FENCE.THORN) {
    // one long rough body along the whole line; the points carry their own light, so it looks rounded
    const thorn = f.k === FENCE.THORN,
      S = pieces(f, thorn ? 0.95 : 1.15),
      P = [...S.map(s => [s[0], s[1]]), S[S.length - 1].slice(2)],
      l = thorn ? L.bark : f.c % 3 ? L.mud : L.lipan,
      t = thorn ? [118, 106, 92] : MUDS[f.c % 4],
      //      sideways, share of the height
      A = thorn
        ? [
            [-0.42, 0],
            [-0.3, 0.4],
            [0, 0.66],
            [0.3, 0.4],
            [0.42, 0],
          ]
        : [
            [-0.21, 0],
            [-0.16, 0.9],
            [0, 1],
            [0.16, 0.9],
            [0.21, 0],
          ],
      n = A.length,
      rows = [];
    m.at(0, 0, 0, 0);
    let s = 0;
    P.forEach(([x, y], i) => {
      const a = P[Math.max(i - 1, 0)],
        b = P[Math.min(i + 1, P.length - 1)],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = (b[1] - a[1]) / d,
        ny = -(b[0] - a[0]) / d,
        end = i === 0 || i === P.length - 1;
      if (i) s += Math.hypot(x - P[i - 1][0], y - P[i - 1][1]);
      const g = H(x, y) - 0.06,
        h = f.h * (end && thorn ? 0.4 : 1) * (thorn ? 0.72 + r() * 0.42 : 0.86 + r() * 0.17),
        w = thorn ? (end ? 0.35 : 0.8 + r() * 0.5) : 0.95 + r() * 0.14;
      m.y = g;
      rows.push(
        A.map(([u, v], j) => {
          const e = u * w,
            k = v * h * (thorn ? 0.9 + r() * 0.25 : 1),
            out = Math.sign(u) * (thorn ? 0.75 : 0.97),
            up = u === 0 ? 1 : thorn ? 0.6 : v > 0.5 ? 0.45 : 0.12,
            q = Math.hypot(out, up);
          return m.v(
            [x + nx * e, k, -(y + ny * e)],
            [(nx * out) / q, up / q, (-ny * out) / q],
            s / (thorn ? 1.1 : 2.2),
            (j * 0.55) / 1.6,
            dim(t, 0.9 + r() * 0.16),
            v ? 0.96 : 0.6,
            l,
          );
        }),
      );
    });
    for (let i = 0; i + 1 < rows.length; i++)
      for (let j = 0; j + 1 < n; j++) m.J.push(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i][j], rows[i + 1][j + 1], rows[i + 1][j]);
    // the two ends
    for (const [row, back] of [
      [rows[0], 1],
      [rows[rows.length - 1], 0],
    ])
      for (let j = 1; j + 1 < n; j++) back ? m.J.push(row[0], row[j + 1], row[j]) : m.J.push(row[0], row[j], row[j + 1]);
    m.y = 0;
    if (thorn)
      for (const [ax, ay, bx, by] of S) {
        const g = H((ax + bx) / 2, (ay + by) / 2) - 0.03;
        m.at((ax + bx) / 2, g, -(ay + by) / 2, Math.atan2(by - ay, bx - ax));
        const w = Math.hypot(bx - ax, by - ay) / 2 + 0.34;
        for (const z of [-0.4, 0.02, 0.4])
          card(
            m,
            -w,
            z + (r() - 0.5) * 0.12,
            w,
            z + (r() - 0.5) * 0.12,
            0,
            f.h * (z > -0.1 && z < 0.1 ? 1.12 : 0.86) * (0.82 + r() * 0.36),
            (r() - 0.5) * 0.2,
            -z * 0.5 + (r() - 0.5) * 0.2,
            r(),
          );
        const x = (r() - 0.5) * w;
        card(m, x, -0.62, x + (r() - 0.5) * 0.3, 0.62, 0, f.h * (0.8 + r() * 0.35), (r() - 0.5) * 0.4, 0, r());
        twigs(m, r, 4, () => [(r() - 0.5) * 1.05, (0.3 + r() * 0.5) * f.h, (r() - 0.5) * 0.5], 0.6, DRY);
      }
    return;
  }
  const lime = LIME[f.c % LIME.length],
    [l, t, cap] =
      f.k === FENCE.BRICK
        ? [L.brick, f.c % 2 ? WHITE : [240, 214, 200], [206, 188, 170]]
        : f.k === FENCE.BLOCK
          ? [L.sandstone, [204, 194, 184], [196, 190, 182]]
          : [
              L.plaster,
              lime,
              pick(r, [
                [176, 92, 70],
                [120, 140, 160],
                [214, 206, 190],
                [90, 130, 120],
              ]),
            ];
  for (const [ax, ay, bx, by] of pieces(f, 4.6)) {
    const n = Math.hypot(bx - ax, by - ay),
      g = Math.min(H(ax, ay), H(bx, by)) - 0.08;
    m.at(ax, g, -ay, Math.atan2(by - ay, bx - ax));
    wallRun(m, 0, 0, n, 0, f.h, l, t, { cap, cl: f.k === FENCE.PLASTER ? L.plaster : L.concrete, s: f.k === FENCE.BLOCK ? 1.05 : 0 });
    // a post at every joint, plain or capped
    m.box(-0.13, 0.13, 0, f.h + 0.08, -0.15, 0.15, f.k === FENCE.PLASTER ? L.plaster : l, f.k === FENCE.PLASTER ? cap : dim(t, 0.94), { skip: 'u', ao0: 0.65 });
    if (f.k === FENCE.PLASTER)
      for (const s of [0, Math.PI]) m.sub(s ? n : 0, 0, 0, s, () => m.box(0.1, n - 0.1, 0, 0.32, 0.09, 0.105, L.plaster, cap, { skip: 'bulr', ao0: 0.6 }));
    if (f.k === FENCE.BRICK && f.c % 3 === 0)
      m.fine(() => {
        for (let i = 0; i < 4; i++) m.box(0.3 + r() * (n - 0.8), 0.5 + r() * (n - 0.8), f.h + 0.05, f.h + 0.13, -0.06, 0.06, L.brick, WHITE, { skip: 'u' });
      });
  }
}
// k: kind of wall, w: half the width of the opening
function drawGate(m, [k, h, c, x, y, a, w]) {
  const r = rng(c * 31 + 5),
    col = GATE[c % GATE.length];
  m.at(x, H(x, y) - 0.03, -y, a);
  if (k >= FENCE.BRICK) {
    if (w > 1.5 || k === FENCE.PLASTER)
      return gatePosts(
        m,
        0,
        0,
        w * 2 - 0.5,
        Math.max(h + 0.25, 1.6),
        k === FENCE.BRICK ? [226, 190, 168] : k === FENCE.BLOCK ? [212, 204, 194] : LIME[c % LIME.length],
        [176, 100, 78],
        col,
      );
    for (const s of [-1, 1])
      m.box(s * w - 0.16, s * w + 0.16, 0, h + 0.2, -0.16, 0.16, k === FENCE.BRICK ? L.brick : L.sandstone, WHITE, { skip: 'u', ao0: 0.65 });
    return;
  }
  // a hurdle of poles that leans open, between two rough posts
  const wood = dim(WOOD, 0.9 + r() * 0.3);
  for (const s of [-1, 1]) m.pole([s * w, 0, 0], [s * w + (r() - 0.5) * 0.12, h + 0.45, (r() - 0.5) * 0.12], 0.065, L.bark, wood, 5);
  const t = 1.9 + r() * 0.9;
  m.sub(-w, 0, 0.05, -t, () => {
    const n = w * 1.8;
    for (const u of [0.05, n]) m.pole([u, 0.05, 0], [u, h * 0.95, 0], 0.035, L.bark, wood, 4);
    for (let i = 0; i < 4; i++) m.pole([0, 0.18 + i * h * 0.23, 0], [n + 0.1, 0.22 + i * h * 0.22, 0.02], 0.024, L.bark, wood, 4);
    m.pole([0.05, 0.15, 0.02], [n, h * 0.9, 0.02], 0.022, L.bark, wood, 4);
  });
}

/* ---------- small parts ---------- */
const STEEL = [196, 202, 208],
  SARI = [
    [196, 40, 60],
    [226, 150, 30],
    [40, 120, 100],
    [150, 60, 140],
    [236, 220, 190],
    [40, 90, 160],
    [220, 90, 60],
    [240, 200, 60],
  ],
  PLASTIC = [
    [40, 110, 190],
    [200, 50, 60],
    [40, 150, 90],
    [240, 190, 40],
    [230, 100, 140],
    [240, 240, 236],
  ],
  FRUIT = {
    orange: [236, 128, 24],
    apple: [190, 34, 40],
    green: [92, 148, 48],
    yellow: [240, 200, 50],
    purple: [84, 40, 84],
    tan: [196, 160, 112],
    pink: [206, 120, 120],
    white: [238, 236, 222],
    red: [206, 44, 34],
  };
const bucket = (m, x, z, y, t, s = 1) =>
  // steel when it is STEEL, else plastic
  m.lathe(
    [
      [0.1 * s, y],
      [0.15 * s, y + 0.27 * s],
      [0.165 * s, y + 0.28 * s],
      [0.13 * s, y + 0.26 * s],
      [0, y + 0.2 * s],
    ],
    x,
    z,
    9,
    L.flat,
    t,
    { shine: t === STEEL },
  );
const drumOf = (m, x, z, t) =>
  m.lathe(
    [
      [0.27, 0],
      [0.29, 0.05],
      [0.29, 0.29],
      [0.305, 0.31],
      [0.29, 0.33],
      [0.29, 0.58],
      [0.305, 0.6],
      [0.29, 0.62],
      [0.29, 0.86],
      [0.26, 0.9],
      [0, 0.88],
    ],
    x,
    z,
    12,
    L.flat,
    t,
    { ao: h => 0.7 + 0.3 * Math.min(h / 0.4, 1) },
  );
// a tipped heap, R wide and about h high: steep sides, a blunt top, an uneven foot, a second top beside the first,
// and a bite where the shovel went in. Gives back how high it is at any spot.
const mound = (m, x, z, R, h, l, t, r, n = 12) => {
  const f = [r() * 6.3, r() * 6.3, r() * 6.3],
    g = r() * 6.3,
    e = g + 2 + r() * 2,
    k = R * (0.4 + r() * 0.25),
    [bx, bz, dx, dz] = [Math.cos(g) * k, Math.sin(g) * k, Math.cos(e) * R * 0.62, Math.sin(e) * R * 0.62],
    dig = r() < 0.6 ? h * 0.34 : 0,
    edge = a => R * (1.04 + 0.14 * Math.sin(2 * a + f[0]) + 0.08 * Math.sin(3 * a + f[1]) + 0.04 * Math.sin(7 * a + f[2])),
    Y = (a, s) => {
      const q = edge(a) * s,
        X = Math.cos(a) * q,
        Z = Math.sin(a) * q,
        c = 1.08 - Math.sqrt(s * s + 0.045) * 1.06;
      return (
        h * c * (1.04 - 0.1 * s) +
        0.42 * h * Math.exp(-((X - bx) ** 2 + (Z - bz) ** 2) / (0.13 * R * R)) * (1 - s * s) -
        dig * Math.exp(-((X - dx) ** 2 + (Z - dz) ** 2) / (0.09 * R * R)) * (1 - s) * 1.6 +
        0.035 * R * Math.sin(5 * a + f[1] + s * 9) * s * (1 - s) * 4 * 0.5
      );
    },
    S = [1, 0.8, 0.6, 0.4, 0.2, 0],
    rows = S.map((s, i) => {
      const row = [];
      for (let j = 0; j <= n; j++) {
        const a = (j / n) * 6.2832,
          q = edge(a) * s,
          y = i ? Y(a, s) : -0.05,
          p = (b, v) => [Math.cos(b) * edge(b) * v, Y(b, v), Math.sin(b) * edge(b) * v],
          A = p(a - 0.25, Math.max(s, 0.08)),
          B = p(a + 0.25, Math.max(s, 0.08)),
          C = p(a, Math.max(s - 0.14, 0)),
          D = p(a, Math.min(s + 0.14, 1)),
          u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
          w = [C[0] - D[0], C[1] - D[1], C[2] - D[2]];
        let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const L_ = Math.hypot(...N) * (N[1] < 0 ? -1 : 1) || 1;
        N = N.map(v => v / L_);
        row.push(
          m.v(
            [x + Math.cos(a) * q, y, z + Math.sin(a) * q],
            N,
            (Math.cos(a) * q) / 1.4,
            (Math.sin(a) * q) / 1.4,
            t,
            i ? 0.8 + 0.2 * Math.min(y / (h * 0.6), 1) : 0.7,
            l,
          ),
        );
      }
      return row;
    });
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < n; j++) m.J.push(rows[i][j + 1], rows[i][j], rows[i + 1][j], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]);
  return (X, Z) => {
    const a = Math.atan2(Z - z, X - x),
      v = Math.hypot(X - x, Z - z) / edge(a);
    return v < 1 ? Math.max(0, Y(a, v)) : 0;
  };
};
const ball = (m, x, y, z, R, t, n = 6) =>
  m.lathe(
    [
      [R * 0.55, y - R * 0.8],
      [R, y - R * 0.1],
      [R * 0.72, y + R * 0.66],
      [0, y + R * 0.92],
    ],
    x,
    z,
    n,
    L.flat,
    t,
    { ao: h => 0.72 + 0.28 * Math.min(Math.max((h - y + R) / (1.6 * R), 0), 1) },
  );
// a heap of fruit or vegetables: a plain cone from afar, single ones close by
const pileOf = (m, x, y, z, w, h, t, r, R = 0.05) => {
  m.lathe(
    [
      [w, y],
      [w * 0.72, y + h * 0.55],
      [w * 0.2, y + h],
      [0, y + h],
    ],
    x,
    z,
    8,
    L.flat,
    dim(t, 0.82),
  );
  m.fine(() => {
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4,
        q = Math.sqrt((k + 0.5) / 14);
      ball(m, x + Math.cos(a) * w * q * 0.9, y + h * (1 - q * 0.86), z + Math.sin(a) * w * q * 0.9, R * (0.85 + r() * 0.3), dim(t, 0.88 + r() * 0.24), 5);
    }
  });
};
const wheel = (m, x, y, z, R, t, spokes = 8, wide = 0.05) => {
  // stands across the x axis
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      b = ((i + 1) / n) * 6.283;
    m.pole([x, y + Math.cos(a) * R, z + Math.sin(a) * R], [x, y + Math.cos(b) * R, z + Math.sin(b) * R], wide, L.planks, t, 4);
  }
  m.pole([x - 0.09, y, z], [x + 0.09, y, z], R * 0.16, L.planks, dim(t, 0.8), 7);
  m.fine(() => {
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * 6.283;
      m.pole([x, y, z], [x, y + Math.cos(a) * R, z + Math.sin(a) * R], wide * 0.5, L.planks, t, 4);
    }
  });
};
// a wheel that turns about the z axis, from z0 to z1, closed on both sides
const tyred = (m, x, y, z0, z1, R, t, hub, n = 14) => {
  m.pole([x, y, z0], [x, y, z1], R, L.flat, t, n);
  for (const [z, s] of [
    [z0, -1],
    [z1, 1],
  ])
    m.sub(x, y, z, s > 0 ? 0 : Math.PI, () => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283,
          b = ((i + 1) / n) * 6.283,
          f = (g, k, e = 0) => [Math.cos(g) * R * k, Math.sin(g) * R * k, e];
        m.quad(f(a, 0.66), f(a, 1), f(b, 1), f(b, 0.66), L.flat, t, 0.95);
        m.tri([0, 0, 0.03], f(a, 0.66), f(b, 0.66), L.metal, i % 2 ? hub : dim(hub, 0.8), 0.95);
      }
    });
};
const disc = (m, x, y, z, R, t, n = 9, l = L.flat) =>
  m.lathe(
    [
      [R, y],
      [R * 0.96, y + 0.02],
      [0, y + 0.026],
    ],
    x,
    z,
    n,
    l,
    t,
  );
const scraps = (m, r, n, R) =>
  m.fine(() => {
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283,
        d = Math.sqrt(r()) * R,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        s = 0.035 + r() * r() * 0.1,
        b = r() * 6,
        y = 0.015 + r() * 0.03,
        c = Math.cos(b) * s,
        e = Math.sin(b) * s,
        t = dim(
          pick(r, [
            [214, 210, 198],
            [176, 62, 56],
            [64, 98, 150],
            [206, 170, 66],
            [168, 160, 146],
            [188, 112, 136],
            [92, 128, 86],
            [226, 222, 212],
            [140, 114, 86],
            [120, 100, 78],
          ]),
          0.7 + r() * 0.3,
        ),
        u = y + s * (0.35 + r() * 0.5), // crumpled: the middle stands up
        P = [
          [x - c, y, z - e],
          [x + e * 0.7, y + s * r() * 0.4, z - c * 0.7],
          [x + c, y, z + e],
          [x - e * 0.7, y + s * r() * 0.3, z + c * 0.7],
        ],
        M = [x + (r() - 0.5) * s * 0.6, u, z + (r() - 0.5) * s * 0.6];
      for (let j = 0; j < 4; j++) m.tri(P[(j + 1) & 3], P[j], M, L.flat, dim(t, 0.86 + (j & 1) * 0.14), 0.9);
    }
  });

/* ---------- the things: each stands on 0, its front towards +z. r = its own dice, q = 0 to 255 ---------- */
const HAY = [255, 246, 222];
export const THING = {
  khatlo(m, r, q) {
    // charpoy with a quilt
    const w = pick(r, [WOOD, [150, 104, 70], [96, 66, 48], [70, 110, 140]]);
    for (const a of [-0.44, 0.44])
      for (const b of [-0.92, 0.92]) m.box(a - 0.032, a + 0.032, 0, 0.47, b - 0.032, b + 0.032, L.planks, w, { rot: true, skip: 'u' });
    for (const a of [-0.44, 0.44]) m.box(a - 0.028, a + 0.028, 0.35, 0.42, -0.92, 0.92, L.planks, w);
    for (const b of [-0.92, 0.92]) m.box(-0.44, 0.44, 0.35, 0.42, b - 0.028, b + 0.028, L.planks, w);
    m.quad([-0.42, 0.4, 0.9], [0.42, 0.4, 0.9], [0.42, 0.4, -0.9], [-0.42, 0.4, -0.9], L.hay, q & 1 ? HAY : [236, 232, 224], 0.95);
    m.quad([-0.42, 0.375, -0.9], [0.42, 0.375, -0.9], [0.42, 0.375, 0.9], [-0.42, 0.375, 0.9], L.hay, [170, 150, 122], 0.5);
    if (q % 3)
      m.fine(() => {
        // patchwork, folded at one end or spread out
        const n = q % 3 === 1 ? 3 : 7,
          z0 = -0.86;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < 4; j++)
            m.box(-0.4 + j * 0.2, -0.2 + j * 0.2, 0.405, n > 3 ? 0.43 : 0.52, z0 + i * 0.2, z0 + 0.2 + i * 0.2, L.flat, dim(pick(r, SARI), 0.92), {
              skip: 'u',
            });
        if (n > 3) m.box(-0.34, 0.34, 0.43, 0.52, 0.6, 0.84, L.flat, pick(r, SARI), { skip: 'u' });
      });
  },
  chhana(m, r, q) {
    // dung cakes stacked for the monsoon, plastered over and sometimes under straw
    chhana(m, 0, 0, 0.8 + (q % 5) * 0.06, 0);
    if (q & 1) m.quad([-1.05, 0.98, 0.52], [1.05, 0.98, 0.52], [0.98, 1.12, -0.3], [-0.98, 1.12, -0.3], L.hay, [214, 196, 160], 0.95);
    m.fine(() => {
      for (let i = 0; i < 9; i++) disc(m, -1.2 + r() * 2.4, 0.01, 0.95 + r() * 0.6, 0.12 + r() * 0.03, dim([112, 84, 58], 0.85 + r() * 0.3), 7);
    });
  },
  cakes(m, r) {
    // cakes laid out to dry
    m.fine(() => {
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 5; j++)
          if (r() < 0.86)
            disc(
              m,
              -1.05 + i * 0.4 + r() * 0.08,
              0.02,
              -0.8 + j * 0.38 + r() * 0.08,
              0.13 + r() * 0.03,
              dim(r() < 0.5 ? [122, 92, 62] : [96, 74, 52], 0.85 + r() * 0.3),
              7,
            );
    });
    m.lathe(
      [
        [0.42, 0],
        [0.4, 0.3],
        [0.3, 0.55],
        [0, 0.62],
      ],
      1.15,
      0.9,
      8,
      L.chhana,
      WHITE,
      { ribs: [5, 0.12] },
    );
  },
  hay(m, r, q) {
    hayStack(m, 0, 0, 0.72 + (q % 7) * 0.055);
    m.fine(() => {
      for (let i = 0; i < 26; i++) {
        const a = r() * 6.283,
          d = 1 + r() * 0.8,
          b = r() * 6.283,
          l = 0.1 + r() * 0.2,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d;
        m.tri(
          [x, 0.03, z],
          [x + Math.cos(b) * l, 0.05, z + Math.sin(b) * l],
          [x + Math.cos(b + 0.12) * l, 0.035, z + Math.sin(b + 0.12) * l],
          L.flat,
          [222, 196, 134],
          0.9,
        );
        m.tri(
          [x, 0.03, z],
          [x + Math.cos(b + 0.12) * l, 0.035, z + Math.sin(b + 0.12) * l],
          [x + Math.cos(b) * l, 0.05, z + Math.sin(b) * l],
          L.flat,
          [222, 196, 134],
          0.9,
        );
      }
    });
    if (q % 4 === 0)
      for (let i = 0; i < 2; i++)
        m.pole(
          [Math.cos(i * 2 + q) * 1.0, 0.02, Math.sin(i * 2 + q) * 1.0],
          [Math.cos(i * 2 + q) * 0.35, 2.0, Math.sin(i * 2 + q) * 0.35],
          0.03,
          L.bark,
          WOOD,
          4,
        );
  },
  pula(m, r, q) {
    // long stack of millet sheaves with a ridge, part of it under a plastic sheet
    const n = 6,
      l = 4.7,
      A = [
        [-1.05, 0],
        [-1.12, 0.7],
        [-0.9, 1.35],
        [0, 2.05],
        [0.9, 1.35],
        [1.12, 0.7],
        [1.05, 0],
      ],
      at = i => A.map(([z, y], j) => [-l / 2 + (l * i) / n, y * (0.93 + ((i * 7 + j * 3 + q) % 5) * 0.03), z * (0.95 + ((i * 5 + j + q) % 4) * 0.03)]);
    for (let i = 0; i < n; i++) {
      const a = at(i),
        b = at(i + 1);
      for (let j = 0; j + 1 < A.length; j++)
        j < 3
          ? m.quad(b[j], a[j], a[j + 1], b[j + 1], L.hay, HAY, [j ? 0.95 : 0.6, j ? 0.95 : 0.6, 1, 1])
          : m.quad(a[j + 1], b[j + 1], b[j], a[j], L.hay, HAY, [j < 5 ? 0.95 : 0.6, j < 5 ? 0.95 : 0.6, 1, 1]);
    }
    for (const [i, s] of [
      [0, 1],
      [n, -1],
    ]) {
      const a = at(i);
      for (let j = 1; j + 1 < A.length; j++)
        s > 0 ? m.tri(a[0], a[j + 1], a[j], L.hay, [236, 222, 190], 0.85) : m.tri(a[0], a[j], a[j + 1], L.hay, [236, 222, 190], 0.85);
    }
    if (q % 3 === 0) {
      const t = q & 1 ? [40, 90, 160] : [44, 44, 48];
      m.quad([-1.6, 1.3, 0.98], [1.7, 1.28, 0.98], [1.7, 2.13, 0], [-1.6, 2.13, 0], L.flat, t, 0.95);
      m.quad([1.7, 1.28, -0.98], [-1.6, 1.3, -0.98], [-1.6, 2.13, 0], [1.7, 2.13, 0], L.flat, dim(t, 0.86), 0.95);
    }
  },
  wood(m, r, q) {
    // firewood: a low heap of crooked sticks
    const n = 10 + (q % 7);
    for (let i = 0; i < n; i++) {
      const y = 0.06 + Math.floor(i / 4) * 0.12,
        z = -0.42 + (i % 4) * 0.27 + r() * 0.1,
        a = (r() - 0.5) * 0.5,
        l = 0.7 + r() * 0.4;
      m.pole(
        [-Math.cos(a) * l, y, z - Math.sin(a) * l],
        [Math.cos(a) * l, y + (r() - 0.3) * 0.16, z + Math.sin(a) * l],
        0.035 + r() * 0.03,
        L.bark,
        dim([170, 136, 104], 0.75 + r() * 0.4),
        5,
      );
    }
    for (let i = 0; i < 2; i++) card(m, -0.95, -0.25 + i * 0.45, 0.95, -0.2 + i * 0.4, 0.05, 0.6 + r() * 0.15, 0, (r() - 0.5) * 0.5, r());
  },
  tie(m, r, q) {
    // manger of mud or cement where the buffaloes stand, with pegs and fodder
    const mud = q % 3 === 0,
      l = mud ? L.lipan : L.concrete,
      t = mud ? [214, 176, 136] : [232, 226, 216],
      w = 1.15,
      z = -1.55;
    m.box(-w, w, 0, 0.62, z - 0.36, z - 0.27, l, t, { ao0: 0.6 });
    m.box(-w, w, 0, 0.5, z + 0.27, z + 0.36, l, t, { ao0: 0.6 });
    for (const s of [-1, 1]) m.box(s * w - 0.05, s * w + 0.05, 0, 0.56, z - 0.36, z + 0.36, l, t, { ao0: 0.6 });
    m.quad([-w, 0.36, z + 0.27], [w, 0.36, z + 0.27], [w, 0.42, z - 0.27], [-w, 0.42, z - 0.27], L.hay, q & 1 ? [150, 190, 90] : [236, 216, 160], 0.8);
    m.fine(() => {
      for (let i = 0; i < 14; i++) {
        const x = (r() - 0.5) * 2,
          a = r() * 6;
        both(
          m,
          [x, 0.4, z + (r() - 0.5) * 0.4],
          [x + 0.03, 0.42, z],
          [x + Math.cos(a) * 0.3, 0.55 + r() * 0.1, z + Math.sin(a) * 0.3],
          L.flat,
          q & 1 ? [116, 160, 62] : [218, 196, 128],
          0.9,
        );
      }
      for (let i = 0; i < 8; i++) disc(m, (r() - 0.5) * 2.8, 0.012, -0.4 + r() * 2.2, 0.1 + r() * 0.1, dim([92, 70, 46], 0.8 + r() * 0.3), 7);
    });
    for (const s of [-1, 1]) m.pole([s * 0.75, 0, -0.95], [s * 0.75 + 0.05, 0.42, -0.98], 0.035, L.bark, WOOD, 5);
  },
  pump(m, r) {
    // hand pump of the usual government kind on its round platform
    m.lathe(
      [
        [1.0, 0],
        [1.0, 0.13],
        [0.9, 0.15],
        [0, 0.12],
      ],
      0,
      0,
      16,
      L.concrete,
      [226, 222, 214],
      { ao: h => 0.7 + h * 2 },
    );
    m.box(-0.25, 0.25, 0, 0.1, 0.9, 2.1, L.concrete, [206, 200, 192], { ao0: 0.7 });
    const B = [70, 110, 150];
    m.pole([0, 0.1, 0], [0, 0.95, 0], 0.075, L.metal, B, 8);
    for (let i = 0; i < 3; i++) m.pole([Math.cos(i * 2.1) * 0.3, 0.1, Math.sin(i * 2.1) * 0.3], [0, 0.5, 0], 0.02, L.metal, B, 4);
    m.box(-0.1, 0.1, 0.95, 1.3, -0.17, 0.17, L.metal, B);
    m.pole([0, 0.78, 0.05], [0, 0.7, 0.42], 0.035, L.metal, B, 6);
    m.pole([0, 1.2, -0.1], [0, 0.98, -1.05], 0.022, L.metal, STEEL, 5);
    bucket(m, 0.02, 0.5, 0.13, [226, 60, 50], 0.95);
    m.fine(() => {
      for (let i = 0; i < 2; i++)
        m.lathe(
          [
            [0.1, 0.13],
            [0.16, 0.25],
            [0.12, 0.38],
            [0.07, 0.42],
            [0.09, 0.45],
            [0, 0.44],
          ],
          0.75 - i * 0.4,
          0.72 + i * 0.3 - 0.4,
          9,
          L.flat,
          i ? [214, 140, 84] : STEEL,
          { shine: 1 },
        );
    });
  },
  drum(m, r, q) {
    const n = 1 + (q % 3);
    if (q % 5 === 0) return tankOn(m, 0, 0, 0, r);
    for (let i = 0; i < n; i++)
      drumOf(
        m,
        -0.35 + i * 0.62,
        (r() - 0.5) * 0.15,
        i % 2
          ? [40, 100, 176]
          : pick(r, [
              [30, 92, 170],
              [30, 92, 170],
              [36, 36, 42],
              [180, 60, 40],
            ]),
      );
    m.fine(() => {
      bucket(m, -0.5 + n * 0.62, 0.25, 0, pick(r, PLASTIC));
      bucket(m, -0.75, 0.3, 0, STEEL, 0.9);
    });
  },
  line(m, r, q) {
    for (const s of [-1, 1]) m.pole([s * 2.05, 0, 0], [s * 2.0, 2.0, 0], 0.035, L.bark, WOOD, 5);
    clothes(m, [-2.0, 0], [2.0, 0], 1.92, r);
    // a sari or two, long and thin in the wind
    for (let i = 0; i < 2; i++) {
      const x = -1.3 + i * 1.7 + r() * 0.3,
        t = SARI[(q + i * 3) % SARI.length],
        A = [x - 0.55, 0.85, 0.12],
        B = [x + 0.55, 0.8, 0.02],
        C = [x + 0.55, 1.92, 0],
        D = [x - 0.55, 1.92, 0];
      m.quad(A, B, C, D, L.flat, t, [0.8, 0.85, 1, 1]);
      m.quad(B, A, D, C, L.flat, dim(t, 0.85), [0.8, 0.75, 0.95, 0.95]);
      m.quad(
        [A[0], A[1], A[2] + 0.004],
        [B[0], B[1], B[2] + 0.004],
        [B[0], B[1] + 0.12, B[2] + 0.004],
        [A[0], A[1] + 0.12, A[2] + 0.004],
        L.flat,
        [236, 196, 70],
        0.95,
      );
    }
  },
  cart(m, r, q) {
    // bullock cart at rest on its yoke
    const t = [156, 112, 76];
    for (const s of [-1, 1]) wheel(m, s * 0.82, 0.62, -0.5, 0.6, t, 10, 0.05);
    m.pole([-0.95, 0.62, -0.5], [0.95, 0.62, -0.5], 0.05, L.planks, dim(t, 0.8), 6);
    m.sub(0, 0.72, -0.5, 0, () => {
      const f = (x, z) => [x, 0.02 - z * 0.21, z];
      m.quad(f(-0.62, 1.3), f(0.62, 1.3), f(0.62, -1.3), f(-0.62, -1.3), L.planks, t, 1, { rot: true });
      m.quad(f(-0.62, -1.3), f(0.62, -1.3), f(0.62, 1.3), f(-0.62, 1.3), L.planks, dim(t, 0.7), 0.5, { rot: true });
      for (const s of [-1, 1]) {
        m.pole(f(s * 0.62, -1.35), f(s * 0.2, 2.9), 0.045, L.planks, dim(t, 0.86), 5);
        for (let i = 0; i < 4; i++) {
          const [x, y, z] = f(s * 0.62, -1.1 + i * 0.72);
          m.pole([x, y, z], [x + s * 0.06, y + 0.5, z], 0.022, L.bark, WOOD, 4);
        }
        const [x, y, z] = f(s * 0.66, -1.2),
          [X, Y, Z] = f(s * 0.66, 1.2);
        m.pole([x, y + 0.46, z], [X, Y + 0.46, Z], 0.022, L.bark, WOOD, 4);
      }
    });
    m.pole([-0.75, 0.16, 2.42], [0.75, 0.16, 2.42], 0.05, L.planks, dim(t, 0.8), 6);
    if (q & 1)
      m.lathe(
        [
          [0.62, 0.72],
          [0.7, 1.0],
          [0.45, 1.35],
          [0, 1.45],
        ],
        0,
        -0.6,
        9,
        L.hay,
        HAY,
        { ribs: [5, 0.1] },
      );
  },
  plough(m, r, q) {
    // tractor cultivator, set down on its tines
    const t = pick(r, [
      [178, 44, 34],
      [34, 84, 160],
      [40, 110, 60],
      [196, 90, 30],
    ]);
    for (const z of [-0.32, 0.32]) m.box(-0.95, 0.95, 0.5, 0.58, z - 0.04, z + 0.04, L.metal, t);
    for (const x of [-0.9, 0, 0.9]) m.box(x - 0.035, x + 0.035, 0.5, 0.58, -0.32, 0.32, L.metal, t);
    for (let i = 0; i < 9; i++) {
      const x = -0.88 + i * 0.22,
        z = i % 2 ? 0.32 : -0.32;
      m.pole([x, 0.52, z], [x, 0.24, z - 0.16], 0.02, L.metal, dim(t, 0.8), 4);
      m.pole([x, 0.24, z - 0.16], [x, 0, z + 0.04], 0.022, L.metal, IRON, 4);
    }
    for (const s of [-1, 1]) m.pole([s * 0.36, 0.55, 0.32], [0, 1.15, 0.36], 0.026, L.metal, t, 4);
    m.pole([0, 1.15, 0.36], [0, 0.55, -0.32], 0.022, L.metal, t, 4);
  },
  bricks(m, r, q) {
    const w = 0.6 + (q % 4) * 0.12,
      h = 0.45 + (q % 5) * 0.14,
      grey = q % 6 === 0;
    m.box(-w, w, 0, h, -0.42, 0.42, grey ? L.sandstone : L.brick, grey ? [204, 198, 190] : [250, 226, 212], { ao0: 0.62 });
    m.box(-w, w * 0.2, h, h + 0.16, -0.42, 0.1, grey ? L.sandstone : L.brick, grey ? [204, 198, 190] : [250, 226, 212], { skip: 'u' });
    m.fine(() => {
      for (let i = 0; i < 9; i++)
        m.sub(-w - 0.4 + r() * (w * 2 + 0.8), 0, 0.55 + r() * 0.6, r() * 3, () =>
          m.box(-0.11, 0.11, 0, 0.075, -0.055, 0.055, L.brick, grey ? [200, 196, 190] : WHITE, { skip: 'u' }),
        );
    });
  },
  sand(m, r, q) {
    mound(m, 0, 0, 1.15 + (q % 4) * 0.13, 0.62 + (q % 3) * 0.12, L.sand, [244, 222, 190], r, 18);
    if (q % 3 === 0) {
      m.pole([0.5, 0.3, 0.4], [0.72, 1.25, 0.62], 0.02, L.planks, WOOD, 4);
      m.box(0.36, 0.62, 0.12, 0.42, 0.33, 0.36, L.metal, IRON);
    }
  },
  gravel(m, r, q) {
    const R = 1.2 + (q % 4) * 0.12,
      up = mound(m, 0, 0, R, 0.6 + (q % 3) * 0.1, L.sand, [168, 172, 182], r, 18);
    m.fine(() => {
      for (let i = 0; i < 80; i++) {
        const a = r() * 6.283,
          d = 0.2 + Math.sqrt(r()) * (R + 0.35),
          x = Math.cos(a) * d,
          z = Math.sin(a) * d;
        ball(m, x, up(x, z) + 0.012, z, 0.024 + r() * 0.03, dim([140, 140, 146], 0.7 + r() * 0.5), 4);
      }
    });
  },
  chulo(m, r, q) {
    // outdoor hearth of mud with a pot on it
    const t = [206, 160, 118];
    for (const x of [-0.42, 0, 0.42]) m.box(x - 0.08, x + 0.08, 0, 0.26, -0.22, 0.24, L.lipan, x ? t : dim(t, 0.8), { ao0: 0.6 });
    m.box(-0.5, 0.5, 0, 0.32, -0.3, -0.2, L.lipan, dim(t, 0.62), { ao0: 0.6 });
    m.quad([-0.4, 0.02, 0.2], [0.4, 0.02, 0.2], [0.4, 0.02, -0.2], [-0.4, 0.02, -0.2], L.flat, [48, 44, 42], 0.8);
    m.lathe(
      [
        [0.1, 0.27],
        [0.17, 0.33],
        [0.18, 0.43],
        [0.13, 0.52],
        [0.16, 0.55],
        [0, 0.53],
      ],
      -0.21,
      0,
      10,
      L.flat,
      q & 1 ? [96, 90, 86] : STEEL,
      { shine: 1 },
    );
    m.fine(() => {
      for (let i = 0; i < 4; i++)
        m.pole([0.12 + i * 0.05, 0.05, 0.05], [0.1 + i * 0.12 + r() * 0.1, 0.07, 0.75 + r() * 0.2], 0.018, L.bark, dim(WOOD, 0.8 + r() * 0.4), 4);
      m.lathe(
        [
          [0.15, 0],
          [0.16, 0.01],
          [0, 0.012],
        ],
        0.75,
        0.25,
        12,
        L.flat,
        [30, 30, 32],
      );
    });
    if (q % 3 === 0) {
      // a wall to keep the wind off
      m.box(-0.75, 0.75, 0, 0.85, -0.52, -0.4, L.lipan, t, { ao0: 0.6 });
      m.quad([-0.45, 0.2, -0.395], [0.45, 0.2, -0.395], [0.3, 0.8, -0.395], [-0.3, 0.8, -0.395], L.flat, [70, 60, 54], 0.8);
    }
  },
  tulsi(m, r, q) {
    // holy basil on its painted pedestal
    const c = pick(r, [
        [248, 240, 226],
        [240, 170, 130],
        [250, 214, 120],
        [160, 206, 200],
        [236, 150, 160],
      ]),
      b = pick(r, [
        [190, 80, 60],
        [60, 110, 150],
        [200, 120, 40],
      ]);
    m.box(-0.3, 0.3, 0, 0.14, -0.3, 0.3, L.plaster, b, { ao0: 0.65 });
    m.box(-0.2, 0.2, 0.14, 0.72, -0.2, 0.2, L.plaster, c, { skip: 'u' });
    m.box(-0.27, 0.27, 0.72, 0.8, -0.27, 0.27, L.plaster, b);
    for (const [x0, x1, z0, z1] of [
      [-0.25, 0.25, 0.19, 0.25],
      [-0.25, 0.25, -0.25, -0.19],
      [-0.25, -0.19, -0.19, 0.19],
      [0.19, 0.25, -0.19, 0.19],
    ])
      m.box(x0, x1, 0.8, 0.92, z0, z1, L.plaster, c, { skip: 'u' });
    m.quad([-0.19, 0.88, 0.19], [0.19, 0.88, 0.19], [0.19, 0.88, -0.19], [-0.19, 0.88, -0.19], L.soil, WHITE, 0.8);
    m.fine(() => {
      m.quad([-0.08, 0.34, 0.203], [0.08, 0.34, 0.203], [0.08, 0.56, 0.203], [-0.08, 0.56, 0.203], L.flat, [80, 40, 34], 0.7);
      for (let i = 0; i < 46; i++) {
        const a = r() * 6.283,
          h = 0.95 + r() * 0.55,
          d = 0.2 * Math.sin(Math.min((h - 0.85) * 3.2, 2.7)) + r() * 0.05,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d,
          s = 0.035 + r() * 0.03;
        both(
          m,
          [x, h, z],
          [x + Math.cos(a) * s * 2, h + s * 0.6, z + Math.sin(a) * s * 2 + s],
          [x + Math.cos(a) * s * 1.6, h + s, z + Math.sin(a) * s * 1.6 - s],
          L.flat,
          dim(r() < 0.8 ? [84, 124, 60] : [120, 90, 100], 0.8 + r() * 0.4),
          0.9,
        );
      }
      m.pole([0, 0.85, 0], [0.02, 1.4, 0], 0.012, L.bark, WOOD, 4);
    });
    m.lathe(
      [
        [0.1, 0.94],
        [0.19, 1.12],
        [0.15, 1.36],
        [0, 1.5],
      ],
      0,
      0,
      7,
      L.drygrass,
      [120, 160, 84],
      { ribs: [5, 0.25] },
    );
  },
  cutter(m, r, q) {
    // chaff cutter with its big wheel
    const t = q & 1 ? [40, 110, 66] : [30, 86, 150];
    for (const x of [-0.35, 0.2]) for (const z of [-0.2, 0.2]) m.pole([x, 0, z * 1.4], [x, 0.78, z], 0.03, L.metal, t, 4);
    m.box(-0.75, 0.25, 0.74, 0.82, -0.16, 0.16, L.metal, t);
    for (const s of [-1, 1]) m.box(-0.75, 0.15, 0.82, 0.98, s * 0.16 - 0.012, s * 0.16 + 0.012, L.metal, dim(t, 0.9), { skip: 'u' });
    wheel(m, 0.38, 0.85, 0, 0.56, t, 5, 0.028);
    m.pole([0.38, 1.32, 0], [0.62, 1.32, 0], 0.018, L.planks, WOOD, 5);
    m.quad([-0.75, 0.86, 0.14], [0.05, 0.86, 0.14], [0.05, 0.9, -0.14], [-0.75, 0.9, -0.14], L.hay, [170, 200, 110], 0.9);
    m.lathe(
      [
        [0.55, 0],
        [0.42, 0.14],
        [0, 0.24],
      ],
      0.72,
      0.1,
      9,
      L.hay,
      [214, 214, 150],
      { ribs: [5, 0.12] },
    );
  },
  chhapri(m, r, q) {
    // lean-to for the cattle: posts, a sloping roof of straw or tin, a manger at the back
    const w = 2.05,
      d = 1.55,
      tin = q % 3 === 0;
    for (const x of [-w, 0, w]) {
      m.pole([x, 0, d], [x + (r() - 0.5) * 0.1, 1.95, d], 0.06, L.bark, [150, 116, 84], 5);
      m.pole([x, 0, -d], [x + (r() - 0.5) * 0.1, 2.45, -d], 0.06, L.bark, [150, 116, 84], 5);
    }
    const y = z => 2.24 - z * 0.17,
      e = 0.32,
      A = [-w - e, y(d + e), d + e],
      B = [w + e, y(d + e), d + e],
      C = [w + e, y(-d - e), -d - e],
      D = [-w - e, y(-d - e), -d - e],
      up = (p, k) => [p[0], p[1] + k, p[2]],
      k = tin ? 0.02 : 0.2,
      l = tin ? L.tin : L.hay,
      t = tin
        ? pick(r, [
            [190, 196, 200],
            [150, 170, 190],
          ])
        : [226, 206, 168];
    m.quad(up(A, k), up(B, k), up(C, k), up(D, k), l, t, 1);
    m.quad(D, C, B, A, l, dim(t, 0.6), 0.45);
    if (!tin) {
      m.quad(A, B, up(B, k), up(A, k), l, dim(t, 0.9), 0.75);
      m.quad(B, C, up(C, k), up(B, k), l, dim(t, 0.9), 0.75);
      m.quad(C, D, up(D, k), up(C, k), l, dim(t, 0.9), 0.75);
      m.quad(D, A, up(A, k), up(D, k), l, dim(t, 0.9), 0.75);
    } else
      for (let i = 0; i < 4; i++)
        m.sub(-w + 0.5 + r() * (2 * w - 1), y(0) + 0.03, -0.9 + r() * 1.8, r() * 3, () =>
          i & 1 ? tyre(m, 0, 0, 0, 0.27) : m.box(-0.15, 0.15, 0, 0.12, -0.08, 0.08, L.brick, WHITE),
        );
    for (const z of [-d, d]) m.pole([-w - 0.25, y(z) - 0.03, z], [w + 0.25, y(z) - 0.03, z], 0.045, L.bark, [140, 108, 80], 5);
    m.box(-w + 0.2, w - 0.2, 0, 0.55, -d + 0.1, -d + 0.72, L.lipan, [214, 176, 136], { ao0: 0.6, lt: L.hay, tt: [206, 206, 130] });
    m.fine(() => {
      for (let i = 0; i < 8; i++) disc(m, (r() - 0.5) * 3.4, 0.012, (r() - 0.3) * 2, 0.1 + r() * 0.09, dim([92, 70, 46], 0.8 + r() * 0.3), 7);
    });
  },
  tub(m, r, q) {
    // washing place: a stone, buckets, a heap of clothes
    m.box(-0.75, 0.25, 0, 0.1, -0.5, 0.5, L.concrete, [214, 208, 200], { ao0: 0.7 });
    m.sub(-0.35, 0.1, -0.05, 0.1, () => m.box(-0.3, 0.3, 0, 0.2, -0.2, 0.2, L.stone, [206, 196, 186], { ao0: 0.7 }));
    bucket(m, 0.02, 0.28, 0.1, PLASTIC[q % 6], 1.1);
    m.fine(() => {
      bucket(m, 0.5, -0.1, 0, PLASTIC[(q + 2) % 6]);
      m.lathe(
        [
          [0.26, 0],
          [0.33, 0.14],
          [0.3, 0.13],
          [0, 0.05],
        ],
        0.62,
        0.42,
        12,
        L.flat,
        STEEL,
        { shine: 1 },
      );
      for (let i = 0; i < 4; i++) ball(m, 0.55 + r() * 0.16, 0.14 + r() * 0.05, 0.38 + r() * 0.12, 0.1, pick(r, CLOTH), 5);
    });
  },
  sacks(m, r) {
    pileOfSacks(m, -0.8, 0.8, 0, -0.5, 0.48, 3, r);
  },
  heap(m, r, q) {
    // manure and sweepings, taken to the fields before the rains
    mound(m, 0, 0, 1.45 + (q % 3) * 0.15, 0.5 + (q % 4) * 0.08, L.soil, [150, 128, 106], r, 18);
    scraps(m, r, 12, 1.5);
    m.fine(() => {
      for (let i = 0; i < 18; i++) {
        const a = r() * 6.283,
          d = r() * 1.3,
          b = r() * 6.283;
        both(
          m,
          [Math.cos(a) * d, 0.35, Math.sin(a) * d],
          [Math.cos(a) * d + 0.02, 0.36, Math.sin(a) * d + 0.02],
          [Math.cos(a) * d + Math.cos(b) * 0.3, 0.5 + r() * 0.15, Math.sin(a) * d + Math.sin(b) * 0.3],
          L.flat,
          [196, 170, 110],
          0.9,
        );
      }
    });
  },
  thorns(m, r, q) {
    // cut baval branches, kept for hedges and the hearth
    const R = 1.15 + (q % 3) * 0.15;
    mound(m, 0, 0, R * 0.66, 0.42, L.bark, [84, 74, 64], r, 11);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 3.1416 + r() * 0.3,
        o = (r() - 0.5) * 0.9,
        x = Math.cos(a),
        z = Math.sin(a),
        k = R * (1.05 - Math.abs(o) * 0.4);
      card(m, -x * k - z * o, -z * k + x * o, x * k - z * o, z * k + x * o, 0, 0.72 + r() * 0.4, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, r());
    }
    for (let i = 0; i < 5; i++) {
      const a = r() * 6.283;
      m.pole(
        [Math.cos(a) * R * 0.9, 0.05, Math.sin(a) * R * 0.9],
        [-Math.cos(a + 0.4) * R * 0.5, 0.95 + r() * 0.3, -Math.sin(a + 0.4) * R * 0.5],
        0.022,
        L.bark,
        dim([150, 126, 100], 0.8 + r() * 0.3),
        4,
      );
    }
  },
  litter(m, r, q) {
    scraps(m, r, 20 + (q % 14), 1.5);
    m.fine(() => {
      // tied plastic bags
      for (let i = 0; i < 1 + (q % 3); i++) {
        const R = 0.1 + r() * 0.06,
          t = pick(r, [
            [222, 220, 212],
            [52, 52, 56],
            [104, 142, 176],
            [206, 146, 158],
            [196, 190, 120],
          ]);
        m.lathe(
          [
            [R * 0.6, 0],
            [R, R * 0.35],
            [R * 0.95, R * 0.8],
            [R * 0.6, R * 1.25],
            [R * 0.16, R * 1.5],
            [R * 0.13, R * 1.6],
            [R * 0.42, R * 2.0],
            [0, R * 1.85],
          ],
          (r() - 0.5) * 1.6,
          (r() - 0.5) * 1.6,
          11,
          L.flat,
          t,
          { ribs: [4 + (i & 1), 0.14], turn: r() * 6 },
        );
      }
    });
  },
  cattle: null,
  goats(m, r) {
    // a low pen-like pile of leaves for the goats
    m.lathe(
      [
        [0.55, 0],
        [0.4, 0.12],
        [0, 0.2],
      ],
      0,
      0,
      9,
      L.drygrass,
      [120, 160, 84],
      { ribs: [5, 0.2] },
    );
  },
  pipes(m, r, q) {
    // cement drain pipes left by the roadside
    const R = 0.3,
      l = 1.25,
      t = [206, 202, 196],
      one = (y, z) => {
        m.pole([-l, y, z], [l, y, z], R, L.concrete, t, 12);
        for (const s of [-1, 1])
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * 6.283,
              b = ((i + 1) / 12) * 6.283,
              f = (g, k) => [s * l + s * 0.004, y + Math.cos(g) * k, z + Math.sin(g) * k],
              P = [f(a, R * 0.76), f(b, R * 0.76), f(b, R), f(a, R)];
            s < 0 ? m.quad(...P, L.concrete, t, 0.9) : m.quad(P[1], P[0], P[3], P[2], L.concrete, t, 0.9);
            s < 0
              ? m.tri([s * l - 0.002, y, z], f(b, R * 0.77), f(a, R * 0.77), L.flat, [34, 32, 32], 0.6)
              : m.tri([s * l + 0.002, y, z], f(a, R * 0.77), f(b, R * 0.77), L.flat, [34, 32, 32], 0.6);
          }
      };
    one(R, -0.62);
    one(R, 0);
    if (q % 3) one(R, 0.62);
    if (q % 2) one(R * 2.72, -0.31);
  },
  logs(m, r, q) {
    const n = 5 + (q % 4);
    for (let i = 0; i < n; i++) {
      const z = -0.32 + (i % 4) * 0.2 + r() * 0.05,
        y = 0.07 + Math.floor(i / 4) * 0.15,
        l = 1.4 + r() * 0.45;
      m.pole(
        [-l, y, z + (r() - 0.5) * 0.12],
        [l, y, z + (r() - 0.5) * 0.12],
        0.045 + r() * 0.03,
        L.bark,
        dim(q & 1 ? [206, 178, 128] : [170, 136, 104], 0.85 + r() * 0.25),
        6,
      );
    }
  },
  laari(m, r, q) {
    LAARI(m, r, q);
  },
  umbrella(m, r, q) {
    // somebody selling from a cloth on the ground, under a big umbrella
    const a = PLASTIC[q % 5],
      b = q % 3 ? [240, 236, 226] : PLASTIC[(q + 2) % 5];
    parasol(m, 0.25, -0.45, 1.25, 1.75, 0.45, [a, b]);
    m.quad(
      [-1.0, 0.03, 0.6],
      [1.0, 0.03, 0.6],
      [1.0, 0.03, -0.25],
      [-1.0, 0.03, -0.25],
      L.flat,
      pick(r, [
        [196, 180, 150],
        [60, 100, 150],
        [190, 170, 60],
      ]),
      0.9,
    );
    const F = Object.values(FRUIT);
    for (let i = 0; i < 4; i++) {
      const x = -0.72 + i * 0.48;
      m.lathe(
        [
          [0.2, 0.03],
          [0.25, 0.14],
          [0.22, 0.13],
        ],
        x,
        0.22,
        10,
        L.hay,
        [214, 176, 120],
      );
      pileOf(m, x, 0.1, 0.22, 0.2, 0.17, F[(q + i * 2) % F.length], r, 0.042);
    }
    m.fine(() => {
      m.box(0.78, 0.98, 0.03, 0.22, -0.2, 0, L.metal, [190, 60, 50]);
      m.box(0.72, 1.04, 0.22, 0.24, -0.24, 0.04, L.metal, STEEL);
    });
  },
  bin(m, r, q) {
    // the town's green and blue bins, tipping in their frame
    for (const [x, t] of [
      [-0.38, [52, 140, 70]],
      [0.38, [40, 96, 170]],
    ]) {
      for (const s of [-0.29, 0.29]) m.pole([x + s, 0, 0], [x + s, 0.98, 0], 0.02, L.metal, IRON, 4);
      m.lathe(
        [
          [0.17, 0.24],
          [0.24, 0.92],
          [0.255, 0.93],
          [0.255, 0.97],
          [0.225, 0.95],
          [0.2, 0.6],
          [0, 0.58],
        ],
        x,
        0,
        12,
        L.flat,
        t,
      );
    }
    scraps(m, r, 7 + (q % 8), 0.9);
  },
  dp(m, r, q) {
    // transformer between two poles
    const C = [206, 202, 194],
      G = [124, 132, 134];
    for (const s of [-1, 1]) m.box(s * 1.15 - 0.11, s * 1.15 + 0.11, 0, 8.6, -0.13, 0.13, L.concrete, C, { ao0: 0.7, skip: 'u' });
    for (const y of [2.75, 5.9, 7.2, 8.35]) m.box(-1.45, 1.45, y, y + 0.09, -0.05, 0.05, L.metal, G);
    for (const z of [-0.36, 0.36]) m.box(-1.3, 1.3, 2.72, 2.8, z - 0.04, z + 0.04, L.metal, G);
    m.box(-0.52, 0.52, 2.84, 3.86, -0.34, 0.34, L.metal, [150, 158, 160], { ao0: 0.8 });
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        m.box(-0.44 + i * 0.2, -0.38 + i * 0.2, 2.98, 3.72, s * 0.34 - 0.13, s * 0.34 + 0.13, L.metal, [138, 146, 148], { skip: 'u' });
    m.box(-0.3, 0.3, 4.06, 4.3, -0.12, 0.12, L.metal, [150, 158, 160]);
    for (const x of [-0.32, 0, 0.32]) {
      m.lathe(
        [
          [0.05, 3.86],
          [0.075, 3.92],
          [0.05, 3.98],
          [0.075, 4.04],
          [0.04, 4.12],
          [0, 4.14],
        ],
        x,
        -0.15,
        7,
        L.flat,
        [120, 60, 44],
      );
      m.fine(() => m.pole([x, 4.1, -0.15], [x * 2.6, 5.9, 0], 0.012, L.flat, IRON, 3));
    }
    for (const x of [-1.0, 0, 1.0])
      for (const y of [6.0, 8.44])
        m.lathe(
          [
            [0.03, y],
            [0.06, y + 0.06],
            [0.035, y + 0.1],
            [0.06, y + 0.14],
            [0, y + 0.18],
          ],
          x,
          0,
          7,
          L.flat,
          [236, 234, 228],
        );
    m.box(0.72, 1.02, 1.25, 1.95, 0.13, 0.34, L.metal, [176, 180, 178]);
    m.box(-0.4, 0.1, 1.9, 2.3, 0.1, 0.12, L.flat, [240, 210, 40], { skip: 'b' });
    m.fine(() => {
      m.tri([-0.27, 1.98, 0.125], [-0.03, 1.98, 0.125], [-0.15, 2.22, 0.125], L.flat, [190, 30, 30]);
      m.box(-0.42, 0.12, 1.86, 1.9, 0.09, 0.12, L.flat, IRON);
    });
    m.box(-0.4, 0.1, 1.88, 2.32, 0.09, 0.1, L.flat, IRON);
  },
  bench(m, r, q) {
    // cement bench
    const t = pick(r, [
      [232, 224, 210],
      [240, 214, 180],
      [206, 222, 226],
    ]);
    for (const s of [-1, 1]) m.box(s * 0.62 - 0.06, s * 0.62 + 0.06, 0, 0.4, -0.2, 0.18, L.concrete, t, { ao0: 0.65 });
    m.box(-0.85, 0.85, 0.4, 0.47, -0.22, 0.24, L.concrete, t, { lt: L.floor });
    m.box(-0.85, 0.85, 0.47, 0.92, -0.27, -0.2, L.concrete, q > 199 ? [240, 238, 232] : t);
    // given by a shop, whose name stood on the back once
    if (q > 199)
      for (const [y0, y1, c, w] of [
        [0.5, 0.6, [188, 52, 44], 0.85],
        [0.66, 0.8, [188, 52, 44], 0.5],
        [0.84, 0.88, [40, 84, 150], 0.36],
      ])
        m.quad([-w, y0, -0.195], [w, y0, -0.195], [w, y1, -0.195], [-w, y1, -0.195], L.flat, c, 0.95);
  },
  cricket(m, r) {
    // three stumps and a brick at the other end
    for (const x of [-0.11, 0, 0.11]) m.pole([x, 0, -8], [x, 0.71, -8], 0.018, L.planks, [226, 190, 140], 5);
    m.box(-0.13, 0.13, 0.71, 0.725, -8.01, -7.99, L.planks, [226, 190, 140]);
    for (let i = 0; i < 4; i++) m.box(-0.11, 0.11, i * 0.075, (i + 1) * 0.075, 7.94, 8.06, L.brick, WHITE, { skip: 'u' });
    m.quad([-0.7, 0.028, -6.9], [0.7, 0.028, -6.9], [0.7, 0.028, -6.96], [-0.7, 0.028, -6.96], L.flat, [240, 236, 226]);
  },
  otlo(m, r, q) {
    // platform to sit on round a tree
    const R = 1.9 + (q % 3) * 0.3,
      h = 0.46,
      t = pick(r, [
        [246, 236, 214],
        [240, 206, 160],
        [214, 228, 226],
      ]),
      b = pick(r, [
        [176, 84, 62],
        [70, 110, 140],
        [196, 130, 60],
      ]),
      o = { ao: y => 0.66 + Math.min(y, 0.34) };
    m.lathe(
      [
        [R, 0],
        [R, h - 0.1],
      ],
      0,
      0,
      20,
      L.plaster,
      t,
      o,
    );
    m.lathe(
      [
        [R + 0.06, h - 0.1],
        [R + 0.06, h],
      ],
      0,
      0,
      20,
      L.plaster,
      b,
    );
    m.lathe(
      [
        [R + 0.06, h],
        [0.75, h + 0.01],
      ],
      0,
      0,
      20,
      L.floor,
      [236, 228, 214],
    );
    m.lathe(
      [
        [0.75, h + 0.01],
        [0.75, h + 0.1],
        [0.62, h + 0.1],
        [0.62, h - 0.05],
        [0, h - 0.05],
      ],
      0,
      0,
      14,
      L.plaster,
      b,
    );
    m.lathe(
      [
        [R + 0.06, h - 0.1],
        [R, h - 0.1],
      ],
      0,
      0,
      20,
      L.plaster,
      dim(b, 0.6),
      { ao: () => 0.6 },
    );
  },
  tyres(m, r, q) {
    const n = 2 + (q % 3);
    for (let i = 0; i < n; i++) tyre(m, (r() - 0.5) * 0.08, i * 0.165, (r() - 0.5) * 0.08, 0.32);
    m.fine(() => m.sub(0.55, 0, 0.1, r() * 3, () => tyre(m, 0, 0, 0, 0.3)));
  },
  tanker(m, r, q) {
    // water tanker without its tractor
    const t = pick(r, [
        [36, 104, 170],
        [214, 214, 210],
        [60, 130, 90],
      ]),
      R = 0.78,
      y = 1.52,
      l = 1.6;
    m.pole([0, y, -l], [0, y, l], R, L.metal, t, 14);
    for (const s of [-1, 1])
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283,
          b = ((i + 1) / 14) * 6.283,
          f = g => [Math.cos(g) * R, y + Math.sin(g) * R, s * l];
        s > 0 ? m.tri([0, y, l + 0.12], f(a), f(b), L.metal, dim(t, 0.94), 0.95) : m.tri([0, y, -l - 0.12], f(b), f(a), L.metal, dim(t, 0.94), 0.95);
      }
    m.box(-0.5, 0.5, 0.62, 0.78, -l, l + 0.3, L.metal, IRON);
    for (const s of [-1, 1]) {
      m.sub(s * 0.84, 0, -0.35, Math.PI / 2, () => tyred(m, 0, 0.42, -0.12, 0.12, 0.42, [42, 40, 42], [200, 60, 40], 16));
    }
    m.pole([0, 0.68, l + 0.2], [0, 0.3, l + 1.2], 0.05, L.metal, IRON, 5);
    m.pole([0, 0.3, l + 1.1], [0, 0, l + 1.1], 0.035, L.metal, IRON, 5);
    m.lathe(
      [
        [0.25, y + R - 0.05],
        [0.25, y + R + 0.14],
        [0.28, y + R + 0.15],
        [0, y + R + 0.2],
      ],
      0,
      0.3,
      10,
      L.metal,
      dim(t, 0.8),
    );
    m.box(-0.06, 0.06, 0.95, 1.05, -l - 0.3, -l - 0.05, L.metal, [200, 160, 60]);
  },
};
// a big umbrella on a stick: R wide, its edge y high, its top so much higher, in stripes of these colours
function parasol(m, x, z, R, y, up, colours, n = 8) {
  const at = i => [x + Math.cos((i / n) * 6.283) * R, y, z + Math.sin((i / n) * 6.283) * R],
    low = p => [p[0], y - 0.13, p[2]],
    C = [x, y + up, z];
  m.pole([x, 0, z], [x, y + up + 0.05, z], 0.022, L.metal, STEEL, 5);
  for (let i = 0; i < n; i++) {
    const A = at(i + 1),
      B = at(i),
      t = colours[(i + 1) % colours.length];
    m.tri(A, B, C, L.flat, t, 1);
    m.tri(B, A, C, L.flat, dim(t, 0.6), 0.6);
    m.quad(low(A), low(B), B, A, L.flat, dim(t, 0.92), 0.95);
    m.quad(low(B), low(A), A, B, L.flat, dim(t, 0.6), 0.7);
  }
}
const LAARI = (m, r, q) => {
  // four-wheeled handcart; q decides what is sold from it
  const kind = q % 10,
    w = 0.92,
    d = 0.5,
    y = 0.82,
    wood = pick(r, [
      [150, 104, 70],
      [60, 104, 140],
      [70, 130, 90],
      [170, 80, 50],
    ]),
    roof = pick(r, [
      [206, 60, 50],
      [40, 100, 170],
      [240, 190, 50],
      [60, 140, 90],
      [236, 232, 222],
    ]);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      tyred(m, a * (w - 0.18), 0.27, b * d + b * 0.055 - 0.028, b * d + b * 0.055 + 0.028, 0.27, [48, 46, 48], STEEL, 12);
      m.box(a * (w - 0.14) - 0.03, a * (w - 0.14) + 0.03, 0.27, y - 0.06, b * (d - 0.04) - 0.03, b * (d - 0.04) + 0.03, L.planks, wood, { skip: 'u' });
    }
  if (kind === 9) {
    // ice cream: a closed box, white and blue
    m.box(-w, w, 0.42, 1.12, -d, d, L.plaster, [240, 244, 246], { ao0: 0.8 });
    m.box(-w - 0.01, w + 0.01, 0.62, 0.86, -d - 0.01, d + 0.01, L.plaster, [40, 120, 190], { skip: 'tu' });
    m.box(-0.3, 0.3, 1.12, 1.17, -0.3, 0.3, L.metal, STEEL);
  } else {
    m.box(-w, w, y - 0.07, y, -d, d, L.planks, wood, { ao0: 0.85 });
    m.box(-w, w, y - 0.32, y - 0.07, d - 0.02, d, L.planks, dim(wood, 0.9), { skip: 'tu' });
    m.box(-w, w, y - 0.32, y - 0.07, -d, -d + 0.02, L.planks, dim(wood, 0.9), { skip: 'tu' });
  }
  // the roof: a sheet or cloth on four sticks
  const h = 2.02;
  if (q & 128)
    parasol(
      m,
      0.3,
      0.1,
      1.75,
      2.05,
      0.62,
      [
        [206, 176, 150],
        [170, 92, 60],
        [120, 112, 112],
        [214, 190, 164],
      ],
      12,
    );
  else if (kind !== 8 || q & 16) {
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        m.pole([a * (w - 0.04), y - 0.1, b * (d - 0.04)], [a * (w - 0.04), h + (b < 0 ? 0.12 : 0), b * (d - 0.04)], 0.016, L.metal, [150, 150, 154], 4);
    const A = [-w - 0.16, h - 0.04, d + 0.28],
      B = [w + 0.16, h - 0.04, d + 0.28],
      C = [w + 0.16, h + 0.16, -d - 0.16],
      D = [-w - 0.16, h + 0.16, -d - 0.16],
      n = q & 32 ? 6 : 1;
    for (let i = 0; i < n; i++) {
      const f = (P, Q, k) => P.map((v, j) => v + (Q[j] - v) * k),
        t = n > 1 && i & 1 ? [240, 236, 226] : roof,
        a = f(A, B, i / n),
        b = f(A, B, (i + 1) / n),
        c = f(D, C, (i + 1) / n),
        e = f(D, C, i / n),
        lo = p => [p[0], p[1] - 0.17, p[2] + 0.02];
      m.quad(a, b, c, e, L.flat, t, 1);
      m.quad(e, c, b, a, L.flat, dim(t, 0.62), 0.6);
      m.quad(lo(a), lo(b), b, a, L.flat, dim(t, 0.94), 0.95);
      m.quad(lo(b), lo(a), a, b, L.flat, dim(t, 0.6), 0.6);
    }
  }
  const F = FRUIT,
    heaps = L_ =>
      L_.forEach((t, i) => pileOf(m, -w + 0.22 + ((i % 5) * (2 * w - 0.4)) / 4, y, (i < 5 ? 0.24 : -0.2) + 0.02, 0.19, i < 5 ? 0.16 : 0.24, t, r, 0.043));
  if (kind < 2) heaps([F.red, F.green, F.purple, F.tan, F.white, F.pink, F.green, F.tan, F.red, F.yellow]);
  else if (kind < 4) {
    heaps([F.orange, F.apple, F.yellow, F.orange, F.green, F.apple, F.orange, F.yellow, F.apple, F.orange]);
    m.fine(() => {
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 7; k++)
          both(
            m,
            [-0.6 + i * 0.6 + Math.cos(k) * 0.04, 1.72, Math.sin(k) * 0.05],
            [-0.6 + i * 0.6 + Math.cos(k + 0.6) * 0.04, 1.72, Math.sin(k + 0.6) * 0.05],
            [-0.6 + i * 0.6 + Math.cos(k) * 0.12, 1.5, Math.sin(k) * 0.13],
            L.flat,
            [236, 200, 60],
            0.95,
          );
    });
  } else if (kind === 4 || kind === 5) {
    // hot snacks: a glass case, a stove with a wide pan, a gas bottle below
    m.box(-w + 0.04, -0.1, y, y + 0.05, -d + 0.08, d - 0.08, L.metal, STEEL);
    m.box(-w + 0.04, -0.1, y + 0.5, y + 0.54, -d + 0.08, d - 0.08, L.metal, [200, 60, 40]);
    m.quad(
      [-w + 0.05, y + 0.05, d - 0.09],
      [-0.11, y + 0.05, d - 0.09],
      [-0.11, y + 0.5, d - 0.09],
      [-w + 0.05, y + 0.5, d - 0.09],
      L.lit,
      [224, 176, 90],
      0.8,
    );
    m.fine(() => {
      for (let i = 0; i < 10; i++)
        ball(m, -w + 0.14 + (i % 5) * 0.15, y + 0.1 + (i > 4) * 0.2, d - 0.05, 0.055, dim(i > 4 ? [206, 130, 50] : [226, 190, 110], 0.9 + r() * 0.2), 5);
    });
    m.box(0.1, 0.62, y, y + 0.2, -0.26, 0.26, L.metal, [70, 70, 74]);
    m.lathe(
      [
        [0.1, y + 0.2],
        [0.27, y + 0.29],
        [0.3, y + 0.35],
        [0.26, y + 0.34],
        [0, y + 0.27],
      ],
      0.36,
      0,
      12,
      L.metal,
      [90, 88, 90],
    );
    m.lathe(
      [
        [0.15, 0.2],
        [0.17, 0.26],
        [0.17, 0.6],
        [0.12, 0.7],
        [0.05, 0.74],
        [0, 0.75],
      ],
      0.45,
      0,
      10,
      L.flat,
      [196, 40, 40],
    );
  } else if (kind === 6) {
    // tea: kettle on a stove, jars of biscuits, glasses
    m.box(-0.7, -0.2, y, y + 0.18, -0.22, 0.22, L.metal, [80, 80, 84]);
    m.lathe(
      [
        [0.15, y + 0.18],
        [0.2, y + 0.24],
        [0.2, y + 0.38],
        [0.08, y + 0.48],
        [0.03, y + 0.52],
        [0, y + 0.53],
      ],
      -0.45,
      0,
      11,
      L.flat,
      STEEL,
      { shine: 1 },
    );
    m.pole([-0.27, y + 0.28, 0.02], [-0.12, y + 0.42, 0.04], 0.02, L.metal, STEEL, 5);
    for (let i = 0; i < 4; i++) {
      m.lathe(
        [
          [0.08, y],
          [0.09, y + 0.03],
          [0.09, y + 0.2],
          [0.07, y + 0.23],
        ],
        0.1 + i * 0.21,
        -0.18,
        9,
        L.flat,
        dim([226, 180, 110], 0.85 + r() * 0.3),
      );
      m.lathe(
        [
          [0.075, y + 0.23],
          [0.08, y + 0.27],
          [0, y + 0.28],
        ],
        0.1 + i * 0.21,
        -0.18,
        9,
        L.flat,
        pick(r, PLASTIC),
      );
    }
    m.fine(() => {
      for (let i = 0; i < 12; i++)
        m.lathe(
          [
            [0.024, y],
            [0.032, y + 0.08],
            [0, y + 0.065],
          ],
          0.05 + (i % 6) * 0.1,
          0.16 + (i > 5) * 0.12,
          6,
          L.flat,
          [206, 150, 100],
        );
    });
  } else if (kind === 7) {
    // sugar cane juice: green press with its wheel, canes leaning
    m.box(-0.5, 0.0, y, y + 0.72, -0.24, 0.24, L.metal, [40, 130, 70]);
    m.box(-0.42, -0.08, y + 0.32, y + 0.5, 0.24, 0.26, L.metal, STEEL);
    wheel(m, 0.1, y + 0.4, 0, 0.36, [200, 60, 40], 6, 0.025);
    for (let i = 0; i < 9; i++)
      m.pole(
        [0.5 + r() * 0.3, y - 0.3, -d + 0.1 + r() * 0.2],
        [0.42 + r() * 0.45, y + 1.15 + r() * 0.2, -d + 0.05 + r() * 0.2],
        0.018,
        L.flat,
        dim([176, 160, 84], 0.85 + r() * 0.3),
        5,
      );
    m.fine(() => {
      for (let i = 0; i < 5; i++)
        m.lathe(
          [
            [0.03, y],
            [0.042, y + 0.12],
            [0, y + 0.1],
          ],
          0.42 + (i % 3) * 0.12,
          0.2 + (i > 2) * 0.12,
          7,
          L.flat,
          [214, 224, 190],
        );
    });
  } else if (kind === 8) {
    // tender coconuts
    for (let i = 0; i < 15; i++) {
      const j = i < 9 ? 0 : i < 14 ? 1 : 2;
      ball(
        m,
        -0.62 + (i < 9 ? i % 5 : i - 9) * 0.3 + j * 0.12,
        y + 0.12 + j * 0.2,
        i < 5 ? 0.2 : i < 9 ? -0.12 : 0.05,
        0.145,
        dim([110, 150, 62], 0.82 + r() * 0.3),
        7,
      );
    }
  }
  m.fine(() => {
    if (kind !== 9) m.box(w - 0.28, w - 0.06, y, y + 0.04, 0.1, 0.32, L.metal, STEEL); // scale
  });
};

/* ---------- at the big crossings ---------- */
const TARP = [
  [132, 118, 88],
  [44, 104, 74],
  [58, 92, 140],
  [150, 120, 70],
];
const TINS = [
  [176, 84, 66],
  [110, 128, 142],
  [150, 146, 136],
];
// a tarpaulin over a row of poles, sagging between them: x from -w to w, front edge at height a, back edge at height b
const awning = (m, r, w, z0, z1, a, b, bays, t) => {
  const n = bays * 4,
    k = 3,
    P = Array.from({ length: k + 1 }, (_, j) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n,
          v = j / k,
          edge = j === 0 || j === k ? 0.5 : 1;
        return [
          -w + 2 * w * u,
          a + (b - a) * v - 0.15 * edge * Math.sin(Math.PI * ((u * bays) % 1)) - 0.05 * Math.sin(Math.PI * v) + (r() - 0.5) * 0.04,
          z0 + (z1 - z0) * v + (j ? 0 : (r() - 0.5) * 0.1),
        ];
      }),
    );
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n; i++) {
      const q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]],
        c = dim(t, 0.9 + ((i * 7 + j * 3) % 5) * 0.04);
      m.quad(...q, L.lipan, c, 1);
      m.quad(q[3], q[2], q[1], q[0], L.lipan, dim(c, 0.6), 0.55);
    }
  // the edge hangs down in front
  for (let i = 0; i < n; i++) {
    const [p, q] = [P[0][i], P[0][i + 1]],
      lo = ([x, y, z], e) => [x, y - 0.16 - e, z + 0.01],
      e0 = 0.05 * Math.abs(Math.sin(i * 1.7)),
      e1 = 0.05 * Math.abs(Math.sin((i + 1) * 1.7));
    m.quad(lo(p, e0), lo(q, e1), q, p, L.lipan, dim(t, 0.92), 0.95);
    m.quad(lo(q, e1), lo(p, e0), p, q, L.lipan, dim(t, 0.55), 0.6);
  }
};
// a block lying any way it fell: middle, size, turned, tipped
const lump = (m, x, y, z, w, h, d, a, e, l, t) => {
  const ca = Math.cos(a),
    sa = Math.sin(a),
    ce = Math.cos(e),
    se = Math.sin(e),
    c = (u, v, k) => {
      const X = u * w,
        Y = v * h * ce - k * d * se,
        Z = v * h * se + k * d * ce;
      return [x + X * ca + Z * sa, y + Y, z - X * sa + Z * ca];
    },
    q = (...i) => m.quad(...i.map(n => c(n & 1 ? 0.5 : -0.5, n & 2 ? 0.5 : -0.5, n & 4 ? 0.5 : -0.5)), l, t, [0.75, 0.75, 1, 1]);
  q(4, 5, 7, 6);
  q(1, 0, 2, 3);
  q(5, 1, 3, 7);
  q(0, 4, 6, 2);
  q(6, 7, 3, 2);
};
Object.assign(THING, {
  // a seller's shed of poles and tarpaulin with a cabin at one end. q % 3: 0 snacks and fruit, 1 clothes, 2 tea; then 4 colours of the
  // tarpaulin, 3 of the cabin and from 48 on a cabin of old cloth in a wooden frame
  stall(m, r, q) {
    const w = 2.7,
      d = 1.35,
      kind = q % 3,
      h = 2.2;
    for (const [x, z, y] of [
      [-w, d, h],
      [0, d + 0.06, h + 0.03],
      [w, d, h],
      [-w, -d, h + 0.42],
      [0, -d, h + 0.46],
      [w, -d, h + 0.42],
    ])
      m.pole([x + (r() - 0.5) * 0.16, 0, z], [x, y, z + (r() - 0.5) * 0.08], 0.036, L.bark, [168, 142, 112], 5);
    awning(m, r, w + 0.35, d + 0.75, -d - 0.25, h - 0.12, h + 0.46, 2, TARP[(q >> 2) % 4]);
    // back of old cloth and sheets
    m.quad([-w, 0.05, -d], [w, 0.05, -d], [w, h + 0.3, -d], [-w, h + 0.3, -d], L.lipan, [120, 112, 100], [0.5, 0.5, 0.7, 0.7]);
    m.quad([w, 0.05, -d - 0.02], [-w, 0.05, -d - 0.02], [-w, h + 0.3, -d - 0.02], [w, h + 0.3, -d - 0.02], L.sheet, [150, 140, 126], 0.8);
    // cabin that can be locked at night
    if (q < 48) m.box(-w - 1.25, -w - 0.02, 0.12, 2.15, -d, d - 0.25, L.tin, TINS[(q >> 4) % 3], { ao0: 0.7 });
    else {
      m.box(-w - 1.25, -w - 0.02, 0.12, 2.15, -d, d - 0.25, L.lipan, [206, 200, 188], { ao0: 0.7 });
      for (const x of [-w - 1.25, -w - 0.02]) for (const z of [-d, d - 0.25]) m.box(x - 0.05, x + 0.05, 0, 2.2, z - 0.05, z + 0.05, L.planks, [150, 66, 48]);
      for (const y of [0.12, 1.1, 2.1]) m.box(-w - 1.3, -w + 0.03, y, y + 0.07, d - 0.27, d - 0.2, L.planks, [150, 66, 48]);
    }
    m.box(-w - 1.3, -w + 0.03, 2.15, 2.21, -d - 0.05, d - 0.05, L.tin, [150, 140, 130]);
    m.box(-w - 1.1, -w - 0.2, 0.85, 1.85, d - 0.25, d - 0.235, L.flat, [38, 34, 34], { skip: 'b' });
    if (kind === 0) {
      // rows of packets on strings, fruit and biscuits on planks
      m.box(-w + 0.1, w - 0.1, 0.62, 0.67, -0.55, 0.95, L.planks, [150, 118, 86], { ao0: 0.6 });
      for (const x of [-w + 0.3, 0, w - 0.3])
        for (const z of [-0.4, 0.8]) m.box(x - 0.04, x + 0.04, 0, 0.62, z - 0.04, z + 0.04, L.planks, [130, 100, 74], { skip: 'tu' });
      rack(m, -w + 0.15, w - 0.15, 0.7, 2.1, -d + 0.05, 4, BRIGHT, r, { w: 0.2, h: 0.8, k: 0.7 });
      crates(m, -w + 0.25, 0.4, 0.62, 0.95, r, VEG);
      for (let i = 0; i < 5; i++) {
        const x = 0.62 + (i % 3) * 0.62,
          y = 0.67 + (i > 2 ? 0.24 : 0);
        m.box(x - 0.28, x + 0.28, y, y + 0.23, 0.2, 0.75, L.flat, pick(r, FOOD), { ao0: 0.75 });
      }
      hang(m, -w + 0.15, w - 0.15, h - 0.16, d - 0.02, r, BRIGHT, { strips: 1, h: 1.0, step: 0.2, w: 0.13 });
      hang(m, -w + 0.15, w - 0.15, h - 0.1, d - 0.35, r, BRIGHT, { strips: 1, h: 0.8, step: 0.26, w: 0.12 });
    } else if (kind === 1) {
      rack(m, -w + 0.15, w - 0.15, 0.3, 1.5, -d + 0.05, 3, SILK, r, { w: 0.34, h: 0.7, k: 0.65 });
      m.box(-w + 0.3, w - 0.3, 0.35, 0.42, -0.4, 0.9, L.planks, [150, 118, 86], { ao0: 0.6 });
      m.fine(() => {
        for (let i = 0; i < 26; i++) {
          const x = -w + 0.45 + r() * (2 * w - 0.9),
            z = -0.3 + r() * 1.1;
          m.box(x - 0.13, x + 0.13, 0.42, 0.45 + r() * 0.1, z - 0.1, z + 0.1, L.lit, pick(r, SILK), { skip: 'u' });
        }
      });
      hang(m, -w + 0.1, w - 0.1, h - 0.1, d + 0.02, r, SILK, { h: 1.05, step: 0.44, w: 0.4 });
      hang(m, -w + 0.2, w - 0.2, h + 0.05, -0.1, r, SILK, { h: 1.0, step: 0.5, w: 0.42 });
    } else {
      // hearth of mud with a kettle, glasses, two benches for the guests
      m.box(-0.75, 0.55, 0, 0.72, 0.1, 0.75, L.lipan, [190, 150, 116], { ao0: 0.7 });
      for (const [x, k] of [
        [-0.4, 1],
        [0.2, 0.8],
      ])
        m.lathe(
          [
            [0.19 * k, 0.74],
            [0.22 * k, 0.84],
            [0.16 * k, 0.98],
            [0.05, 1.03],
            [0, 1.05],
          ],
          x,
          0.42,
          12,
          L.metal,
          STEEL,
        );
      rack(m, -w + 0.15, w - 0.15, 0.9, 1.9, -d + 0.05, 2, FOOD, r, { w: 0.18, h: 0.6 });
      plank(m, -w + 0.2, -0.95, 0, d + 0.55);
      plank(m, 0.8, w - 0.2, 0, d + 0.5);
      stool(m, 1.5, 0, -0.3, [190, 50, 50]);
    }
  },
  // what is left of a wall or a road that was broken up: lumps of concrete, bricks, earth
  rubble(m, r, q) {
    const R = 1.9 + (q % 4) * 0.25,
      up = mound(m, 0, 0, R, 0.42 + (q % 3) * 0.12, L.soil, [206, 190, 170], r, 16);
    for (let i = 0; i < 15; i++) {
      const a = r() * 6.283,
        e = Math.sqrt(r()) * R * 0.95,
        x = Math.cos(a) * e,
        z = Math.sin(a) * e,
        k = 0.3 + r() * 0.65;
      lump(
        m,
        x,
        up(x, z) + 0.05 + r() * 0.14,
        z,
        k * 1.5,
        0.12 + r() * 0.16,
        k,
        r() * 6.28,
        (r() - 0.5) * 0.9,
        L.concrete,
        dim([214, 206, 196], 0.72 + r() * 0.34),
      );
    }
    m.fine(() => {
      for (let i = 0; i < 46; i++) {
        const a = r() * 6.283,
          e = (0.3 + r() * 0.95) * R,
          x = Math.cos(a) * e,
          z = Math.sin(a) * e,
          k = 0.07 + r() * 0.13,
          brick = r() < 0.35;
        lump(
          m,
          x,
          Math.max(up(x, z), 0) + 0.03,
          z,
          k * 1.6,
          k * 0.8,
          k,
          r() * 6.28,
          (r() - 0.5) * 1.4,
          brick ? L.brick : L.concrete,
          brick ? WHITE : dim([210, 202, 190], 0.7 + r() * 0.35),
        );
      }
    });
    scraps(m, r, 14, R + 0.8);
  },
  // big board for adverts on steel legs; q = which picture, 3 = the paper has gone but for one corner
  hoarding(m, r, q, sign) {
    const torn = q % 4 === 3,
      w = 3.05,
      y0 = 2.1,
      y1 = y0 + 2.95,
      n = 4;
    for (let i = 0; i < n; i++) {
      const x = -w + 0.35 + ((2 * w - 0.7) * i) / (n - 1);
      m.box(x - 0.05, x + 0.05, 0, y1 - 0.1, -0.16, -0.06, L.metal, [78, 76, 76], { skip: 'u' });
      m.pole([x, 0, -1.5], [x, y0 + 1.7, -0.14], 0.03, L.metal, [84, 80, 78], 4);
    }
    m.box(-w, w, y0, y1, -0.06, 0, L.sheet, [66, 68, 72], { ao0: 0.9 });
    if (torn) {
      m.quad([-w + 0.1, y1 - 1.7, 0.012], [-w + 1.5, y1 - 0.9, 0.012], [-w + 3.2, y1 - 0.08, 0.012], [-w + 0.1, y1 - 0.08, 0.012], L.flat, [222, 216, 220]);
      m.tri([-w + 0.1, y1 - 0.5, 0.02], [-w + 1.2, y1 - 0.08, 0.02], [-w + 0.1, y1 - 0.08, 0.02], L.flat, [132, 60, 120]);
    } else sign('hoard' + (q % 4), 0, (y0 + y1) / 2, 0.012, 2 * w - 0.1, y1 - y0 - 0.08, m);
  },
  // drinking trough for the cattle under a small roof
  trough(m) {
    const w = 1.8,
      d = 0.7,
      t = [240, 240, 234];
    m.box(-w, w, 0, 0.85, d - 0.16, d, L.plaster, t, { ao0: 0.6 });
    m.box(-w, w, 0, 0.85, -d, -d + 0.16, L.plaster, t, { ao0: 0.6 });
    for (const s of [-1, 1]) m.box(s > 0 ? w - 0.16 : -w, s > 0 ? w : -w + 0.16, 0, 0.85, -d + 0.16, d - 0.16, L.plaster, t, { ao0: 0.6 });
    m.quad([-w + 0.16, 0.68, d - 0.16], [w - 0.16, 0.68, d - 0.16], [w - 0.16, 0.68, -d + 0.16], [-w + 0.16, 0.68, -d + 0.16], L.glass, [0, 0, 0]);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        m.pole([x * (w + 0.1), 0, z * (d + 0.25)], [x * (w + 0.1), z > 0 ? 2.5 : 2.3, z * (d + 0.25)], 0.035, L.metal, [150, 146, 140], 5);
    const [A, B, C, D] = [
      [-w - 0.45, 2.55, d + 0.6],
      [w + 0.45, 2.55, d + 0.6],
      [w + 0.45, 2.27, -d - 0.6],
      [-w - 0.45, 2.27, -d - 0.6],
    ];
    m.quad(A, B, C, D, L.tin, [196, 190, 180]);
    m.quad(D, C, B, A, L.tin, [120, 116, 110], 0.6);
    m.box(-0.5, 0.5, 2.6, 2.68, -0.2, 0.2, L.flat, [120, 116, 110]);
  },
  // six metres of green netting on white posts, as round gardens and nurseries
  net(m, r, q) {
    const t = [58, 136, 104],
      n = 8;
    for (const x of [-3, 0]) m.box(x - 0.08, x + 0.08, 0, 1.25, -0.08, 0.08, L.concrete, [232, 230, 222], { ao0: 0.7 });
    const P = Array.from({ length: n + 1 }, (_, i) => [
      -3 + (6 * i) / n,
      1.12 - 0.12 * Math.abs(Math.sin((i / n) * 6.283)) + (r() - 0.5) * 0.1,
      0.09 + Math.sin(i * 1.3 + q) * 0.07,
    ]);
    for (let i = 0; i < n; i++) {
      const [a, b] = [P[i], P[i + 1]],
        g = dim(t, 0.85 + r() * 0.3);
      m.quad([a[0], -0.05, a[2]], [b[0], -0.05, b[2]], b, a, L.lipan, g, [0.75, 0.75, 1, 1]);
      m.quad([b[0], -0.05, b[2] - 0.01], [a[0], -0.05, a[2] - 0.01], [a[0], a[1], a[2] - 0.01], [b[0], b[1], b[2] - 0.01], L.lipan, dim(g, 0.8), 0.8);
    }
  },
  // white iron gate between red posts, sheets with green cloth on both sides
  irongate(m) {
    const w = 2.3,
      t = [238, 238, 234];
    for (const s of [-1, 1]) {
      m.box(s * (w + 0.14) - 0.14, s * (w + 0.14) + 0.14, 0, 1.95, -0.14, 0.14, L.plaster, [186, 74, 60], { ao0: 0.7 });
      m.box(s * (w + 0.14) - 0.18, s * (w + 0.14) + 0.18, 1.95, 2.05, -0.18, 0.18, L.plaster, [240, 236, 226]);
      const [a, b] = s < 0 ? [-w - 4, -w - 0.28] : [w + 0.28, w + 4];
      m.box(a, b, 0.05, 1.75, -0.03, 0.03, L.lipan, [50, 118, 88], { ao0: 0.75 });
      m.box(a, b, 1.75, 1.8, -0.04, 0.04, L.metal, [120, 124, 128], { skip: 'u' });
    }
    for (const y of [0.18, 0.95, 1.62]) m.box(-w, w, y, y + 0.05, -0.025, 0.025, L.flat, t);
    for (const x of [-w, -0.03, 0.03, w]) m.box(x - 0.03, x + 0.03, 0.12, 1.7, -0.03, 0.03, L.flat, t);
    pickets(m, -w + 0.1, w - 0.1, 0.18, 1.66, 0, t, 0.16, 0.012);
  },
  // bougainvillea in flower: green below, all pink on top
  bougain(m, r, q) {
    const R = 2.1 + (q % 4) * 0.2,
      h = 3.2 + (q % 3) * 0.3,
      leaf = (big, n) => {
        for (let i = 0; i < n; i++) {
          const a = r() * 6.283,
            u = r(),
            e = Math.pow(u, 0.6) * 1.45,
            k = 0.8 + r() * 0.28,
            x = Math.cos(a) * Math.cos(e) * R * k,
            y = 0.35 + (h - 0.35) * (0.12 + 0.88 * Math.sin(e)) * k,
            z = Math.sin(a) * Math.cos(e) * R * k,
            s = big * (0.7 + r() * 0.6),
            b = r() * 6.283,
            pink = r() < 0.32 + 0.6 * Math.sin(e),
            t = pink
              ? pick(r, [
                  [222, 64, 128],
                  [236, 96, 150],
                  [198, 44, 110],
                  [244, 130, 172],
                ])
              : pick(r, [
                  [74, 104, 48],
                  [96, 126, 60],
                  [60, 88, 44],
                ]);
          both(
            m,
            [x - Math.cos(b) * s, y - s * 0.4, z - Math.sin(b) * s],
            [x + Math.cos(b) * s, y - s * 0.3, z + Math.sin(b) * s],
            [x + (r() - 0.5) * s, y + s * 0.8, z + (r() - 0.5) * s],
            L.flat,
            dim(t, 0.8 + r() * 0.3),
            0.62 + 0.38 * Math.sin(e),
          );
        }
      };
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + r();
      m.pole([Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15], [Math.cos(a) * R * 0.5, h * 0.7, Math.sin(a) * R * 0.5], 0.05, L.bark, [130, 112, 92], 5);
    }
    leaf(0.3, 330);
    m.fine(() => leaf(0.1, 700));
  },
});

/* ---------- into the squares of the map ---------- */
export function yards(data, add) {
  for (const f of fences(data)) {
    const [x, y] = f.p[f.p.length >> 1];
    add(x, y, m => drawFence(m, f));
  }
  for (const g of data.gates || []) add(g[3], g[4], m => drawGate(m, g));
  for (const t of things(data)) {
    const f = THING[t.k];
    if (f)
      add(t.x, t.y, (m, sign) => {
        m.at(t.x, H(t.x, t.y) - 0.01, -t.y, t.r);
        f(m, rng(t.i * 13 + t.q * 101 + 7), t.q, sign);
      });
  }
}
// width and depth of what blocks the way
const BLOCK = {
  khatlo: [0.95, 1.95, 1],
  chhana: [2.5, 1.3],
  hay: [2.1, 2.1],
  pula: [4.7, 2.1],
  wood: [1.7, 1.0, 1],
  pump: [0.5, 0.6],
  drum: [1.2, 0.6],
  line: [4.2, 0.12, 1],
  cart: [1.8, 3.2],
  plough: [1.9, 0.9, 1],
  bricks: [1.7, 0.85],
  sand: [1.9, 1.9, 1],
  gravel: [2.0, 2.0, 1],
  chulo: [1.0, 0.6, 1],
  tulsi: [0.6, 0.6],
  cutter: [1.1, 0.7],
  tub: [1.0, 0.9, 1],
  sacks: [1.6, 1.0],
  heap: [2.2, 2.2, 1],
  thorns: [2.0, 2.0],
  pipes: [2.5, 1.9],
  logs: [3.0, 0.8, 1],
  laari: [1.9, 1.15],
  bin: [1.3, 0.5],
  dp: [2.6, 0.5],
  bench: [1.7, 0.5, 1],
  tyres: [0.7, 0.7],
  tanker: [1.9, 3.6],
  rubble: [3.2, 2.8, 1],
  hoarding: [6.1, 0.3],
  trough: [3.7, 1.5],
  net: [6, 0.2, 1],
  irongate: [12.6, 0.25],
  bougain: [1.6, 1.6],
};
export function yardSolids(data) {
  const S = [];
  for (const f of fences(data))
    for (const [ax, ay, bx, by] of pieces(f, 9)) {
      const n = Math.hypot(bx - ax, by - ay),
        a = Math.atan2(by - ay, bx - ax);
      S.push({ x: (ax + bx) / 2, z: -(ay + by) / 2, c: Math.cos(a), s: Math.sin(a), w: n / 2, d: f.k === FENCE.THORN ? 0.4 : 0.15, thin: f.h < 1.5 ? 1 : 0 });
    }
  for (const g of data.gates || []) {
    const [, , , x, y, a, w] = g;
    for (const s of [-1, 1]) S.push({ x: x + Math.cos(a) * w * s, z: -(y + Math.sin(a) * w * s), c: Math.cos(a), s: Math.sin(a), w: 0.14, d: 0.14, thin: 1 });
  }
  for (const t of things(data)) {
    const c = Math.cos(t.r),
      s = Math.sin(t.r),
      box = (w, d, thin, u = 0, v = 0) => S.push({ x: t.x + u * c + v * s, z: -t.y - u * s + v * c, c, s, w: w / 2, d: d / 2, thin: thin ? 1 : 0 });
    if (BLOCK[t.k]) box(...BLOCK[t.k]);
    else if (t.k === 'tie') box(2.4, 0.75, 1, 0, -1.55);
    else if (t.k === 'umbrella') box(1.9, 0.8, 1, 0, 0.15);
    else if (t.k === 'chhapri') {
      for (const x of [-2.05, 0, 2.05]) for (const z of [-1.55, 1.55]) box(0.14, 0.14, 1, x, z);
      box(3.7, 0.65, 1, 0, -1.15);
    } else if (t.k === 'stall') box(6.7, 2.7, 0, -0.6, 0);
    else if (t.k === 'otlo') box(3.4 + (t.q % 3) * 0.5, 3.4 + (t.q % 3) * 0.5, 1);
  }
  return S;
}
