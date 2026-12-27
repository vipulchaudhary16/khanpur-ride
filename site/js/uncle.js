// The uncle: white full-sleeve shirt worn loose over dark trousers, brown leather shoes, short hair combed back, a thick moustache.
import {
  mul,
  app,
  add,
  sub,
  dot,
  cross,
  len,
  unit,
  mix,
  clamp,
  ease,
  X,
  Y,
  Z,
  open,
  top,
  share,
  dye,
  only,
  join,
  cut,
  smooth,
  pack,
  seated,
  frameOf,
  jointsOf,
  Pose,
  seat,
  rise,
  milking,
  curl,
  fist,
  shoe,
  along,
  TORSO,
  LA,
  RA,
  TAU,
} from './hero.js';

const SHIRT = [238, 235, 231],
  SEAM = [196, 191, 187],
  BUTTON = [150, 143, 134],
  TROUSER = [61, 50, 45],
  CREASE = [72, 60, 54],
  LEATHER = [72, 40, 25],
  SOLE = [34, 23, 17],
  HAIR = [
    [38, 31, 27],
    [47, 39, 34],
    [42, 34, 30],
    [54, 46, 41],
  ],
  GREY = [88, 82, 78];
// always the same "random" numbers
const dice = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
// a value from a table [[at, value], ...]
const look = (T, x) => {
  let i = 1;
  while (i < T.length - 1 && x > T[i][0]) i++;
  const [a, b] = [T[i - 1], T[i]],
    t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
  return a[1] + (b[1] - a[1]) * t;
};
// every triangle into four, and the new points pulled out so that the form gets rounder
function round(M, k = 0.7) {
  smooth(M);
  const key = v => v.p.map(a => Math.round(a * 4000)).join(),
    id = new Map(),
    half = (a, b) => {
      const n = Math.min(a, b) + '.' + Math.max(a, b);
      if (!id.has(n)) {
        const A = M.v[a],
          B = M.v[b],
          q = mix(A.p, B.p, 0.5),
          w = {};
        let d = [0, 0, 0];
        if (key(A) !== key(B)) for (const V of [A, B]) d = add(d, V.n, -dot(sub(q, V.p), V.n) / 2);
        for (const V of [A, B]) for (const e in V.w) w[e] = (w[e] || 0) + V.w[e] / 2;
        id.set(n, M.v.length);
        M.v.push({ ...A, p: add(q, d, k), c: mix(A.c, B.c, 0.5).map(Math.round), w });
      }
      return id.get(n);
    };
  const t = [];
  for (const [a, b, c] of M.t) {
    const x = half(a, b),
      y = half(b, c),
      z = half(c, a);
    t.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
  }
  M.t = t;
  return M;
}
// the outside of a shape along a line: where it goes through, and what moves that spot
const caster = (M, ok) => {
  const T = M.t.map(q => q.map(i => M.v[i])).filter(q => ok(...q));
  return (o, d, far) => {
    let best = null;
    for (const [a, b, c] of T) {
      const e1 = sub(b.p, a.p),
        e2 = sub(c.p, a.p),
        h = cross(d, e2),
        g = dot(e1, h);
      if (Math.abs(g) < 1e-10) continue;
      const s = sub(o, a.p),
        u = dot(s, h) / g;
      if (u < -0.01 || u > 1.01) continue;
      const q = cross(s, e1),
        v = dot(d, q) / g;
      if (v < -0.01 || u + v > 1.01) continue;
      const t = dot(e2, q) / g;
      if (t > 0 && (!best || (far ? t > best.t : t < best.t))) best = { t, u, v, a, b, c };
    }
    if (!best) return null;
    const { t, u, v, a, b, c } = best,
      w = {};
    for (const [V, k] of [
      [a, 1 - u - v],
      [b, u],
      [c, v],
    ])
      for (const e in V.w) w[e] = (w[e] || 0) + V.w[e] * Math.max(k, 0);
    return { p: add(o, d, t), n: unit(cross(sub(b.p, a.p), sub(c.p, a.p))), w };
  };
};
// a sheet of points, rows by columns; ring = the last column joins the first
function sheet(R, ring) {
  const n = R[0].length,
    t = [];
  for (let r = 1; r < R.length; r++)
    for (let i = 0; i < (ring ? n : n - 1); i++) {
      const a = (r - 1) * n + i,
        b = (r - 1) * n + ((i + 1) % n);
      t.push([a, b, a + n], [b, b + n, a + n]);
    }
  return { v: R.flat(), t };
}
const turned = M => ({ v: M.v, t: M.t.map(([a, b, c]) => [a, c, b]) });

