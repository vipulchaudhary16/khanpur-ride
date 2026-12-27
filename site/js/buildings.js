// Buildings that stand in more than one village: ordinary houses, temples, panchayat, bus shelter.
// T holds one builder per type: T.type(mesher, building, random, sign, flag, cattle). SOLID says what of it blocks the way.
// What only one village has is in its own folder (khanpur/build.js, bhabhar/build.js), shops and town houses are in street.js.
import { H } from './core.js';
import { L, WHITE, Mesher, rng, pick, dim } from './mesher.js';
import {
  PAINT,
  BAND,
  DOOR,
  IRON,
  CEM,
  STONE,
  SAFFRON,
  CREAM,
  RED,
  GOLD,
  windowAt,
  doorAt,
  hole,
  charpai,
  pots,
  tankOn,
  dish,
  stairs,
  parapet,
  hayStack,
  chhana,
  wallRun,
  metalGate,
  barLeaf,
  pillar,
  pickets,
  kalash,
  dome,
  tower,
  sanctum,
  shrineRoom,
  pennant,
  FEET,
  newFeet,
  floor,
  stop,
  bell,
} from './parts.js';

export const T = {},
  SOLID = {};

/* ---------- houses ---------- */
T.pucca = (m, b, r) => {
  const w = b.w / 2,
    d = b.d / 2,
    p = 0.42,
    oz = d - (1.7 + r() * 0.5),
    h = p + 3.05,
    guess = b.own?.wall || pick(r, PAINT),
    wall = b.pw || guess, // pw = a wall colour chosen by hand
    band = pick(r, BAND),
    col = pick(r, DOOR),
    cap = r() < 0.5 ? band : [240, 238, 230],
    old = r() < 0.28 ? L.oldplaster : L.plaster,
    c = { wall, col },
    bb = { band: p + 0.8, bt: band, bl: L.plaster, u: r() };
  const cx = (r() - 0.5) * w * 0.6,
    W = 1.15,
    hs = [],
    wins = [];
  for (const s of [-1, 1]) {
    const x = cx + s * (1.5 + (w - Math.abs(cx)) * 0.3);
    if (Math.abs(x) + W / 2 < w - 0.35) {
      hs.push(hole(x, p + 0.95, W, 1.2));
      wins.push(x);
    }
  }
  m.box(-w, w, 0, p, oz, d, L.concrete, [235, 228, 214], { lt: L.floor, tt: [235, 232, 222], ao0: 0.6 });
  m.box(cx - 0.8, cx + 0.8, 0, p * 0.5, d, d + 0.32, L.concrete, CEM);
  m.wall(-w, w, p, h, oz, old, wall, [hole(cx, p, 1.05, 2.1), ...hs], { ...bb, eave: 0.4, shade: 0.88 });
  doorAt(m, cx, p, 1.05, 2.1, oz, r, c);
  wins.forEach(x => windowAt(m, x, p + 0.95, W, 1.2, oz, r, { ...c, shade: false }));
  const side = (len, f) => {
      m.wall(-len, len, 0, h, 0, old, wall, f, { ...bb, u: r() });
      f.forEach(q => windowAt(m, (q.x0 + q.x1) / 2, q.y0, q.x1 - q.x0, q.y1 - q.y0, 0, r, c));
    },
    zc = (oz - d) / 2,
    hz = (oz + d) / 2;
  m.sub(w, 0, zc, Math.PI / 2, () => side(hz, r() < 0.7 ? [hole((r() - 0.5) * hz, p + 1, 0.95, 1.1)] : []));
  m.sub(-w, 0, zc, -Math.PI / 2, () => side(hz, r() < 0.7 ? [hole((r() - 0.5) * hz, p + 1, 0.95, 1.1)] : []));
  m.sub(0, 0, -d, Math.PI, () => side(w, r() < 0.5 ? [hole(-w * 0.4, p + 1, 0.9, 1.1)] : []));
  m.box(-w - 0.22, w + 0.22, h, h + 0.14, -d - 0.15, d + 0.18, L.concrete, [250, 246, 238], { ao0: 0.85 });
  m.box(-w - 0.24, w + 0.24, h - 0.02, h + 0.16, d + 0.18, d + 0.21, L.plaster, band, { skip: 'b' });
  const n = w > 5 ? 4 : 3,
    rd = r() < 0.6;
  for (let i = 0; i < n; i++) pillar(m, -w + 0.22 + ((2 * w - 0.44) * i) / (n - 1), d - 0.22, p, h, r() < 0.5 ? [245, 243, 236] : wall, band, rd);
  if (r() < 0.82) parapet(m, -w - 0.1, w + 0.1, -d - 0.05, d + 0.1, h + 0.14, 0.55 + r() * 0.3, wall, cap, r);
  if (r() < 0.62) tankOn(m, w * 0.55, h + 0.14, -d * 0.45, r);
  if (r() < 0.3) dish(m, -w * 0.6, h + 0.75, d * 0.2, r() * 3);
  if (r() < 0.42) stairs(m, -w - 0.55, d - 0.6, -1, h, 0.9, 14, CEM);
  if (r() < 0.5) charpai(m, w * 0.5 * (cx > 0 ? -1 : 1), oz + 0.85, Math.PI / 2, p);
  if (r() < 0.45) pots(m, (cx > 0 ? -1 : 1) * (w - 0.9), oz + 0.3, p, r);
};
T.tall = (m, b, r) => {
  const w = b.w / 2,
    d = b.d / 2,
    p = 0.5,
    f = 3.15,
    h1 = p + f,
    h2 = h1 + f,
    guess = b.own?.wall || pick(r, PAINT),
    wall = b.pw || guess, // pw = a wall colour chosen by hand
    band = pick(r, BAND),
    col = pick(r, DOOR),
    oz = d - 1.7,
    c = { wall, col },
    x1 = -w * 0.52,
    x2 = w * 0.52,
    W = Math.min(1.5, w * 0.42),
    trim = [246, 244, 238];
  m.box(-w, w, 0, p, oz, d, L.floor, [232, 226, 216], { ao0: 0.6 });
  m.box(-1, 1, 0, p * 0.5, d, d + 0.35, L.floor, [225, 220, 210]);
  m.wall(-w, w, p, h1, oz, L.plaster, wall, [hole(0, p, 1.25, 2.2), hole(x1, p + 0.9, W, 1.3), hole(x2, p + 0.9, W, 1.3)], {
    eave: 0.4,
    shade: 0.88,
    u: r(),
  });
  doorAt(m, 0, p, 1.25, 2.2, oz, r, c);
  for (const x of [x1, x2]) windowAt(m, x, p + 0.9, W, 1.3, oz, r, { ...c, shade: false });
  m.wall(-w, w, h1, h2, oz, L.plaster, wall, [hole(0, h1 + 0.14, 1.2, 2.1), hole(x1, h1 + 0.95, W, 1.3), hole(x2, h1 + 0.95, W, 1.3)], { u: r() });
  doorAt(m, 0, h1 + 0.14, 1.2, 2.1, oz, r, { ...c, open: false });
  for (const x of [x1, x2]) windowAt(m, x, h1 + 0.95, W, 1.3, oz, r, c);
  const zc = (oz - d) / 2,
    hz = (oz + d) / 2,
    side = (len, k) => {
      const q = k ? [hole(-len * 0.4, p + 1, 1, 1.15), hole(-len * 0.4, h1 + 1, 1, 1.15), hole(len * 0.45, h1 + 1, 1, 1.15)] : [];
      m.wall(-len, len, 0, h2, 0, L.plaster, wall, q, { u: r(), band: p + 0.02, bt: band });
      q.forEach(z => windowAt(m, (z.x0 + z.x1) / 2, z.y0, 1, 1.15, 0, r, c));
      m.box(-len, len, h1 - 0.02, h1 + 0.14, 0, 0.06, L.plaster, band, { skip: 'b' });
    };
  m.sub(w, 0, zc, Math.PI / 2, () => side(hz, 1));
  m.sub(-w, 0, zc, -Math.PI / 2, () => side(hz, r() < 0.6));
  m.sub(0, 0, -d, Math.PI, () => side(w, 1));
  m.box(-w - 0.1, w + 0.1, h1, h1 + 0.14, oz - 0.1, d + 0.15, L.concrete, trim, { ao0: 0.8, lt: L.floor });
  m.box(-w - 0.12, w + 0.12, h1 - 0.03, h1 + 0.17, d + 0.15, d + 0.18, L.plaster, band, { skip: 'b' });
  m.fine(() => {
    const N = Math.round((2 * w) / 0.16);
    for (let i = 0; i <= N; i++) {
      const x = -w + (2 * w * i) / N;
      m.quad(
        [x - 0.012, h1 + 0.14, d + 0.08],
        [x + 0.012, h1 + 0.14, d + 0.08],
        [x + 0.012, h1 + 1.02, d + 0.08],
        [x - 0.012, h1 + 1.02, d + 0.08],
        L.flat,
        i % 8 ? [205, 205, 208] : band,
        0.95,
      );
    }
  });
  m.box(-w, w, h1 + 1.02, h1 + 1.08, d + 0.04, d + 0.12, L.flat, [214, 214, 218]);
  m.box(-w, w, h1 + 0.55, h1 + 0.58, d + 0.06, d + 0.1, L.flat, [205, 205, 208]);
  m.box(-w - 0.3, w + 0.3, h2, h2 + 0.15, -d - 0.15, d + 0.25, L.concrete, trim, { ao0: 0.85 });
  m.box(-w - 0.32, w + 0.32, h2 - 0.03, h2 + 0.18, d + 0.25, d + 0.28, L.plaster, band, { skip: 'b' });
  for (const x of [-w + 0.2, w - 0.2, -1.2, 1.2]) {
    pillar(m, x, d - 0.2, p, h1, trim, band, true);
    pillar(m, x, d - 0.2, h1 + 0.14, h2, trim, band, true);
  }
  parapet(m, -w - 0.1, w + 0.1, -d - 0.05, d + 0.12, h2 + 0.15, 0.75, wall, band, r);
  tankOn(m, w * 0.5, h2 + 0.15, -d * 0.5, r);
  if (r() < 0.6) dish(m, -w * 0.5, h2 + 0.9, 0, r() * 3);
  m.box(-w * 0.5 - 1.1, -w * 0.5 + 1.1, h2 + 0.15, h2 + 2.5, -d + 0.3, -d + 2.7, L.plaster, wall);
  m.box(-w * 0.5 - 1.3, -w * 0.5 + 1.3, h2 + 2.5, h2 + 2.62, -d + 0.1, -d + 2.9, L.concrete, trim);
};
T.tiled = (m, b, r) => {
  // clay-tiled roof on mud or lime-washed walls
  const w = b.w / 2,
    d = b.d / 2,
    p = 0.38,
    oz = d - 1.75,
    e = 2.25 + p,
    hz = (oz + d) / 2,
    zc = (oz - d) / 2,
    mud = r() < 0.48,
    l = mud ? L.mud : r() < 0.5 ? L.oldplaster : L.plaster,
    wall = mud
      ? [255, 246, 232]
      : pick(r, [
          [246, 242, 232],
          [226, 236, 238],
          [240, 226, 196],
          [214, 230, 222],
        ]),
    col = pick(r, DOOR),
    c = { wall: mud ? [214, 180, 146] : wall, col, shade: false },
    slope = 0.56,
    R = e + hz * slope + 0.1,
    cx = (r() - 0.5) * w * 0.7;
  const bb = mud ? { u: r() } : { band: p + 0.75, bl: L.mud, bt: [238, 214, 190], u: r() };
  m.box(-w, w, 0, p, oz, d, L.lipan, WHITE, { ao0: 0.6 });
  m.box(cx - 0.7, cx + 0.7, 0, p * 0.5, d, d + 0.3, L.stone, WHITE);
  const hs = [hole(cx, p, 1.05, 1.9)],
    wx = [];
  for (const s of [-1, 1]) {
    const x = cx + s * (w * 0.55 + 0.5);
    if (Math.abs(x) < w - 0.7) {
      hs.push(hole(x, p + 0.85, 0.8, 0.85));
      wx.push(x);
    }
  }
  m.wall(-w, w, p, e + 0.1, oz, mud && r() < 0.6 ? L.lipan : l, wall, hs, { ...bb, eave: 0.45, shade: 0.86 });
  doorAt(m, cx, p, 1.05, 1.9, oz, r, c);
  wx.forEach(x => windowAt(m, x, p + 0.85, 0.8, 0.85, oz, r, c));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, e, 0, l, wall, [], bb));
  for (const s of [1, -1])
    m.sub(s * w, 0, zc, (s * Math.PI) / 2, () => {
      m.wall(-hz, hz, 0, e, 0, l, wall, [], { ...bb, eave: 0.05 });
      m.tri([-hz, e, 0], [hz, e, 0], [0, R - 0.08, 0], l, wall, 0.9);
      m.box(-0.16, 0.16, e + 0.35, e + 0.75, -0.02, 0.01, L.flat, [40, 30, 26], { skip: 'b' });
    });
  const o = 0.45,
    x0 = -w - 0.35,
    x1 = w + 0.35,
    zb = -d - o,
    zf = d + 0.35,
    yb = e - o * slope,
    tl = L.tile,
    tt = r() < 0.5 ? WHITE : [226, 214, 206],
    zr = zc,
    u = r();
  m.quad([x1, yb, zb], [x0, yb, zb], [x0, R, zr], [x1, R, zr], tl, tt, [0.9, 0.9, 1, 1], { u });
  const zm = oz,
    ym = R - (zm - zr) * slope;
  m.quad([x0, ym, zm], [x1, ym, zm], [x1, R, zr], [x0, R, zr], tl, tt, 1, { u });
  const y3 = ym - (zf - zm) * 0.36;
  m.quad([x0, y3, zf], [x1, y3, zf], [x1, ym, zm], [x0, ym, zm], tl, tt, 1, { u });
  const g = 0.11;
  m.quad([x0, y3 - g, zf], [x1, y3 - g, zf], [x1, y3, zf], [x0, y3, zf], tl, [170, 140, 124], 0.8);
  m.quad([x0, ym - g, zm], [x1, ym - g, zm], [x1, y3 - g, zf], [x0, y3 - g, zf], L.planks, [116, 92, 72], 0.45, { rot: true });
  m.quad([x1, yb - g, zb], [x0, yb - g, zb], [x0, yb, zb], [x1, yb, zb], tl, [170, 140, 124], 0.8);
  m.quad([x0, yb - g, zb], [x1, yb - g, zb], [x1, e - 0.02, -d], [x0, e - 0.02, -d], L.planks, [116, 92, 72], 0.45);
  for (const s of [-1, 1]) {
    const x = s > 0 ? x1 : x0,
      F = (a, b2, c2, d2) => (s > 0 ? m.quad(a, b2, c2, d2, L.planks, [128, 100, 78], 0.7) : m.quad(b2, a, d2, c2, L.planks, [128, 100, 78], 0.7));
    F([x, ym - g, zm], [x, R - g, zr], [x, R, zr], [x, ym, zm]);
    F([x, R - g, zr], [x, yb - g, zb], [x, yb, zb], [x, R, zr]);
    F([x, y3 - g, zf], [x, ym - g, zm], [x, ym, zm], [x, y3, zf]);
  }
  m.fine(() => {
    const nr = Math.round((x1 - x0) / 0.42);
    for (let i = 0; i < nr; i++) {
      const a = x0 + ((x1 - x0) * i) / nr,
        b2 = x0 + ((x1 - x0) * (i + 1.08)) / nr,
        q = 0.13,
        y = R - 0.03 + (i % 2) * 0.012;
      m.quad([a, y - 0.05, zr + q], [b2, y - 0.05, zr + q], [b2, y + 0.085, zr], [a, y + 0.085, zr], tl, [210, 176, 160], 1, { s: 1.4, u: i * 0.13 });
      m.quad([b2, y - 0.05, zr - q], [a, y - 0.05, zr - q], [a, y + 0.085, zr], [b2, y + 0.085, zr], tl, [210, 176, 160], 1, { s: 1.4, u: i * 0.13 });
    }
  });
  m.quad([x0, R - 0.02, zr + 0.02], [x1, R - 0.02, zr + 0.02], [x1, R + 0.05, zr - 0.02], [x0, R + 0.05, zr - 0.02], tl, [210, 176, 160]);
  const n = w > 5.4 ? 5 : 4;
  for (let i = 0; i < n; i++) {
    const x = -w + 0.15 + ((2 * w - 0.3) * i) / (n - 1);
    m.box(x - 0.07, x + 0.07, p, y3 + (zf - d + 0.25) * 0.36 + 0.02, d - 0.32, d - 0.18, L.planks, [150, 112, 80], { rot: true, ao1: 0.7 });
    m.box(x - 0.2, x + 0.2, y3 + 0.16, y3 + 0.28, d - 0.32, d - 0.18, L.planks, [150, 112, 80]);
  }
  m.box(-w, w, y3 + 0.24, y3 + 0.36, d - 0.31, d - 0.19, L.planks, [140, 104, 76]);
  if (r() < 0.65) charpai(m, (cx > 0 ? -1 : 1) * w * 0.5, oz + 0.85, Math.PI / 2, p);
  if (r() < 0.6) pots(m, (cx > 0 ? -1 : 1) * (w - 0.8), oz + 0.28, p, r);
  if (r() < 0.28) dish(m, w * 0.7, R - 0.6, zr, r() * 3);
};
T.shed = (m, b, r) => {
  // open cattle shed
  const w = b.w / 2,
    d = b.d / 2,
    hf = 2.55,
    hb = 2.0,
    l = r() < 0.5 ? L.sheet : r() < 0.5 ? L.tin : L.hay,
    wl = pick(r, [L.mud, L.brick, L.concrete, L.oldplaster]),
    t = wl === L.mud ? [255, 244, 228] : WHITE,
    k = 1.15;
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, hb, 0.0, wl, t));
  m.wall(-w, w, 0, hb, -d + 0.16, wl, t, [], { shade: 0.7, eave: 0.3 });
  for (const s of [1, -1])
    m.sub(s * w, 0, -d * 0.35, (s * Math.PI) / 2, () => {
      m.wall(-d * 0.65, d * 0.65, 0, k, 0, wl, t);
      m.sub(0, 0, -0.16, Math.PI, () => m.wall(-d * 0.65, d * 0.65, 0, k, 0, wl, t, [], { shade: 0.7 }));
      m.box(-d * 0.65, d * 0.65, k, k + 0.04, -0.18, 0.02, L.concrete, WHITE);
    });
  const n = Math.max(3, Math.round(b.w / 3));
  for (let i = 0; i < n; i++) {
    const x = -w + 0.1 + ((2 * w - 0.2) * i) / (n - 1);
    m.pole([x, 0, d - 0.15], [x + (r() - 0.5) * 0.08, hf, d - 0.15], 0.07, L.planks, [138, 106, 78], 6);
    m.pole([x, k, -d + 0.1], [x, hb, -d + 0.1], 0.06, L.planks, [138, 106, 78], 5);
  }
  const o = 0.3,
    tt = l === L.hay ? [236, 218, 186] : WHITE,
    u = r();
  m.quad([-w - o, hf - 0.06, d + 0.35], [w + o, hf - 0.06, d + 0.35], [w + o, hb + 0.12, -d - 0.3], [-w - o, hb + 0.12, -d - 0.3], l, tt, 1, { u });
  m.quad([-w - o, hb + 0.06, -d - 0.3], [w + o, hb + 0.06, -d - 0.3], [w + o, hf - 0.12, d + 0.35], [-w - o, hf - 0.12, d + 0.35], l, [150, 146, 140], 0.5, {
    u,
  });
  m.quad([-w - o, hf - 0.14, d + 0.35], [w + o, hf - 0.14, d + 0.35], [w + o, hf - 0.05, d + 0.35], [-w - o, hf - 0.05, d + 0.35], l, [180, 176, 168], 0.8);
  for (let i = 0; i < 3; i++)
    if (r() < 0.5 && l !== L.hay) {
      const x = (r() - 0.5) * w * 1.6,
        z = (r() - 0.5) * d;
      m.sub(x, (hf + hb) / 2 + 0.04 + z * 0.1, z, r(), () => m.box(-0.16, 0.16, 0, 0.14, -0.12, 0.12, L.stone, WHITE));
    }
  m.box(-w * 0.8, w * 0.8, 0, 0.62, -d + 0.3, -d + 0.95, L.concrete, [236, 228, 214], { lt: L.hay, ao0: 0.6 });
  if (r() < 0.6)
    m.sub(w * 0.55, 0, -d * 0.1, r(), () =>
      m.lathe(
        [
          [0.9, 0],
          [0.95, 0.3],
          [0.6, 0.8],
          [0, 1.05],
        ],
        0,
        0,
        9,
        L.hay,
        [236, 238, 190],
        { ao: h => 0.55 + h * 0.4 },
      ),
    );
  if (r() < 0.5) hayStack(m, -w - 1.9, -d * 0.3, 0.75 + r() * 0.3);
  if (r() < 0.5) chhana(m, w * 0.2, d + 1.5, 0.7 + r() * 0.3, r() * 0.4);
};

