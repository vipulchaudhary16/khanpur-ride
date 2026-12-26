// What stands beside and on the roads of every place: boards and signs on posts, speed breakers, kerbs in the middle of a divided
// highway, bridges. Where they are comes from village.json: boards, signs, bumps, and med and br of a road.
import { L } from './mesher.js';

const GREY = [240, 236, 226];

// a point beside a road: s metres along it, d metres from its middle, side 1 = left of its direction; ry = the way the road goes there
export const beside = (roads, r, s, side, d) => {
  const p = roads.pos(roads.by[r], s, {}),
    x = p.x - p.dy * side * d,
    y = p.y + p.dx * side * d;
  return { x, y, z: roads.ground(x, y).y, ry: Math.atan2(p.dx, -p.dy) };
};
// a board on two posts, y0 above the ground
export const onPosts = (m, sign, id, w, h, y0) => {
  for (const s of [-1, 1]) m.pole([s * w * 0.38, -0.3, -0.062], [s * w * 0.38, y0 + h, -0.062], 0.038, L.flat, [120, 122, 126], 6);
  m.box(-w / 2 - 0.03, w / 2 + 0.03, y0 - 0.03, y0 + h + 0.03, -0.03, 0, L.flat, [110, 112, 116]);
  sign(id, 0, y0 + h / 2, 0.012, w, h, m);
};
// white stone with a coloured head
export const milestone = (m, head) => {
  m.box(-0.24, 0.24, -0.1, 0.62, -0.11, 0.11, L.plaster, [250, 246, 236]);
  m.lathe(
    [
      [0.24, 0.6],
      [0.22, 0.72],
      [0.15, 0.8],
      [0, 0.84],
    ],
    0,
    0,
    10,
    L.plaster,
    head,
  );
};
// a road sign on a striped post: round ones give a limit, three-cornered ones warn
const roadSign = (m, sign, id) => {
  const round = id[0] === 's',
    n = round ? 20 : 3,
    R = round ? 0.36 : 0.47,
    cy = round ? 2.4 : 2.34,
    turn = Array.from({ length: n }, (_, i) => Math.PI / 2 + (i / n) * 6.28318),
    p = turn.map(t => [Math.cos(t) * R, cy + Math.sin(t) * R, 0]);
  for (let i = 0; i < 6; i++) m.pole([0, i * 0.4 - 0.1, -0.04], [0, i * 0.4 + 0.3, -0.04], 0.032, L.flat, i % 2 ? [246, 246, 242] : [40, 40, 42], 6);
  // the picture: middle and size of the ring or of the triangle on its square
  sign.fan(
    id,
    p,
    turn.map(t => (round ? [0.5 + Math.cos(t) * 0.485, 0.5 - Math.sin(t) * 0.485] : [0.5 + Math.cos(t) * 0.56, 0.62 - Math.sin(t) * 0.56])),
    m,
  );
  sign.fan(
    id,
    p.map(q => [q[0], q[1], -0.012]).reverse(),
    turn.map(() => [0.03, 0.03]),
    m,
  );
};
// a low back of tar across the road with worn stripes
const speedBreaker = (m, roads, r, s0) => {
  const w = r.w / 2 + (r.w > 5 ? -0.15 : 0.1),
    N = 8,
    n = Math.max(4, Math.round((2 * w) / 0.62)),
    P = {},
    at = (u, i) => {
      // u = to the left of the road's direction, i = step along the back
      roads.pos(r, s0 - 1.5 + (3 * i) / N, P);
      const x = P.x - P.dy * u,
        y = P.y + P.dx * u;
      return [x, roads.ground(x, y).y + 0.022, -y];
    };
  m.at(0, 0, 0, 0);
  m.dust = false;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < n; j++) {
      const a = w - (2 * w * j) / n,
        b = w - (2 * w * (j + 1)) / n,
        stripe = i > 0 && i < N - 1 && j % 2;
      m.quad(at(a, i), at(b, i), at(b, i + 1), at(a, i + 1), L.asphalt, stripe ? [250, 226, 150] : [150, 146, 142], 0.96);
    }
  m.dust = true;
};

// what is drawn with the 80 m squares; add(x, y, f) puts f(mesher, sign) into the square of that point
export function roadside(data, roads, add) {
  // reads for people who ride along the road's direction (dir 1) or against it (-1); stands on their left
  const post = ([r, x, y, dir, id], d, draw) => {
    if (!roads.by[r]) return;
    const p = beside(roads, r, roads.near(roads.by[r], x, y).s, dir, roads.by[r].w / 2 + d);
    add(p.x, p.y, (m, sign) => {
      m.at(p.x, p.z, -p.y, p.ry + (dir > 0 ? Math.PI : 0));
      draw(m, sign, id);
    });
  };
  for (const b of data.boards || []) post(b, 2.2, (m, sign, id) => onPosts(m, sign, id, ...b.slice(5)));
  for (const b of data.signs || []) post(b, 1.5, roadSign);
  for (const r of roads.list)
    for (const s of r.hump || []) {
      const mid = beside(roads, r.id, s, 1, 0);
      add(mid.x, mid.y, m => speedBreaker(m, roads, r, s));
      for (const side of [1, -1]) {
        const p = beside(roads, r.id, s, side, r.w / 2 + 0.75);
        add(p.x, p.y, m => {
          m.at(p.x, p.z, -p.y, p.ry);
          for (let i = 0; i < 4; i++) m.pole([0, i * 0.24 - 0.05, 0], [0, i * 0.24 + 0.2, 0], 0.06, L.flat, i % 2 ? [246, 246, 242] : [196, 40, 36], 7);
        });
      }
    }
}