function body(man) {
  const M = open(man),
    J = jointsOf(man, M),
    dark = v => v.g === 0 && Math.max(...v.c) < 40,
    WIDE = [
      [0.96, 0.153],
      [1.0, 0.163],
      [1.06, 0.14],
      [1.1, 0.14],
      [1.14, 0.153],
      [1.2, 0.158],
      [1.26, 0.172],
    ],
    WANT = [
      [0.96, 0.17],
      [1.03, 0.17],
      [1.08, 0.169],
      [1.14, 0.166],
      [1.2, 0.166],
      [1.26, 0.174],
    ];
  // ears stay skin, the old hair goes
  const ear = v => Math.abs(v.p[0]) > 0.0785 && v.p[1] < 1.608 && v.p[2] > 0.018 && v.p[2] < 0.08;
  for (const v of M.v) {
    const [x, y, z] = v.p,
      a = share(v, [...LA, ...RA]),
      b = top(v),
      q = [x, y, z];
    v.dark = dark(v);
    if (b < 4 && y > 0.8 && y < 1.47 && v.g !== 2) {
      const w = 1 - a;
      // straight sides and the belly of a man who eats well
      if (y < 1.26) q[0] += w * x * (look(WANT, y) / look(WIDE, y) - 1);
      const f = ease(-0.02, 0.08, z);
      q[2] += w * f * (0.034 * Math.exp(-(((y - 1.07) / 0.085) ** 2)) + 0.008 * Math.exp(-(((y - 1.25) / 0.08) ** 2)));
      q[2] -= w * (1 - f) * 0.012 * Math.exp(-(((y - 1.08) / 0.1) ** 2));
    }
    // sleeves with room in them
    if (v.g === 1 && a > 0.5 && b > 3 && b < 10) {
      const i = b % 3 === 1 ? b : b - 1 + (b % 3 === 2 ? 1 : 0),
        s = b % 3 === 0 ? b - 1 : b,
        A = J[s],
        d = sub(J[s + 1], A),
        t = clamp(dot(sub(q, A), d) / dot(d, d), 0, 1.1),
        c = add(A, d, t),
        k = s % 3 === 1 ? 0.1 * ease(0.2, 0.5, t) : 0.2 - 0.06 * t;
      q.splice(0, 3, ...add(c, sub(q, c), 1 + k * ease(0.5, 0.9, a)));
      void i;
    }
    // trousers that hang straight from the thigh
    if (v.g === 2) {
      const h = x > 0 ? 10 : 13,
        s = y > J[h + 1][1] ? h : h + 1,
        A = J[s],
        d = sub(J[s + 1], A),
        t = clamp((q[1] - A[1]) / d[1], -0.2, 1.2),
        c = add(A, d, t),
        r = [q[0] - c[0], 0, q[2] - c[2] + 0.004],
        l = Math.hypot(r[0], r[2]) || 1,
        u = [r[0] / l, 0, r[2] / l],
        low = s === h + 1,
        R = low ? 0.077 - 0.003 * t + 0.014 * Math.abs(u[2]) * t : mix([0.106], [0.08], ease(0.35, 1, t))[0],
        k = low ? 1 : ease(0.25, 0.8, t);
      if (y < 0.86) {
        const L = l + (R - l) * k * (low ? 0.94 : 0.85);
        q[0] = c[0] + u[0] * L;
        q[2] = c[2] - 0.004 + u[2] * L;
        const inner = 0.012; // the legs do not go through each other
        if (Math.abs(q[0]) < inner || q[0] * x < 0) q[0] = Math.sign(x || 1) * inner;
      }
    }
    // a fuller face
    if (b === 3 && y < 1.6) {
      q[0] += x * 0.07 * ease(1.45, 1.5, y) * (1 - ease(1.55, 1.6, y)) * (1 - ease(0.1, 0.15, z));
      q[1] -= 0.004 * Math.exp(-(((y - 1.475) / 0.02) ** 2)) * ease(0.05, 0.1, z);
    }
    v.p = q;
  }
  const hands = [curl(M, J, 6, 0.9), curl(M, J, 9, 0.9)],
    is = g => (a, b, c) => a.g === g && b.g === g && c.g === g;
  // under the shirt nothing of the trousers is seen
  let S = only(M, is(1));
  const P = only(M, (a, b, c) => is(2)(a, b, c) && Math.min(a.p[1], b.p[1], c.p[1]) < 0.93),
    old = v => v.dark && v.p[1] > 1.525 && top(v) === 3,
    hairy = (a, b, c) => [a, b, c].every(old) && !(Math.max(a.p[1], b.p[1], c.p[1]) < 1.62 && Math.min(a.p[2], b.p[2], c.p[2]) > 0.11),
    H = only(
      M,
      (a, b, c) =>
        [a, b, c].every(v => v.g === 0) &&
        (!hairy(a, b, c) || [a, b, c].every(ear)) &&
        ![a, b, c].every(v => [12, 15].includes(top(v))) &&
        ![a, b, c].every(v => v.dark && v.p[1] < 1.56),
    );
  for (const v of H.v) if (v.dark && ear(v)) v.c = [138, 92, 68];
  const neckOval = (x, z, g = 0) => Math.hypot(x / (0.067 + g), (z - 0.03) / (0.066 + g)) - 1;
  // what shows of the shoulders beside the neck becomes shirt
  for (const v of S.v) v.c = dye(v, SHIRT);
  {
    const E = new Map(),
      k = i => S.v[i].p.map(a => Math.round(a * 4000)).join();
    for (const q of S.t)
      for (let i = 0; i < 3; i++) {
        const e = [k(q[i]), k(q[(i + 1) % 3])].sort().join('|');
        E.set(e, (E.get(e) || 0) + 1);
      }
    const rim = new Set();
    for (const [e, n] of E) if (n === 1) e.split('|').forEach(a => rim.add(a));
    S.v
      .map((v, i) => [v, k(i)])
      .forEach(([v, a]) => {
        if (!rim.has(a) || v.p[1] < 1.36 || Math.abs(v.p[0]) > 0.16) return;
        const g = Math.atan2(v.p[0], v.p[2] - 0.03),
          f = ease(0.2, 1, Math.cos(g));
        v.p = [Math.sin(g) * 0.063, mix([1.458], [1.405], f)[0], 0.03 + Math.cos(g) * 0.06 + 0.008 * f];
      });
  }
  round(S);
  // below the belly the shirt is made anew: it hangs from there in soft folds to a curved hem, higher at the sides
  const body_ = v => share(v, [...LA, ...RA]) < 0.4,
    WAIST = 1.035;
  cut(
    S,
    v => (body_(v) ? v.p[1] - WAIST : 1),
    () => SHIRT,
  );
  S = only(S, (...q) => q.reduce((s, v) => s + (body_(v) ? v.p[1] - WAIST : 1), 0) > 0);
  {
    const legs = caster(only(M, is(2)), () => true),
      seen = new Set(),
      edge = S.v
        .filter(v => body_(v) && Math.abs(v.p[1] - WAIST) < 1e-6)
        .map(v => ({ ...v, g_: Math.atan2(v.p[0], v.p[2] - 0.03) }))
        .sort((a, b) => a.g_ - b.g_)
        .filter(v => {
          const k = Math.round(v.g_ * 60);
          return !seen.has(k) && seen.add(k);
        }),
      big = [Math.max(...edge.map(v => Math.abs(v.p[0]))), Math.max(...edge.map(v => v.p[2])) - 0.03, 0.03 - Math.min(...edge.map(v => v.p[2]))],
      SIDE = [
        [0.83, 0.199],
        [0.88, 0.196],
        [0.96, 0.184],
        [WAIST, big[0]],
      ],
      FRONT = [
        [0.83, big[1] + 0.001],
        [0.95, big[1] + 0.003],
        [WAIST, big[1]],
      ],
      BACK = [
        [0.83, 0.163],
        [0.9, 0.163],
        [0.97, 0.142],
        [WAIST, big[2]],
      ],
      hem = g => 0.832 + 0.042 * Math.abs(Math.sin(g)) ** 4,
      spot = (v, y, o = 0) => {
        const g = v.g_,
          k = ease(1.03, 0.85, y),
          f = 1 + 0.03 * k * Math.sin(g * 8 + 1.9 * Math.sin(g * 2 + 0.6)),
          z = v.p[2] - 0.03,
          x_ = (v.p[0] * look(SIDE, y) * f) / big[0],
          z_ = (z * look(z > 0 ? FRONT : BACK, y) * f) / (z > 0 ? big[1] : big[2]),
          l = Math.hypot(x_, z_),
          d = [x_ / l, 0, z_ / l],
          leg = legs([0, y, 0.03], d, 1),
          R = Math.max(l, leg ? mix([l], [Math.hypot(leg.p[0], leg.p[2] - 0.03) + 0.013], k)[0] : 0) + o,
          q = ease(WAIST, 0.93, y),
          w = {};
        for (const [W, m] of [
          [v.w, leg ? 1 - q : 1],
          [leg ? leg.w : {}, q],
        ])
          for (const e in W) w[e] = (w[e] || 0) + W[e] * m;
        return { p: [d[0] * R, y, 0.03 + d[2] * R], g: 0, w };
      },
      rows = [
        ...Array.from({ length: 9 }, (_, i) => [(1 - i / 9) ** 1.1, 0, 0, SHIRT]),
        [0, 0.0165, 0, SHIRT],
        [0, 0.0145, 0, SEAM],
        [0, 0.0125, 0.0008, SHIRT],
        [0, 0.001, 0.0008, SHIRT],
        [0, -0.001, -0.002, SEAM],
        [0, 0.045, -0.011, [168, 163, 158]],
      ].map(([t, u, o, c], r) =>
        edge.map(v => {
          const h = hem(v.g_);
          return r ? { ...spot(v, h + 0.0165 * (t > 0 ? 1 : 0) + (WAIST - h - 0.0165) * t + u, o), c } : { p: [...v.p], g: 0, w: v.w, c };
        }),
      ),
      n = S.v.length,
      T = sheet(rows, 1);
    S.v.push(...T.v);
    S.t.push(...turned(T).t.map(q => q.map(i => i + n)));
  }
  const front = caster(S, (a, b, c) => [a, b, c].every(v => (top(v) < 3 || (v.p[1] < WAIST && body_(v))) && v.p[2] > 0)),
    chest = (x, y) => front([x, y, 0.4], [0, 0, -1]) || { p: [x, y, 0.09], n: [0, 0, 1], w: { 2: 1 } };
  // open at the top button
  for (const L of [S, H])
    cut(
      L,
      v => {
        const [x, y, z] = v.p;
        if (L === H)
          return (top(v) === 3 && y > 1.46) || (z > 0.05 && Math.abs(x) < 0.05)
            ? -1
            : Math.min(neckOval(x, z, 0.004), 1.466 - y, y - 1.2) * (y > 1.3 && y < 1.5 && Math.abs(x) < 0.2 ? 1 : 0) - 1e-5;
        return z < 0.02 || y < 1.3 ? -1 : (y > 1.386 ? 0.03 : 0.42 * (y - 1.366)) - Math.abs(x);
      },
      () => (L === H ? SHIRT : [146, 100, 75]),
    );
  const parts = [S];
  // the button strip, with a seam on both sides
  {
    const rows = [],
      ys = Array.from({ length: 28 }, (_, i) => 1.368 - (i / 27) * 0.532);
    for (const y of ys)
      rows.push(
        [
          [-0.0185, -0.001, SEAM],
          [-0.017, 0.0032, SEAM],
          [-0.0135, 0.0036, SHIRT],
          [0, 0.004, SHIRT],
          [0.0135, 0.0036, SHIRT],
          [0.017, 0.0032, SEAM],
          [0.0185, -0.001, SEAM],
        ].map(([x, o, c]) => {
          const s = chest(x, y);
          return { p: add(s.p, [0, 0, 1], o), c, g: 0, w: s.w };
        }),
      );
    parts.push(turned(sheet(rows)));
    for (let i = 0; i < 7; i++) {
      const y = 1.352 - i * 0.072,
        s = chest(0, y),
        v = [{ p: add(s.p, [0, 0, 0.0075]), c: [214, 208, 198], g: 0, w: s.w }],
        t = [];
      for (const [r, o, c] of [
        [0.0042, 0.0075, [214, 208, 198]],
        [0.0066, 0.006, BUTTON],
      ])
        for (let j = 0; j < 10; j++) v.push({ p: add(s.p, [Math.cos((j / 10) * TAU) * r, Math.sin((j / 10) * TAU) * r, o]), c, g: 0, w: s.w });
      for (let j = 0; j < 10; j++) {
        const k = (j + 1) % 10;
        t.push([0, 1 + j, 1 + k], [1 + j, 11 + j, 1 + k], [1 + k, 11 + j, 11 + k]);
      }
      parts.push({ v, t });
    }
  }
  // the pocket on his left side
  {
    const rows = [],
      W = [-1, -0.94, -0.6, 0, 0.6, 0.94, 1];
    for (const r of [0, 0.03, 0.12, 0.15, 0.5, 0.8, 0.97, 1])
      rows.push(
        W.map(u => {
          const x = 0.093 + u * 0.042,
            y = 1.296 - r * 0.1 - 0.012 * (1 - Math.abs(u)) * r,
            s = chest(x, y),
            edge = Math.abs(u) === 1 || r === 1;
          return {
            p: add(s.p, s.n[2] < 0 ? [0, 0, 1] : s.n, edge ? 0 : r === 0 ? 0.006 : 0.0045),
            c: Math.abs(u) > 0.9 || r > 0.9 || r === 0.15 ? SEAM : SHIRT,
            g: 0,
            w: s.w,
          };
        }),
      );
    parts.push(turned(sheet(rows)));
  }
  // collar: up from the neckline, over, and down to its two points
  {
    const N = 44,
      rows = [[], [], [], [], [], []],
      down = caster(S, (a, b, c) => [a, b, c].every(v => v.p[1] > 1.3));
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * 2 - 1,
        g = s * Math.PI * 0.925, // 0 = the back
        f = ease(0.5, 1, Math.abs(s)),
        tip = ease(0.72, 0.97, Math.abs(s)),
        dir = [-Math.sin(g), -Math.cos(g)],
        at = (rx, rz, y) => [dir[0] * rx, y, 0.03 + dir[1] * rz + 0.012 * f],
        top_ = mix([1.487], [1.446], f)[0],
        A = at(0.066, 0.062, mix([1.45], [1.392], f)[0]),
        B = at(0.0615, 0.0585, top_),
        C = at(0.0655, 0.0625, top_ + 0.003),
        side = Math.sign(dir[0]) || 1;
      let D = at(0.09, 0.079, mix([1.443], [1.402], f)[0]);
      const hit = down([D[0], 1.6, D[2]], [0, -1, 0]);
      if (hit) D[1] = Math.max(Math.min(hit.p[1] + 0.001, top_ - 0.026), 1.38);
      const q = chest(side * 0.052, 1.366);
      D = mix(D, [side * 0.052, 1.366, q.p[2] + 0.009], tip);
      const E = add(mix(C, D, 0.45), [dir[0] * 0.006, 0.004, dir[1] * 0.006]),
        w = { 2: 0.85, 3: 0.15 };
      [
        [A, SHIRT],
        [B, SHIRT],
        [C, SHIRT],
        [E, SHIRT],
        [mix(E, D, 0.86), SEAM],
        [D, SHIRT],
      ].forEach(([p, c], r) => rows[r].push({ p, c, g: 0, w }));
    }
    const o = sheet(rows);
    parts.push(o, { v: o.v.map(v => ({ ...v })), t: turned(o).t });
  }
  // cuffs with a button
  for (const a of [5, 8]) {
    const d = sub(J[a + 1], J[a]),
      n = unit(d),
      e = unit(cross(n, [0, 0, 1])),
      f = cross(n, e),
      end = S.v.filter(v => top(v) === a || top(v) === a + 1),
      last = Math.max(...end.map(v => dot(sub(v.p, J[a]), n))),
      ring = end.filter(v => dot(sub(v.p, J[a]), n) > last - 0.05),
      mid = ring.reduce((s, v) => add(s, sub(v.p, add(J[a], n, dot(sub(v.p, J[a]), n))), 1 / ring.length), [0, 0, 0]),
      r = ring.reduce((s, v) => s + len(sub(sub(v.p, add(J[a], n, dot(sub(v.p, J[a]), n))), mid)) / ring.length, 0),
      rows = [
        [-0.062, 0.98, SEAM],
        [-0.06, 1.13, SEAM],
        [-0.054, 1.15, SHIRT],
        [-0.004, 1.12, SHIRT],
        [0.004, 1.1, SEAM],
        [0.008, 1.02, SHIRT],
        [0.0, 0.7, SEAM],
      ].map(([u, k, c]) =>
        Array.from({ length: 20 }, (_, i) => {
          const g = (i / 20) * TAU;
          return {
            p: add(
              add(add(J[a], n, last + u), mid),
              add(
                e.map(q => q * Math.cos(g)),
                f,
                Math.sin(g),
              ),
              r * k,
            ),
            c,
            g: 0,
            w: { [a]: 0.9, [a + 1]: 0.1 },
          };
        }),
      );
    const o = sheet(rows, 1);
    const q = o.t[0].map(i => o.v[i].p),
      out = dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), sub(q[0], add(add(J[a], n, last), mid)));
    parts.push(out > 0 ? o : turned(o));
  }
  // trousers with a pressed line down the front; the hem is level and rests on the shoe
  for (const v of P.v) v.c = dye(v, TROUSER);
  round(P, 0.8);
  {
    const E = new Map(),
      k = i => P.v[i].p.map(a => Math.round(a * 4000)).join();
    for (const q of P.t)
      for (let i = 0; i < 3; i++) {
        const e = [k(q[i]), k(q[(i + 1) % 3])].sort().join('|');
        E.set(e, (E.get(e) || 0) + 1);
      }
    const rim = new Set();
    for (const [e, n] of E) if (n === 1) e.split('|').forEach(a => rim.add(a));
    P.v
      .map((v, i) => [v, k(i)])
      .forEach(([v, a]) => {
        const f = v.p[2] - J[12][2];
        if (rim.has(a) && v.p[1] < 0.2) v.p[1] = 0.048 + 0.16 * Math.max(f - 0.01, 0);
        else if (v.p[1] < 0.2) v.p[1] = Math.max(v.p[1], 0.075 + 0.16 * Math.max(f - 0.01, 0));
      });
  }
  parts.push(P, H);
  // the pressed line: a narrow ridge down the front of each leg
  {
    const leg = caster(P, (a, b, c) => [a, b, c].every(v => share(v, [10, 11, 13, 14]) > 0.3));
    for (const h of [10, 13]) {
      const rows = [];
      for (let i = 0; i <= 20; i++) {
        const y = 0.84 - (i / 20) * 0.775,
          s = y > J[h + 1][1] ? h : h + 1,
          t = clamp((y - J[s][1]) / (J[s + 1][1] - J[s][1]), 0, 1),
          cx = mix(J[s], J[s + 1], t)[0],
          q = [-1, 0, 1].map(u => leg([cx + u * 0.007, y, 0.4], [0, 0, -1]));
        if (q.every(Boolean)) rows.push(q.map((o, j) => ({ p: add(o.p, [0, 0, 1], j === 1 ? 0.0045 : -0.0005), c: j === 1 ? CREASE : TROUSER, g: 0, w: o.w })));
      }
      parts.push(turned(sheet(rows)));
    }
  }
  parts.push(...headHair(H));
  const shoes = [12, 15].map(b =>
    shoe(J[b], b, { z0: -0.082, z1: 0.212, wide: 0.05, high: 0.084, sole: 0.02, col: LEATHER, base: SOLE, sock: [30, 26, 25], up: [0.044, 0.05, 0.12] }),
  );
  for (const s of shoes) for (const v of s.v) if (v.c === LEATHER && v.p[1] < 0.03) v.c = mix(LEATHER, SOLE, 0.45).map(Math.round);
  for (const p of parts) smooth(p);
  return { M: join(...parts, ...shoes.map(smooth)), J, hands, shoes };
}