/* ---------- temples ---------- */
// a band round a square room, broken where the door is: [x0, x1, z0, z1] pieces
const around = (s, z, e, half) => [
  [-s - e, s + e, z - s - e, z - s],
  [-s - e, -s, z - s, z + s + e],
  [s, s + e, z - s, z + s + e],
  [-s, -half, z + s, z + s + e],
  [half, s, z + s, z + s + e],
];
T.temple = (m, b, r, S, F) => {
  // open = without its own little court: it stands free in a big walled yard (Naklang)
  const w = b.w / 2,
    d = b.d / 2;
  for (const [a, c, e, f] of b.open
    ? []
    : [
        [-w, d, -2.2, d],
        [2.2, d, w, d],
        [w, d, w, -d],
        [w, -d, -w, -d],
        [-w, -d, -w, d],
      ])
    wallRun(m, a, c, e, f, 1.05, L.plaster, [250, 226, 190], { cap: RED, cl: L.plaster });
  for (const s of b.open ? [] : [-1, 1]) {
    m.box(s * 2.4 - 0.32, s * 2.4 + 0.32, 0, 3.6, d - 0.32, d + 0.32, L.plaster, CREAM);
    m.box(s * 2.4 - 0.4, s * 2.4 + 0.4, 3.5, 3.7, d - 0.4, d + 0.4, L.plaster, SAFFRON);
    m.box(s * 2.4 - 0.4, s * 2.4 + 0.4, 0, 0.5, d - 0.4, d + 0.4, L.plaster, RED);
  }
  if (!b.open) {
    m.box(-2.9, 2.9, 3.7, 4.6, d - 0.26, d + 0.26, L.plaster, CREAM);
    m.box(-3.05, 3.05, 4.6, 4.76, d - 0.36, d + 0.36, L.plaster, SAFFRON);
    for (const x of [-2.4, 0, 2.4]) kalash(m, x, d, 4.76, 0.8);
    S(b.sg || 'temple', 0, 4.15, d + 0.28, b.sg ? 4.4 : 3.6, b.sg ? 0.645 : 0.77, m);
    m.box(-w + 0.2, w - 0.2, 0, 0.06, -d + 0.2, d - 0.2, L.pavers, WHITE, { skip: 'u' });
  }
  const X = 4.6,
    zf = 4.6,
    zb = -9.6,
    P = 1.05;
  m.box(-X, X, 0.06, P, zb, zf, L.sandstone, WHITE, { ao0: 0.65, lt: L.floor, tt: [240, 238, 230] });
  m.box(-X - 0.1, X + 0.1, P - 0.16, P - 0.02, zb - 0.1, zf + 0.1, L.plaster, SAFFRON);
  for (let i = 0; i < 5; i++) m.box(-1.5, 1.5, 0.06, P - i * 0.2, zf + i * 0.32, zf + (i + 1) * 0.32, L.floor, [236, 232, 224]);
  const top = P + 3.3;
  for (const x of [-4.1, -1.7, 1.7, 4.1])
    for (const z of [4.1, 0.9, -2.0]) {
      m.box(x - 0.2, x + 0.2, P, P + 0.45, z - 0.2, z + 0.2, L.plaster, SAFFRON);
      m.lathe(
        [
          [0.15, P + 0.45],
          [0.14, P + 1.2],
          [0.17, P + 1.28],
          [0.13, P + 1.36],
          [0.125, top - 0.4],
          [0.2, top - 0.25],
          [0.22, top - 0.1],
        ],
        x,
        z,
        12,
        L.plaster,
        CREAM,
      );
      m.box(x - 0.24, x + 0.24, top - 0.12, top, z - 0.24, z + 0.24, L.plaster, SAFFRON);
    }
  m.box(-X - 0.1, X + 0.1, top, top + 0.3, -2.4, 4.6, L.plaster, CREAM, { ao0: 0.8 });
  m.box(-X - 0.35, X + 0.35, top + 0.3, top + 0.42, -2.6, 4.9, L.plaster, SAFFRON);
  for (let i = 0; i < 17; i++) {
    const x = -X + 0.1 + (i * (2 * X - 0.2)) / 16;
    m.box(x - 0.16, x + 0.16, top + 0.42, top + 0.72, 4.55, 4.75, L.plaster, i % 2 ? CREAM : RED);
  }
  dome(m, 0, 1.1, top + 0.42, 2.6, 1.9, L.plaster, CREAM, { ribs: [16, 0.02] });
  m.lathe(
    [
      [2.75, top + 0.4],
      [2.8, top + 0.55],
      [2.6, top + 0.6],
    ],
    0,
    1.1,
    20,
    L.plaster,
    SAFFRON,
  );
  kalash(m, 0, 1.1, top + 2.3, 1.1);
  // sanctum and tower
  const zs = -6.2,
    s0 = 2.75;
  shrineRoom(m, s0, P, P + 3.9, zs, 0.75, P + 2.2, L.plaster, CREAM, [250, 222, 170], { floor: [236, 230, 220] });
  sanctum(m, b.sg || 'naklang', P, zs - s0 + 0.2, s0 - 0.2, P + 3.1);
  for (const y of [0.5, 1.9, 3.4])
    for (const [x0, x1, z0, z1] of y > 3 ? [[-s0 - 0.12, s0 + 0.12, zs - s0 - 0.12, zs + s0 + 0.12]] : around(s0, zs, 0.12, 1.0))
      m.box(x0, x1, P + y, P + y + 0.16, z0, z1, L.plaster, y > 1 && y < 3 ? RED : SAFFRON);
  m.sub(0, 0, zs + s0 + 0.02, 0, () => {
    m.box(-1, -0.75, P, P + 2.4, 0, 0.1, L.plaster, GOLD);
    m.box(0.75, 1, P, P + 2.4, 0, 0.1, L.plaster, GOLD);
    m.box(-1, 1, P + 2.2, P + 2.45, 0, 0.1, L.plaster, GOLD);
  });
  const y0 = P + 3.95,
    Hh = 7.2;
  tower(m, 0, zs, s0, y0, Hh, CREAM, [248, 196, 120], [252, 232, 200]);
  const yt = y0 + Hh;
  m.lathe(
    [
      [0.45, yt - 0.1],
      [0.62, yt + 0.02],
      [0.66, yt + 0.16],
      [0.62, yt + 0.3],
      [0.4, yt + 0.4],
    ],
    0,
    zs,
    24,
    L.plaster,
    SAFFRON,
    { ribs: [24, 0.1] },
  );
  kalash(m, 0, zs, yt + 0.38, 1.35);
  m.pole([0, yt - 0.4, zs - 0.75], [0, yt + 4.0, zs - 0.75], 0.045, L.flat, [150, 120, 70], 6);
  F(m, 0, yt + 3.9, zs - 0.75, 2.4, 1.3);
  floor(m, -X, X, zb, zf, P, P, top);
  floor(m, -1.5, 1.5, zf, zf + 1.75, P, 0);
  for (const e of [-1, 1]) {
    stop(m, e < 0 ? -X - 0.1 : X, e < 0 ? -X : X + 0.1, zb, zf, { thin: 1 });
    stop(m, e < 0 ? -X : 1.5, e < 0 ? -1.5 : X, zf, zf + 0.1, { thin: 1 });
    stop(m, e < 0 ? -1.6 : 1.5, e < 0 ? -1.5 : 1.6, zf, zf + 1.5, { thin: 1 });
  }
  stop(m, -X, X, zb - 0.1, zb, { thin: 1 });
  for (const x of [-4.1, -1.7, 1.7, 4.1]) for (const z of [4.1, 0.9, -2.0]) stop(m, x - 0.2, x + 0.2, z - 0.2, z + 0.2, { thin: 1 });
  bell(m, 0, top, 3.2, P + 2.0, 1.25);
};
T.panchayat = (m, b, r, S) => {
  // gram panchayat at the corner, from Street View: low cream house, tin porch with painted boards on red posts,
  // steel rail on the roof, and a fence of brick tiles with red and white bars
  const w = b.w / 2,
    d = b.d / 2,
    C = [244, 232, 218],
    Rd = [206, 66, 44],
    W = [246, 244, 238],
    h = 3.3,
    zf = -d + 5.6,
    zp = zf + 2.1,
    K = [244, 196, 164],
    ks = { ao0: 0.65, s: 0.6 }; // small tiles
  m.box(-w + 0.6, w - 1.2, 0, 0.35, -d, zp, L.concrete, CEM, { lt: L.floor, ao0: 0.6 });
  const X0 = -w + 0.6,
    X1 = w - 1.2,
    q = [hole(-2.9, 1.15, 1.7, 1.4), hole(-0.4, 0.35, 1.1, 2.15), hole(1.6, 0.35, 1.1, 2.15), hole(3.5, 1.2, 1.4, 1.3)];
  m.wall(X0, X1, 0.35, h, zf, L.plaster, C, q, { eave: 0.4, shade: 0.85, band: 1.1, bl: L.plaster, bt: [226, 196, 172] });
  q.forEach((o, i) =>
    (i === 0 || i === 3 ? windowAt : doorAt)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zf, r, {
      wall: C,
      col: [98, 104, 116],
      shade: false,
      open: i === 1,
    }),
  );
  const hz = (zf + d) / 2;
  for (const s of [1, -1]) m.sub(s > 0 ? X1 : X0, 0, (zf - d) / 2, (s * Math.PI) / 2, () => m.wall(-hz, hz, 0, h, 0, L.plaster, C));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-X1, -X0, 0, h, 0, L.plaster, C));
  m.box(X0 - 0.2, X1 + 0.2, h, h + 0.14, -d - 0.15, zf + 0.25, L.concrete, [240, 234, 224]);
  for (let i = 0; i <= 4; i++) {
    const x = X0 + 0.15 + ((X1 - X0 - 0.3) * i) / 4;
    m.box(x - 0.15, x + 0.15, h + 0.14, h + 0.95, zf - 0.1, zf + 0.2, L.plaster, W);
    if (i < 4) for (const y of [0.4, 0.62, 0.84]) m.pole([x, h + y, zf + 0.05], [x + (X1 - X0 - 0.3) / 4, h + y, zf + 0.05], 0.022, L.flat, [186, 192, 200], 5);
  }
  m.box(-1.75, 1.75, h + 0.2, h + 0.95, zf + 0.12, zf + 0.22, L.plaster, W);
  S('sachiv', 0, h + 0.58, zf + 0.24, 3.3, 0.6, m);
  // porch
  m.quad([X0 - 0.3, 2.82, zp + 0.1], [X1 + 0.3, 2.82, zp + 0.1], [X1 + 0.3, 3.2, zf], [X0 - 0.3, 3.2, zf], L.tin, [168, 166, 162], 1);
  m.quad([X1 + 0.3, 2.78, zp + 0.1], [X0 - 0.3, 2.78, zp + 0.1], [X0 - 0.3, 3.16, zf], [X1 + 0.3, 3.16, zf], L.tin, [120, 118, 114], 0.5);
  const n = (X1 - X0) / 3;
  for (let i = 0; i < 4; i++) m.pole([X0 + i * n, 0, zp], [X0 + i * n, 2.8, zp], 0.05, L.flat, Rd, 7);
  ['pan1', 'pan2', 'pan3'].forEach((id, i) => {
    S(id, X0 + (i + 0.5) * n, 2.47, zp + 0.08, n - 0.12, 0.6, m);
    m.box(X0 + i * n + 0.06, X0 + (i + 1) * n - 0.06, 2.17, 2.77, zp + 0.03, zp + 0.07, L.flat, [150, 146, 144], { skip: 'f' });
  });
  // fence
  const F = (x0, x1) => {
    m.box(x0, x1, 0, 1.05, d - 0.24, d, L.sandstone, K, ks);
    m.box(x0, x1, 1.05, 1.12, d - 0.28, d + 0.04, L.plaster, [232, 196, 176]);
    for (const y of [1.25, 1.72]) m.box(x0, x1, y, y + 0.05, d - 0.15, d - 0.09, L.flat, y < 1.5 ? Rd : W);
    pickets(m, x0 + 0.08, x1 - 0.08, 1.12, 1.98, d - 0.12, W, 0.15, 0.035);
    pickets(m, x0 + 0.155, x1 - 0.15, 1.12, 1.5, d - 0.13, Rd, 0.15, 0.035);
  };
  F(-w, -1.9);
  F(1.9, w);
  for (const x of [-1.95, 1.95]) {
    m.box(x - 0.26, x + 0.26, 0, 2.15, d - 0.38, d + 0.12, L.sandstone, K, ks);
    m.box(x - 0.31, x + 0.31, 2.15, 2.24, d - 0.43, d + 0.17, L.plaster, [232, 196, 176]);
  }
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -1.68 : 0.02,
      x1 = x0 + 1.66;
    for (const y of [0.12, 0.72, 1.24, 1.95]) m.box(x0, x1, y, y + 0.06, d - 0.16, d - 0.1, L.flat, y > 1 ? Rd : W);
    pickets(m, x0 + 0.03, x1 - 0.03, 0.15, 1.24, d - 0.13, W, 0.13, 0.028);
    pickets(m, x0 + 0.03, x1 - 0.03, 1.28, 1.98, d - 0.13, Rd, 0.13, 0.04);
  }
  for (const s of [-1, 1]) m.box(s * w - 0.1, s * w + 0.1, 0, 1.5, -d, d - 0.2, L.oldplaster, [226, 206, 186], { ao0: 0.65 });
  // ledge where the elders sit, and the notice board
  m.box(-1.7, 1.7, 0, 0.42, d + 0.35, d + 0.95, L.concrete, [236, 214, 190], { ao0: 0.6 });
  // the notice board: in front of the office, or next to it (b.apart)
  const nx = w + (b.apart ? 1.9 : -1.7);
  for (const x of [nx - 1.4, nx + 1.4]) m.pole([x, 0, d + 0.2], [x, 3.2, d + 0.2], 0.04, L.flat, [120, 116, 112], 5);
  m.box(nx - 1.5, nx + 1.5, 1.55, 3.25, d + 0.21, d + 0.25, L.flat, [150, 150, 148], { skip: 'f' });
  S('info', nx, 2.4, d + 0.27, 2.9, 1.66, m);
  tankOn(m, w - 2, h + 0.14, -d + 1.2, () => 0);
};
T.mandir = (m, b, r, S, F) => {
  const w = b.w / 2,
    d = b.d / 2,
    k = b.w / 7.6,
    { a, b: e, c } = STONE[b.c || 0],
    p = 0.85,
    st = 1.1 * k;
  const nandi = b.c === 3 || b.nandi; // of Shiva, with his bull before it
  const slim = !b.c, // the temple in the square: a straight stone tower and a dark red railing, from the photo
    RR = slim ? [146, 40, 46] : [176, 44, 38];
  m.box(-w, w, 0, p, -d, d, L.plaster, slim ? [132, 96, 82] : [168, 96, 76], { ao0: 0.62, lt: L.floor, tt: [240, 234, 224] });
  for (let i = 0; i < 4; i++) m.box(-st, st, 0, p - i * 0.21, d + i * 0.3, d + (i + 1) * 0.3, L.floor, [236, 230, 220]);
  // red railing with white flower panels
  const rail = (x0, z0, x1, z1) => {
    const n = Math.hypot(x1 - x0, z1 - z0),
      N = Math.max(2, Math.round(n / 1.1));
    m.sub(x0, p, z0, Math.atan2(-(z1 - z0), x1 - x0), () => {
      m.box(0, n, 0.08, 0.14, -0.03, 0.03, L.flat, RR);
      m.box(0, n, 0.86, 0.94, -0.04, 0.04, L.flat, RR);
      for (let i = 0; i <= N; i++) m.box((i * n) / N - 0.05, (i * n) / N + 0.05, 0, 1.0, -0.05, 0.05, L.flat, [206, 160, 70]);
      for (const s of [0, Math.PI])
        m.sub(s ? n : 0, 0, 0, s, () =>
          m.quad(
            [0, 0.14, 0.01],
            [n, 0.14, 0.01],
            [n, 0.86, 0.01],
            [0, 0.86, 0.01],
            L.flat,
            RR.map(v => v * 1.07),
            [0.8, 0.8, 1, 1],
          ),
        );
      m.fine(() => {
        for (let i = 0; i < N * 3; i++) {
          const x = ((i + 0.5) * n) / N / 3;
          for (const z of [-0.02, 0.02]) m.box(x - 0.09, x + 0.09, 0.36, 0.62, z - 0.006, z + 0.006, L.flat, [240, 214, 190], { skip: 'lrtu' });
        }
        if (slim)
          for (let i = 0; i < N * 6; i++)
            m.box(((i + 0.5) * n) / N / 6 - 0.012, ((i + 0.5) * n) / N / 6 + 0.012, 0.94, 1.1, -0.01, 0.01, L.flat, [206, 170, 90], { skip: 'u' });
      });
    });
  };
  const o = 0.12;
  if (!nandi) {
    rail(-w + o, d - o, -st, d - o);
    rail(st, d - o, w - o, d - o);
    rail(w - o, d - o, w - o, -d + o);
    rail(w - o, -d + o, -w + o, -d + o);
    rail(-w + o, -d + o, -w + o, d - o);
  } else {
    // Nandi, looking at the shrine
    const N = [70, 66, 64],
      z = d - 1.15;
    m.box(-0.42, 0.42, p, p + 0.28, z - 0.75, z + 0.6, L.plaster, e);
    m.sub(0, p + 0.28, z, 0, () => {
      m.box(-0.24, 0.24, 0, 0.42, -0.42, 0.5, L.flat, N, { ao0: 0.7 });
      m.box(-0.18, 0.18, 0.42, 0.54, -0.3, 0.4, L.flat, N);
      m.box(-0.12, 0.12, 0.5, 0.72, -0.34, -0.12, L.flat, N);
      m.box(-0.13, 0.13, 0.4, 0.74, -0.68, -0.38, L.flat, N);
      m.box(-0.08, 0.08, 0.38, 0.56, -0.8, -0.66, L.flat, N);
      for (const q of [-1, 1]) {
        m.pole([q * 0.1, 0.72, -0.5], [q * 0.2, 0.92, -0.52], 0.03, L.flat, [226, 200, 120], 5);
        m.box(q * 0.25 - 0.06, q * 0.25 + 0.06, 0, 0.14, -0.62, -0.2, L.flat, N);
      }
      m.box(-0.19, 0.19, 0.3, 0.36, -0.44, -0.36, L.flat, [250, 158, 24]);
    });
  }
  // porch
  const q = 1.9 * k,
    zf = d * 0.55,
    zm = -d * 0.12,
    top = p + 2.5 * Math.sqrt(k);
  m.box(-q - 0.15, q + 0.15, p, p + 0.3, -d * 0.86, zf + 0.15, L.plaster, e, { lt: L.floor, tt: [244, 238, 228] });
  for (const x of [-q + 0.12, q - 0.12])
    for (const z of [zf - 0.12, zm + 0.3]) {
      m.box(x - 0.17, x + 0.17, p + 0.3, p + 0.65, z - 0.17, z + 0.17, L.plaster, e);
      m.lathe(
        [
          [0.13, p + 0.65],
          [0.11, top - 0.4],
          [0.2, top - 0.2],
          [0.2, top],
        ],
        x,
        z,
        10,
        L.plaster,
        a,
      );
    }
  m.box(-q - 0.05, q + 0.05, top, top + 0.26, zm, zf + 0.05, L.plaster, a, { ao0: 0.8 });
  for (let i = 0; i < 5; i++) {
    const g = 1 - i * 0.19,
      y = top + 0.26 + i * 0.26 * k,
      zc = (zf + zm) / 2,
      hz = ((zf - zm) / 2 + 0.3) * g;
    m.box(-(q + 0.32) * g, (q + 0.32) * g, y, y + 0.26 * k, zc - hz, zc + hz, L.plaster, i % 2 ? c : a, { ao0: 0.75 });
  }
  kalash(m, 0, (zf + zm) / 2, top + 0.26 + 1.3 * k, 0.55 * k);
  // shrine and tower
  const s0 = 1.72 * k,
    zs = -d * 0.12 - s0,
    y0 = top + 0.3;
  shrineRoom(m, s0, p + 0.3, y0, zs, 0.6, p + 2.1, L.plaster, a, [250, 226, 186]);
  sanctum(m, b.sg || 'hanuman', p + 0.3, zs - s0 + 0.2, s0 - 0.2, Math.min(y0, p + 3.2));
  for (const y of [p + 0.7, y0 - 0.25])
    for (const [x0, x1, z0, z1] of y > p + 2 ? [[-s0 - 0.1, s0 + 0.1, zs - s0 - 0.1, zs + s0 + 0.1]] : around(s0, zs, 0.1, 0.8))
      m.box(x0, x1, y, y + 0.14, z0, z1, L.plaster, e);
  const zd = zs + s0 + 0.02;
  for (const x of [-0.7, 0.7]) m.box(x - 0.1, x + 0.1, p + 0.3, p + 2.2, zd - 0.02, zd + 0.06, L.plaster, e, { skip: 'b' });
  m.box(-0.85, 0.85, p + 2.1, p + 2.28, zd - 0.02, zd + 0.09, L.plaster, c, { skip: 'b' });
  m.fine(() => {
    // marigolds over the door
    for (let i = 0; i < 13; i++) {
      const x = -0.6 + i * 0.1,
        y = p + 2.04 - 0.12 * (1 - (x / 0.6) ** 2);
      m.box(x - 0.045, x + 0.045, y - 0.045, y + 0.045, zd + 0.06, zd + 0.13, L.flat, i % 3 ? [250, 158, 24] : [252, 206, 40]);
    }
  });
  const Hh = (slim ? 3.5 : 3.9) * k;
  if (slim) {
    // eaves, small windows, and a little tower against each side of the big one
    m.box(-s0 - 0.42, s0 + 0.42, y0 - 0.12, y0 + 0.05, zs - s0 - 0.42, zs + s0 + 0.42, L.plaster, c, { ao0: 0.7 });
    for (const [f, ry] of [
      [[s0, zs], Math.PI / 2],
      [[-s0, zs], -Math.PI / 2],
      [[0, zs - s0], Math.PI],
    ])
      m.sub(f[0], 0, f[1], ry, () => {
        for (const x of [-0.75 * k, 0.75 * k]) {
          m.box(x - 0.34, x + 0.34, p + 1.15, p + 2.1, 0, 0.05, L.plaster, c, { skip: 'b' });
          m.quad([x - 0.24, p + 1.25, 0.06], [x + 0.24, p + 1.25, 0.06], [x + 0.24, p + 2.0, 0.06], [x - 0.24, p + 2.0, 0.06], L.flat, [96, 60, 52], 0.7);
        }
      });
    for (const [x, z] of [
      [0.72, 0],
      [-0.72, 0],
      [0, 0.72],
      [0, -0.72],
    ])
      tower(m, x * s0, zs + z * s0, s0 * 0.27, y0, Hh * 0.6, c, c, a, true);
    tower(m, 0, zs, s0 * 0.86, y0, Hh, a, a, c, true);
  } else tower(m, 0, zs, s0, y0, Hh, a, e, c);
  const yt = y0 + Hh;
  m.lathe(
    [
      [0.28 * k, yt - 0.08],
      [0.4 * k, yt + 0.06],
      [0.4 * k, yt + 0.16],
      [0.22 * k, yt + 0.26],
    ],
    0,
    zs,
    20,
    L.plaster,
    e,
    { ribs: [20, 0.1] },
  );
  kalash(m, 0, zs, yt + 0.24, 0.8 * k);
  m.pole([0.3, yt - 0.5, zs - 0.4], [0.3, yt + 2.3, zs - 0.4], 0.035, L.flat, [150, 120, 70], 6);
  F(m, 0.3, yt + 2.2, zs - 0.4, 1.5, 0.85);
  if (b.sg) {
    const W = Math.min(3.8, q * 2 + 0.9);
    m.box(-W / 2 - 0.08, W / 2 + 0.08, top - 0.12, top + W * 0.1465, zf + 0.3, zf + 0.36, L.flat, e);
    S(b.sg, 0, top - 0.06 + W * 0.073, zf + 0.38, W, W * 0.1465, m);
  }
  floor(m, -w, w, -d, d, p);
  floor(m, -st, st, d, d + 1.3, p, 0);
  floor(m, -q - 0.15, q + 0.15, -d * 0.86, zf + 0.15, p + 0.3, p + 0.3, top);
  floor(m, -q - 0.15, q + 0.15, zf + 0.15, zf + 0.5, p + 0.3, p);
  for (const g of [-1, 1]) {
    stop(m, g < 0 ? -w : w - 0.18, g < 0 ? -w + 0.18 : w, -d, d, { thin: 1 });
    stop(m, g < 0 ? -w : st, g < 0 ? -st : w, d - 0.18, d, { thin: 1 });
    stop(m, g < 0 ? -st - 0.1 : st, g < 0 ? -st : st + 0.1, d, d + 1.1, { thin: 1 });
    for (const z of [zf - 0.12, zm + 0.3]) stop(m, g * (q - 0.12) - 0.17, g * (q - 0.12) + 0.17, z - 0.17, z + 0.17, { thin: 1 });
  }
  stop(m, -w, w, -d, -d + 0.18, { thin: 1 });
  if (nandi) stop(m, -0.42, 0.42, d - 1.95, d - 0.55, { thin: 1 });
  bell(m, 0, top, zf - 0.55, p + 0.3 + 1.98, 0.8 + 0.25 * k);
};
T.dehri = (m, b, r, S) => {
  // Sachiyar Mataji: a small shrine under a tree inside a low wall, one end of it yellow with a red border
  const w = b.w / 2,
    d = b.d / 2,
    W = [242, 236, 224],
    R_ = [184, 44, 38],
    G = [58, 134, 126];
  for (const [a, c, e, f] of [
    [-w, d, -0.95, d],
    [0.95, d, w, d],
    [w, -d, -w, -d],
    [-w, -d, -w, d],
  ])
    wallRun(m, a, c, e, f, 1.4, L.oldplaster, W, { cap: [214, 206, 192], cl: L.plaster });
  wallRun(m, w, d, w, -d, 1.4, L.plaster, [244, 200, 62], { cap: R_, cl: L.plaster });
  m.sub(w + 0.1, 0, 0, Math.PI / 2, () => {
    m.box(-d, d, 0, 0.16, 0, 0.02, L.flat, R_, { skip: 'b' });
    for (const s of [-1, 1]) m.box(s * (d - 0.08) - 0.08, s * (d - 0.08) + 0.08, 0.16, 1.4, 0, 0.02, L.flat, R_, { skip: 'b' });
    for (const s of [-0.2, 0, 0.2]) m.box(s - 0.03, s + 0.03, 0.8, s ? 1.08 : 1.18, 0, 0.02, L.flat, R_, { skip: 'b' });
    m.box(-0.23, 0.23, 0.76, 0.82, 0, 0.02, L.flat, R_, { skip: 'b' });
    m.box(-0.03, 0.03, 0.36, 0.78, 0, 0.02, L.flat, R_, { skip: 'b' });
  });
  for (const s of [-1, 1]) {
    m.box(s * 1.15 - 0.2, s * 1.15 + 0.2, 0, 2.1, d - 0.2, d + 0.2, L.plaster, W, { ao0: 0.7 });
    m.sub(s * 0.94, 0.12, d, s > 0 ? 1.4 : -1.4, () => {
      const f = v => -s * v;
      for (const y of [0, 0.7, 1.3]) m.box(Math.min(0, f(0.9)), Math.max(0, f(0.9)), y, y + 0.05, -0.02, 0.02, L.flat, G);
      for (let i = 0; i <= 6; i++) m.pole([f(i * 0.15), 0, 0], [f(i * 0.15), 1.34, 0], 0.012, L.flat, G, 4);
    });
  }
  m.box(-1.55, 1.55, 2.1, 2.62, d - 0.06, d + 0.06, L.flat, R_);
  S(b.sg, 0, 2.36, d + 0.08, 3.0, 0.44, m);
  m.box(-1.2, 1.2, 0, 0.14, d + 0.2, d + 0.9, L.concrete, CEM);
  m.box(-w + 0.1, w - 0.1, 0, 0.05, -d + 0.1, d - 0.1, L.floor, [214, 204, 188], { skip: 'u' });
  const z = -d + 2.2,
    k = 1.25;
  m.box(-k - 0.3, k + 0.3, 0, 0.4, z - k - 0.3, z + k + 0.5, L.plaster, R_, { lt: L.floor, tt: [236, 226, 212] });
  m.box(-k, k, 0.4, 2.5, z - k, z + k, L.plaster, W, { ao0: 0.75 });
  m.box(-0.55, 0.55, 0.42, 1.85, z + k, z + k + 0.03, L.flat, [150, 34, 32], { skip: 'b' });
  m.box(-0.26, 0.26, 0.45, 1.1, z + k + 0.03, z + k + 0.06, L.flat, [240, 120, 40], { skip: 'b' });
  m.box(-k - 0.2, k + 0.2, 2.5, 2.64, z - k - 0.2, z + k + 0.2, L.plaster, R_);
  for (let i = 0; i < 4; i++) {
    const g = k * (1 - i * 0.24);
    m.box(-g, g, 2.64 + i * 0.3, 2.94 + i * 0.3, z - g, z + g, L.plaster, i % 2 ? [250, 214, 150] : W);
  }
  kalash(m, 0, z, 3.84, 0.6);
  pennant(m, 1.9, d - 1.0, 0, 5.2, [206, 32, 36]);
  floor(m, -w, w, -d, d, 0.05);
  floor(m, -1.2, 1.2, d, d + 0.95, 0.1, 0.02);
  for (const [a, c, e, f] of [
    [-w - 0.12, -w + 0.12, -d, d],
    [w - 0.12, w + 0.12, -d, d],
    [-w, w, -d - 0.12, -d + 0.12],
    [-w, -0.95, d - 0.2, d + 0.2],
    [0.95, w, d - 0.2, d + 0.2],
  ])
    stop(m, a, c, e, f, { thin: 1 });
  stop(m, -k - 0.3, k + 0.3, z - k - 0.3, z + k + 0.5);
  // the bell hangs from an iron arm in front of the shrine
  m.pole([0, 2.57, z + k], [0, 2.57, z + k + 0.8], 0.025, L.flat, IRON, 5);
  bell(m, 0, 2.56, z + k + 0.74, 2.0, 0.8);
};
T.shelter = (m, b, r, S) => {
  // old yellow waiting room beside the pan parlour: four pillars, deep shade, posters
  const w = b.w / 2,
    d = b.d / 2,
    c = [236, 214, 156],
    h = 3.0;
  m.box(-w, w, 0, 0.3, -d, d, L.concrete, CEM, { lt: L.floor });
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.plaster, c));
  m.wall(-w, w, 0.3, h, -d + 0.2, L.plaster, c, [hole(-w * 0.55, 1.3, 1.1, 1.1), hole(w * 0.5, 0.3, 1.0, 2.0)], { shade: 0.72 });
  m.quad(
    [-w * 0.55 - 0.55, 1.3, -d + 0.15],
    [-w * 0.55 + 0.55, 1.3, -d + 0.15],
    [-w * 0.55 + 0.55, 2.4, -d + 0.15],
    [-w * 0.55 - 0.55, 2.4, -d + 0.15],
    L.glass,
    [0, 0, 0],
  );
  m.quad(
    [w * 0.5 - 0.5, 0.3, -d + 0.15],
    [w * 0.5 + 0.5, 0.3, -d + 0.15],
    [w * 0.5 + 0.5, 2.3, -d + 0.15],
    [w * 0.5 - 0.5, 2.3, -d + 0.15],
    L.planks,
    [96, 80, 66],
    0.6,
  );
  for (const s of [1, -1])
    m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
      m.wall(-d, d, 0, h, 0, L.plaster, c);
      m.sub(0, 0, -0.18, Math.PI, () => m.wall(-d, d, 0, h, 0, L.plaster, c, [], { shade: 0.75 }));
    });
  for (const [i, x] of [-w + 0.3, -w * 0.32, w * 0.34, w - 0.3].entries()) {
    m.box(x - 0.26, x + 0.26, 0.3, h, d - 0.5, d, L.plaster, c, { ao0: 0.7 });
    m.box(
      x - 0.2,
      x + 0.2,
      1.9,
      2.5,
      d,
      d + 0.012,
      L.flat,
      [
        [246, 214, 60],
        [40, 150, 90],
        [120, 190, 226],
        [246, 214, 60],
      ][i],
      { skip: 'b' },
    );
    if (i === 1) m.box(x - 0.2, x + 0.2, 1.4, 1.85, d, d + 0.012, L.flat, [206, 60, 44], { skip: 'b' });
  }
  m.box(-w - 0.2, w + 0.2, h, h + 0.14, -d - 0.1, d + 0.75, L.concrete, [196, 186, 168], { ao0: 0.7 });
  m.box(-w, w, h + 0.14, h + 1.25, d - 0.45, d - 0.2, L.oldplaster, c, { ao0: 0.8 });
  m.box(w * 0.3, w * 0.8, h + 1.25, h + 1.75, d - 0.45, d - 0.2, L.oldplaster, c);
  for (const s of [-1, 1]) m.box(s > 0 ? w - 0.25 : -w, s > 0 ? w : -w + 0.25, h + 0.14, h + 1.0, -d, d - 0.45, L.oldplaster, c);
  if (b.sg) S(b.sg, -w * 0.28, h + 0.72, d - 0.18, 3.6, 0.72, m);
  else {
    // no board: two posters, bleached by the sun
    m.quad(
      [-w * 0.8, h + 0.4, d - 0.18],
      [-w * 0.25, h + 0.4, d - 0.18],
      [-w * 0.25, h + 0.95, d - 0.18],
      [-w * 0.8, h + 0.95, d - 0.18],
      L.flat,
      [226, 232, 238],
    );
    m.quad(
      [w * 0.35, h + 0.55, d - 0.18],
      [w * 0.6, h + 0.55, d - 0.18],
      [w * 0.6, h + 1.15, d - 0.18],
      [w * 0.35, h + 1.15, d - 0.18],
      L.flat,
      [226, 232, 238],
    );
  }
  m.box(-w + 0.4, w * 0.25, 0.3, 0.75, -d + 0.25, -d + 0.75, L.concrete, [200, 184, 150]);
  // bench under the tree
  m.sub(1.3, 0, d + 4.3, -0.35, () => {
    m.box(-1.0, 1.0, 0.58, 0.63, -0.2, 0.2, L.planks, [206, 176, 132]);
    for (const x of [-0.92, 0.92]) for (const z of [-0.16, 0.16]) m.pole([x, 0, z], [x, 0.58, z], 0.02, L.flat, [150, 74, 50], 4);
    for (const x of [-0.92, 0.92]) m.pole([x, 0.2, -0.16], [x, 0.2, 0.16], 0.016, L.flat, [150, 74, 50], 4);
    stop(m, -1.05, 1.05, -0.25, 0.25, { thin: 1 });
  });
  // young tree in a fence of thorns, a table with water pots, a crate, iron rail towards the shop
  m.sub(w + 0.05, 0, d + 1.9, 0, () => {
    m.lathe(
      [
        [0.3, 0],
        [0.33, 0.5],
        [0.3, 1.0],
        [0.24, 1.25],
      ],
      0,
      0,
      9,
      L.hay,
      [128, 104, 84],
      { ribs: [9, 0.12] },
    );
    m.fine(() => {
      for (let i = 0; i < 26; i++) {
        const a = r() * 6.28,
          y = 0.1 + r() * 1.1;
        m.pole(
          [Math.cos(a) * 0.3, y, Math.sin(a) * 0.3],
          [Math.cos(a + 0.5) * 0.42, y + (r() - 0.3) * 0.5, Math.sin(a + 0.5) * 0.42],
          0.008,
          L.flat,
          [128, 104, 84],
          3,
        );
      }
    });
    m.pole([0, 0.6, 0], [0.05, 1.9, 0.03], 0.02, L.flat, [110, 88, 68], 4);
    for (let i = 0; i < 14; i++) {
      const a = r() * 6.28,
        y = 1.45 + r() * 0.6,
        q = 0.1 + r() * 0.2;
      m.tri([0.04, y, 0.02], [Math.cos(a) * q, y + 0.12, Math.sin(a) * q], [Math.cos(a + 0.7) * q, y + 0.02, Math.sin(a + 0.7) * q], L.flat, [96, 128, 58]);
      m.tri([0.04, y, 0.02], [Math.cos(a + 0.7) * q, y + 0.02, Math.sin(a + 0.7) * q], [Math.cos(a) * q, y + 0.12, Math.sin(a) * q], L.flat, [82, 112, 50]);
    }
  });
  m.fine(() => {
    m.box(w * 0.42, w * 0.62, 0.98, 1.02, d + 0.1, d + 0.5, L.planks, [128, 84, 62]);
    for (const x of [w * 0.44, w * 0.6]) for (const z of [d + 0.14, d + 0.46]) m.pole([x, 0, z], [x, 0.98, z], 0.02, L.flat, [112, 72, 54], 4);
    for (const x of [w * 0.47, w * 0.57])
      m.lathe(
        [
          [0.07, 1.02],
          [0.13, 1.1],
          [0.13, 1.2],
          [0.07, 1.27],
          [0.09, 1.3],
        ],
        x,
        d + 0.3,
        10,
        L.flat,
        [186, 96, 62],
      );
    m.box(-w * 0.62, -w * 0.5, 0, 0.32, d + 0.15, d + 0.5, L.flat, [190, 44, 40]);
    m.pole([-w - 0.75, 0.95, d - 0.1], [-w + 0.1, 0.85, d - 0.1], 0.045, L.flat, [150, 92, 70], 6);
    m.pole([-w - 0.7, 0, d - 0.1], [-w - 0.7, 0.95, d - 0.1], 0.04, L.flat, [150, 92, 70], 6);
  });
};