// what is seen from far and therefore always there: every entry draws one piece of road with the mesher it is given
export const spans = roads => [
  ...roads.list.flatMap(r =>
    (r.med || []).map(
      ([a, b], i) =>
        m =>
          median(m, roads, r, a, b, i),
    ),
  ),
  ...roads.list.flatMap(r =>
    (r.br || []).map(
      ([a, b]) =>
        m =>
          bridge(m, roads, r, a, b),
    ),
  ),
];
// the middle of a divided highway from a to b: striped kerbs near the gap in it, plain ones further off, dry earth between
// With mw given (half its width) it is a narrow one: old grey kerbs, black and white only at its two ends.
function median(m, roads, r, a, b, part) {
  const gap = r.med.length < 2 ? null : part ? a : b,
    out = r.mw || 1.2, // from the middle to the outer and the inner edge of the kerbs
    in_ = r.mw ? r.mw - 0.17 : 1,
    paint = [part ? [238, 234, 226] : [236, 190, 40], [44, 42, 42]],
    P = {},
    height = s => roads.pos(r, s, P).h;
  m.dust = false;
  for (let s = a; s < b - 0.5;) {
    const e = Math.min(s + 8, b),
      l = (e - s) / 2,
      h0 = height(s),
      h1 = height(e),
      h = (h0 + h1) / 2 + 0.03,
      up = (t, z) => z + ((h1 - h0) * t) / (2 * l), // follows the slope of the road
      plain = r.mw ? s > a && e < b : gap === null || Math.abs(s - gap) > 283,
      n = plain ? 1 : Math.round((e - s) / 1.3);
    roads.pos(r, s + l, P);
    m.at(P.x, h, -P.y, Math.atan2(P.dy, P.dx));
    for (let i = 0; i < n; i++) {
      const x0 = -l + (i * 2 * l) / n,
        x1 = x0 + (2 * l) / n,
        c = plain ? (r.mw ? [186, 172, 152] : [214, 206, 192]) : paint[(i + Math.round(s / 8)) % 2],
        k = plain ? L.concrete : L.plaster,
        [a0, b0, a1, b1] = [up(x0, -0.12), up(x1, -0.12), up(x0, 0.27), up(x1, 0.27)];
      m.quad([x0, a0, out], [x1, b0, out], [x1, b1, out], [x0, a1, out], k, c);
      m.quad([x1, b0, -out], [x0, a0, -out], [x0, a1, -out], [x1, b1, -out], k, c);
      m.quad([x0, a1, out], [x1, b1, out], [x1, b1, in_], [x0, a1, in_], k, c);
      m.quad([x0, a1, -in_], [x1, b1, -in_], [x1, b1, -out], [x0, a1, -out], k, c);
    }
    m.quad(
      [-l, up(-l, 0.25), in_],
      [l, up(l, 0.25), in_],
      [l, up(l, 0.25), -in_],
      [-l, up(-l, 0.25), -in_],
      ...(r.mw ? [L.sand, [226, 208, 184]] : [L.drygrass, [236, 220, 176]]),
    );
    // closed at its two ends
    if (s === a) m.quad([-l, up(-l, -0.12), -out], [-l, up(-l, -0.12), out], [-l, up(-l, 0.27), out], [-l, up(-l, 0.27), -out], L.concrete, [226, 220, 208]);
    if (e === b) m.quad([l, up(l, -0.12), out], [l, up(l, -0.12), -out], [l, up(l, 0.27), -out], [l, up(l, 0.27), out], L.concrete, [226, 220, 208]);
    s = e;
  }
  m.dust = true;
}
// a deck on piers with a low wall on both sides
function bridge(m, roads, r, lo, hi) {
  const e = r.w / 2 + 0.55,
    n = Math.max(1, Math.round((hi - lo) / 6)),
    l = (hi - lo) / n,
    P = {};
  m.dust = false;
  for (let i = 0; i < n; i++) {
    roads.pos(r, lo + (i + 0.5) * l, P);
    m.at(P.x, P.h, -P.y, Math.atan2(P.dy, P.dx));
    m.box(-l / 2, l / 2, -0.95, -0.07, -e, e, L.concrete, [232, 228, 218], { skip: 't' });
    for (const s of [1, -1]) {
      const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
      m.box(-l / 2, l / 2, -0.5, 0.2, ...z(e - 0.12, e + 0.22), L.concrete, GREY);
      for (const q of [-l / 2, -l / 6, l / 6]) m.box(q - 0.12, q + 0.12, 0.2, 1.0, ...z(e - 0.05, e + 0.17), L.concrete, GREY);
      for (const g of [0.45, 0.86]) m.box(-l / 2, l / 2, g, g + 0.11, ...z(e, e + 0.12), L.concrete, r.med ? GREY : [248, 214, 90]);
    }
    if (i && i % 2 === 0)
      for (const q of r.med ? [-0.4, 0, 0.4] : r.k === 'hwy' ? [-0.6, 0, 0.6] : [0])
        m.box(-l / 2 - 0.45, -l / 2 + 0.45, -8, -0.95, q * r.w - 0.8, q * r.w + 0.8, L.concrete, [222, 218, 208]);
  }
  m.dust = true;
}