// Hair on the skull: a line of its own round the forehead, temples and ears, thin at the edge, combed back in strands. And the moustache.
function headHair(H) {
  const R = dice(77),
    bone = (a, b, c) => [a, b, c].every(v => top(v) === 3 && !v.dark),
    skull = caster(H, bone),
    C = [0, 1.612, 0.047],
    LINE = [
      [0, 1.667],
      [14, 1.668],
      [26, 1.675],
      [36, 1.673],
      [46, 1.652],
      [54, 1.622],
      [59, 1.578],
      [70, 1.572],
      [76, 1.6],
      [82, 1.611],
      [98, 1.61],
      [106, 1.585],
      [116, 1.56],
      [150, 1.538],
      [180, 1.534],
    ],
    N = 120,
    K = 13,
    rows = Array.from({ length: K }, () => []),
    w = { 3: 1 };
  for (let i = 0; i < N; i++) {
    const g = ((i + 0.5) / N) * TAU - Math.PI,
      deg = Math.abs((g * 180) / Math.PI),
      line = look(LINE, deg) + (R() - 0.5) * 0.0022,
      ray = el => {
        const d = [Math.sin(g) * Math.cos(el), Math.sin(el), Math.cos(g) * Math.cos(el)],
          h = skull(C, d);
        return h ? { d, p: h.p } : { d, p: add(C, d, 0.085) };
      };
    let lo = -1.2,
      hi = 1.2;
    for (let j = 0; j < 9; j++) {
      const m = (lo + hi) / 2;
      ray(m).p[1] > line ? (hi = m) : (lo = m);
    }
    const side = ease(50, 75, deg) * (1 - ease(100, 125, deg)),
      strand = i % 2 ? 0.0014 : -0.0014,
      grey = ease(48, 58, deg) * (1 - ease(92, 118, deg)) * 0.75,
      base = HAIR[Math.floor(R() * HAIR.length)];
    for (let r = 0; r < K; r++) {
      const t = (r / (K - 1)) ** 1.35,
        o = ray(hi + (Math.PI / 2 - 0.02 - hi) * t),
        up = ease(1.6, 1.69, o.p[1]),
        thick = mix([0.007 + 0.002 * side], [0.0165 - 0.004 * ease(120, 180, deg)], up)[0],
        l = r === 0 ? -0.001 : 0.0012 + thick * ease(0, 0.42, t) + strand * (1 - ease(0.8, 1, t)) + (R() - 0.5) * 0.0012;
      const c = R() < grey * (1 - ease(1.6, 1.65, o.p[1])) ? GREY : R() < 0.25 ? HAIR[Math.floor(R() * HAIR.length)] : base;
      rows[r].push({ p: add(o.p, o.d, l), c: r === 0 ? mix(c, [112, 76, 57], 0.55).map(Math.round) : c, g: 0, w });
    }
  }
  const hair = sheet(rows, 1);
  hair.v.push({ p: add(C, [0, 1, 0], 0), c: HAIR[0], g: 0, w });
  {
    const last = rows[K - 1],
      m = last.reduce((s, v) => add(s, v.p, 1 / N), [0, 0, 0]),
      o = (K - 1) * N;
    hair.v[hair.v.length - 1].p = m;
    for (let i = 0; i < N; i++) hair.t.push([o + i, o + ((i + 1) % N), hair.v.length - 1]);
  }
  // moustache
  const face = caster(H, bone),
    U = 26,
    mo = Array.from({ length: 7 }, () => []);
  for (let i = 0; i <= U; i++) {
    const u = (i / U) * 2 - 1,
      a = Math.abs(u),
      x = u * 0.0365,
      hi = 1.5475 - 0.004 * a ** 2 - 0.011 * a ** 3 + (a < 0.12 ? -0.002 * (1 - a / 0.12) : 0),
      lo = 1.5275 - 0.001 * (1 - a) - 0.0065 * a ** 2,
      fat = 0.0046 * (1 - a ** 4) * (0.75 + 0.25 * ease(0, 0.15, a)),
      base = HAIR[Math.floor(R() * HAIR.length)];
    for (let r = 0; r < 7; r++) {
      const t = r / 6,
        y = hi + (lo - hi) * t + (r === 6 ? (R() - 0.5) * 0.003 : 0),
        lip = face([x, 1.5385, 0.4], [0, 0, -1]) || { p: [x, y, 0.14] },
        s = { p: [x, y, clamp((face([x, y, 0.4], [0, 0, -1]) || lip).p[2], lip.p[2] - 0.004, lip.p[2] + 0.002)] },
        q = add(s.p, [0, 0, 1], fat * Math.sin(Math.PI * (0.12 + 0.76 * t)) * 1.15 + (i % 2 ? 0.0007 : 0) - (r === 0 || r === 6 ? 0.0008 : 0));
      // stays in front of the lip
      mo[r].push({ p: q, c: R() < 0.1 ? GREY.map(v => v * 0.7) : base, g: 0, w });
    }
  }
  return [hair, turned(sheet(mo))];
}