/* ---------- what blocks the way ---------- */
// for what is not simply a box: solid(width, depth, right, forward, only for vehicles). People walk up the steps of a temple
export const steps = (b, solid) => solid(b.w, b.d, 0, 0, 1);
SOLID.mandir = SOLID.dehri = steps;
// a wall round a yard with a way in at the front, g wide and off metres to the right of the middle
export const walled = ({ w, d }, solid, g, off = 0) => {
  for (const s of [-1, 1]) {
    const n = (w - g) / 2 - s * off;
    solid(0.3, d, (s * w) / 2, 0);
    solid(n, 0.3, s * (w / 2 - n / 2), d / 2);
  }
  solid(w, 0.3, 0, -d / 2);
};
SOLID.temple = (b, solid) => {
  if (!b.open) walled(b, solid, 4.4);
  solid(9.4, 14.4, 0, -2.5, 1);
};

/* ---------- landmarks on the ground ---------- */
// boards are cut from one picture; their corners go into st = { P, N, T, I }
export const signer = (rects, st) => {
  const sign = (id, x, y, z, w, h, m) => {
    const q = rects[id];
    if (!w || !q) return;
    const i = st.P.length / 3;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      st.P.push(...m.w(x + (a * w) / 2, y + (b * h) / 2, z));
      st.N.push(m.s, 0, m.c);
      st.T.push(q[0] + (q[2] * (a + 1)) / 2, q[1] + (q[3] * (1 - b)) / 2);
    }
    st.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  // a board cut into slices, for lettering on a curve
  sign.quad = (id, p, u0, u1, m) => {
    const q = rects[id],
      i = st.P.length / 3;
    if (!q) return;
    p.forEach((v, k) => {
      st.P.push(...m.w(...v));
      st.N.push(m.s, 0, m.c);
      st.T.push(q[0] + q[2] * (k === 1 || k === 2 ? u1 : u0), q[1] + (k < 2 ? q[3] : 0));
    });
    st.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  // a board of any shape: corners p going round it, and where each is on the picture (0..1, from the top left)
  sign.fan = (id, p, t, m) => {
    const q = rects[id],
      i = st.P.length / 3;
    if (!q) return;
    p.forEach((v, k) => {
      st.P.push(...m.w(...v));
      st.N.push(m.s, 0, m.c);
      st.T.push(q[0] + q[2] * t[k][0], q[1] + q[3] * t[k][1]);
    });
    for (let k = 1; k < p.length - 1; k++) st.I.push(i, i + k, i + k + 1);
  };
  return sign;
};
// the height a building stands at; a paved yard lies a little lower than a floor
export const baseOf = b => {
  const q = Math.min(4, (b.w + b.d) / 4);
  return Math.min(H(b.x, b.y), H(b.x + q, b.y + q), H(b.x - q, b.y - q)) + (b.t === 'temple' || b.t === 'school' ? 0.02 : 0.04);
};
export function drawLandmark(m, b, sign) {
  newFeet();
  m.at(b.x, baseOf(b), -b.y, b.r);
  T[b.t](m, b, rng(b.s), sign, () => {}, []);
}
const LOOK = { brick: L.brick, block: L.sandstone, iron: L.sandstone, rough: L.sandstone, old: L.oldplaster, mud: L.oldplaster };
export function drawWall(m, { x, y, a, q, dy, h, c, k, sg, j }, sign) {
  m.at(x, dy, -y, a);
  if (k === 'gate') metalGate(m, q, h, c);
  else if (k === 'bars') {
    for (const g of [0, q]) m.box(g - 0.2, g + 0.2, 0, h + 0.2, -0.2, 0.2, L.concrete, [176, 164, 154], { ao0: 0.6 });
    for (const g of [0.22, q / 2 + 0.02]) m.sub(g, 0, 0, 0, () => barLeaf(m, q / 2 - 0.24, h, c, h * 0.34));
  } else {
    const bare = k === 'iron' || k === 'rough'; // cement blocks all over, no plaster anywhere
    wallRun(m, 0, 0, q, 0, h, LOOK[k] ?? L.plaster, c, {
      cap: c.map(v => v * 0.86),
      cl: bare ? L.sandstone : L.plaster,
      s: ['block', 'iron', 'rough'].includes(k) ? 1.05 : 0,
    });
    if (k === 'mud')
      m.fine(() => {
        // the top has crumbled
        for (let i = 0, g = rng(x * 31 + y); i < q / 0.24; i++)
          m.box(i * 0.24, i * 0.24 + 0.16 + g() * 0.08, h, h + 0.05 + g() * 0.09, -0.12, 0.12, L.concrete, dim(c, 0.82 + g() * 0.22), {
            skip: 'u',
            u: g(),
          });
      });
    if (bare)
      m.fine(() => {
        // the last row is uneven
        for (let u = 0.1, g = rng(x * 17 + y * 5); u < q - 0.5; u += 0.42 + g() * 0.5)
          m.box(u, u + 0.3 + g() * 0.12, h, h + 0.05 + g() * 0.055, -0.1, 0.1, L.sandstone, dim(c, 0.86 + g() * 0.2), { skip: 'u', u: g(), s: 1.05 });
      });
    if (k === 'iron') {
      // brown angle irons stand up out of the wall, waiting for a fence
      m.box(-0.03, 0.03, h, h + 0.85, -0.03, 0.03, L.flat, [104, 54, 44], { skip: 'u' });
      if (j % 2 === 0) m.fine(() => m.box(-0.17, 0.19, h - 0.13, h + 0.1, -0.15, 0.15, L.brick, [220, 200, 190], { skip: 'u' }));
    }
    const e = k === 'posts' ? 0.16 : 0.1;
    if (bare)
      m.box(
        -0.15,
        0.15,
        0,
        h + 0.03,
        -0.12,
        0.12,
        L.sandstone,
        c.map(v => v * 0.94),
        { s: 1.05, ao0: 0.6, skip: 'lr' },
      );
    else m.box(-e, e, 0, h + 0.06, -0.14, 0.14, L.plaster, ['block', 'old', 'mud'].includes(k) ? c.map(v => v * 0.9) : [190, 104, 84]);
  }
  // boards read from the right-hand side of the wall, walking from its first point to its last
  if (sg) sign(sg, q / 2, h * 0.5, 0.105, q - 0.4, h - 0.12, m);
}
// builds every landmark once without showing it, to learn what one bumps into, stands on, rings or climbs
export function survey(data) {
  const solids = [],
    flags = [],
    cattle = [],
    nothing = () => {};
  nothing.quad = nothing.fan = nothing;
  newFeet();
  for (const b of data.b) {
    const m = new Mesher(16384);
    // ride = only for vehicles: people walk up the steps instead
    const solid = (w = b.w, d = b.d, dx = 0, dz = 0, ride = 0) => {
      const c = Math.cos(b.r),
        s = Math.sin(b.r);
      solids.push({ x: b.x + c * dx + s * dz, z: -b.y - s * dx + c * dz, c, s, w: w / 2, d: d / 2, ride });
    };
    m.at(b.x, baseOf(b), -b.y, b.r);
    const extra = [];
    T[b.t](m, b, rng(b.s), nothing, (m, x, y, z, w, h) => flags.push([...m.w(x, y, z), w, h]), extra);
    extra.forEach(p => {
      const q = m.w(p[0], 0, p[1]);
      cattle.push([q[0], -q[2], b.r, 0]);
    });
    if (SOLID[b.t]) SOLID[b.t](b, solid);
    else if (!T[b.t].own) solid(); // own = it has set its own blocks with stop()
  }
  const walls = [];
  for (const { p, h, c, k, sg } of data.walls || [])
    for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i],
        [bx, by] = p[i + 1],
        n = Math.hypot(bx - ax, by - ay),
        a = Math.atan2(by - ay, bx - ax),
        N = k === 'gate' || sg ? 1 : Math.max(1, Math.round(n / ({ posts: 3.8, iron: 3.3 }[k] || 9)));
      for (let j = 0; j < N; j++) {
        const x = ax + ((bx - ax) * j) / N,
          y = ay + ((by - ay) * j) / N,
          q = n / N;
        walls.push({ x, y, a, q, h, c, k, sg, j, dy: Math.min(H(x, y), H(x + (bx - ax) / N, y + (by - ay) / N)) - 0.05 });
        solids.push({ x: x + (Math.cos(a) * q) / 2, z: -(y + (Math.sin(a) * q) / 2), c: Math.cos(a), s: Math.sin(a), w: q / 2, d: 0.15 });
      }
    }
  solids.push(...FEET.walls);
  return { solids, flags, cattle, walls, feet: { ...FEET } };
}