export function uncle(cr) {
  const { man, dada } = cr,
    { M, J, hands, shoes } = body(man),
    Jm = jointsOf(man, open(man)),
    Jd = jointsOf(dada, open(dada)),
    F = [],
    clips = {},
    clip = (n, L) => {
      clips[n] = L.length;
      F.push(...L);
    },
    N = man.clips.walk,
    walk = Array.from({ length: N }, (_, i) => frameOf(man, 'walk', i)),
    foot = walk.map(f => new Pose(Jm, f).solve().at),
    a0 = (foot.reduce((b, f, i) => (f[12][2] > foot[b][12][2] ? i : b), 0) / N) * TAU,
    wide = 0.13;
  // an easy walk: belly first, shoulders back, feet turned out, short swing of the arms
  clip(
    'walk',
    walk.map((f, i) => {
      const P = new Pose(J, f, Jm),
        a = (i / N) * TAU - a0,
        s = Math.cos(a - Math.PI / 2),
        g = Math.cos(a);
      P.root = add(P.root, [0.02 * s, -0.012, 0]);
      P.turn(TORSO, mul(X(-0.055), Z(-0.03 * s)));
      P.turn([3], X(0.05));
      P.turn(LA, mul(X(0.1 * g + 0.04), Z(wide))).turn(RA, mul(X(-0.1 * g + 0.04), Z(-wide)));
      for (const [h, S] of [
        [10, 1],
        [13, -1],
      ]) {
        const p = foot[i][h + 2];
        P.turn([h + 2], Y(0.24 * S));
        P.stand(
          h,
          [p[0] + Jm[h + 2][0] * 0.05, p[1], along(foot, i, a0, h) * 0.96],
          add(sub(foot[i][h + 1], foot[i][h]), [0.05 * S, 0, 0.1]),
          shoes[h === 10 ? 0 : 1],
        );
      }
      return P.frame();
    }),
  );
  // standing with his hands together behind his back
  const base = new Pose(J, frameOf(man, 'stand', 0), Jm),
    still = (i, n, back = true) => {
      const P = new Pose(J, frameOf(man, 'stand', 0), Jm),
        a = (i / n) * TAU,
        ft = new Pose(Jm, frameOf(man, 'stand', 0)).solve().at;
      P.root = add(P.root, [0.01 * Math.sin(a), -0.012, 0]);
      P.turn(TORSO, mul(X(-0.05 - 0.012 * (1 + Math.cos(2 * a))), Z(-0.015 * Math.sin(a))));
      P.turn([3], mul(X(0.045), Y(0.28 * Math.sin(a) * Math.abs(Math.sin(a)))));
      if (back)
        for (const [h, S] of [
          [4, 1],
          [7, -1],
        ]) {
          P.reach(h, [0.035 * S, 0.93 + (S > 0 ? 0.02 : 0), -0.182 - (S > 0 ? 0.03 : 0)], [0.75 * S, 0, -0.55]);
          P.R[h + 2] = mul(mul(Y(-0.9 * S), Z(0.5 * S)), P.R[h + 1]);
        }
      else P.turn(LA, Z(wide)).turn(RA, Z(-wide));
      for (const [h, S] of [
        [10, 1],
        [13, -1],
      ]) {
        P.turn([h + 2], Y(0.24 * S));
        P.stand(h, add(ft[h + 2], [0.03 * S, 0, 0]), undefined, shoes[h === 10 ? 0 : 1]);
      }
      return P;
    };
  clip(
    'stand',
    Array.from({ length: 16 }, (_, i) => still(i, 16).frame()),
  );
  {
    const P = still(0, 16, false);
    P.R[7] = mul(mul(Z(0.12), X(-2.5)), base.R[7]);
    P.R[8] = mul(X(-2.7), base.R[8]);
    P.R[9] = [...P.R[8]];
    clip('bell', [P.frame()]);
  }
  clip(
    'up',
    rise(() => still(0, 16, false), shoes).map(P => P.frame()),
  );
  clip(
    'doh',
    milking(() => still(0, 16, false), shoes).map(P => P.frame()),
  );
  clip('ride', [seat(J, frameOf(man, 'ride'), Jm, { lean: 0.0, elbow: 0.08, back: -0.03 })]);
  clip('bullet', [seat(J, frameOf(man, 'ride'), Jm, { lean: 0.1, elbow: 0.08, back: -0.07 })]);
  clip('drive', [seat(J, frameOf(dada, 'drive'), Jd, { lean: 0.05, elbow: 0.08, back: -0.03 })]);
  return pack('uncle', M, F, clips, 16, { J, hands, seat: seated(fist(M, hands)), cyc: 1.36, pace: 1.35, plant: [a0 / TAU, a0 / TAU + 0.5] });
}
