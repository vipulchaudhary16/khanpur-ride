// Who you are: a boy from the gym or a girl with a swing in her step. Both are shaped here from the villagers in models.json.
import { b64 } from './core.js';
import { uncle } from './uncle.js';

/* ---------- small sums: 3 x 3 turns as rows, points as [x, y, z] ---------- */
const mul = (A, B) => {
    const o = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]);
    return o;
  },
  app = (A, v) => [0, 3, 6].map(r => A[r] * v[0] + A[r + 1] * v[1] + A[r + 2] * v[2]),
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a, b) => add(a, b, -1),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = a => Math.hypot(...a),
  unit = a => a.map(v => v / (len(a) || 1)),
  mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  clamp = (v, a, b) => Math.min(Math.max(v, a), b),
  ease = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  about = ([x, y, z], a) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      k = 1 - c;
    return [
      x * x * k + c,
      x * y * k - z * s,
      x * z * k + y * s,
      x * y * k + z * s,
      y * y * k + c,
      y * z * k - x * s,
      x * z * k - y * s,
      y * z * k + x * s,
      z * z * k + c,
    ];
  },
  X = a => about([1, 0, 0], a),
  Y = a => about([0, 1, 0], a),
  Z = a => about([0, 0, 1], a),
  // the shortest turn from direction a to direction b
  swing = (a, b) => {
    const c = cross(a, b),
      s = len(c);
    return s < 1e-6 ? X(0) : about(unit(c), Math.atan2(s, dot(a, b)));
  },
  I3 = X(0);

/* ---------- bodies ---------- */
// bones: 0 hips, 1 belly, 2 chest, 3 head, 4-6 left arm (+x), 7-9 right arm, 10-12 left leg, 13-15 right leg; the girl also has 16-18 end of the odhni, 19-28 ghaghro, all round
const RING = 10,
  UP = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14, 2, 16, 17, ...Array(RING).fill(0)];
function open(m) {
  const p = b64(m.p, Int16Array),
    c = b64(m.c, Uint8Array),
    k = b64(m.k, Uint8Array),
    w = b64(m.w, Uint8Array),
    i = b64(m.i, Uint16Array),
    v = [],
    t = [];
  for (let n = 0; n < p.length; n += 3) {
    const W = {};
    for (let j = 0; j < 3; j++) if (w[n + j]) W[k[n + j]] = (W[k[n + j]] || 0) + w[n + j] / 255;
    const a = (n / 3) * 4;
    v.push({ p: [p[n] * m.s, p[n + 1] * m.s, p[n + 2] * m.s], c: [c[a], c[a + 1], c[a + 2]], g: c[a + 3], w: W });
  }
  for (let n = 0; n < i.length; n += 3) t.push([i[n], i[n + 1], i[n + 2]]);
  return { v, t };
}
const top = v => +Object.keys(v.w).reduce((a, b) => (v.w[a] >= v.w[b] ? a : b)),
  share = (v, L) => L.reduce((s, b) => s + (v.w[b] || 0), 0),
  // cloth keeps its folds: the old shade times a new colour
  dye = (v, col) => {
    const l = (v.c[0] * 0.3 + v.c[1] * 0.6 + v.c[2] * 0.1) / 225;
    return col.map(q => clamp(Math.round(q * clamp(l, 0.72, 1.08)), 0, 255));
  };
// keeps the triangles that pass, and the points they use
function only(M, ok) {
  const id = new Map(),
    v = [],
    t = [];
  for (const q of M.t)
    if (ok(...q.map(i => M.v[i])))
      t.push(
        q.map(i => {
          if (!id.has(i)) {
            id.set(i, v.length);
            v.push({ ...M.v[i], p: [...M.v[i].p], w: { ...M.v[i].w } });
          }
          return id.get(i);
        }),
      );
  return { v, t };
}
function join(...L) {
  const o = { v: [], t: [] };
  for (const M of L) {
    const n = o.v.length;
    o.v.push(...M.v);
    o.t.push(...M.t.map(q => q.map(i => i + n)));
  }
  return o;
}
// a clean edge between two colours: cuts triangles where f changes sign; points with f > 0 are painted
function cut(M, f, paint) {
  const F = M.v.map(f),
    id = new Map(),
    n0 = M.v.length,
    t = [],
    on = (a, b, pos) => {
      const k = Math.min(a, b) + '.' + Math.max(a, b) + pos;
      if (!id.has(k)) {
        const A = M.v[a],
          B = M.v[b],
          s = F[a] / (F[a] - F[b]),
          w = {};
        for (const [q, m] of [
          [A, 1 - s],
          [B, s],
        ])
          for (const e in q.w) w[e] = (w[e] || 0) + q.w[e] * m;
        id.set(k, M.v.length);
        const from = F[a] > 0 === !!pos ? A : B;
        M.v.push({ p: mix(A.p, B.p, s), c: [...from.c], g: from.g, w, pos });
      }
      return id.get(k);
    };
  for (const q of M.t) {
    const s = q.map(i => F[i] > 0),
      n = s.filter(Boolean).length;
    if (n % 3 === 0) {
      t.push(q);
      continue;
    }
    const i = s.indexOf(n === 1), // the point that is alone on its side
      [a, b, c] = [q[i], q[(i + 1) % 3], q[(i + 2) % 3]],
      A = s[i] ? 1 : 0;
    t.push([a, on(a, b, A), on(a, c, A)], [on(a, b, 1 - A), b, c], [on(a, b, 1 - A), c, on(a, c, 1 - A)]);
  }
  M.t = t;
  M.v.forEach((v, i) => (i < n0 ? F[i] > 0 : v.pos) && ((v.c = paint(v)), (v.g = 0)));
}
// halves the edges longer than l where there is a line to draw, so that the line comes out smooth
function finer(M, l, where) {
  const id = new Map(),
    half = (a, b) => {
      const A = M.v[a],
        B = M.v[b],
        p = mix(A.p, B.p, 0.5);
      if (len(sub(A.p, B.p)) < l || !where(p)) return -1;
      const k = Math.min(a, b) + '.' + Math.max(a, b);
      if (!id.has(k)) {
        const w = {};
        for (const q of [A, B]) for (const e in q.w) w[e] = (w[e] || 0) + q.w[e] / 2;
        id.set(k, M.v.length);
        M.v.push({ p, c: mix(A.c, B.c, 0.5).map(Math.round), g: A.g, w });
      }
      return id.get(k);
    },
    t = [];
  for (const q of M.t) {
    const h = [half(q[0], q[1]), half(q[1], q[2]), half(q[2], q[0])],
      n = h.filter(v => v >= 0).length;
    if (n === 3) t.push([q[0], h[0], h[2]], [h[0], q[1], h[1]], [h[2], h[1], q[2]], h);
    else if (n) {
      const i = n === 1 ? h.findIndex(v => v >= 0) : (h.indexOf(-1) + 1) % 3, // first cut edge
        [a, b, c] = [q[i], q[(i + 1) % 3], q[(i + 2) % 3]],
        [e, f] = [h[i], h[(i + 1) % 3]];
      n === 1 ? t.push([a, e, c], [e, b, c]) : t.push([e, b, f], [a, e, f], [a, f, c]);
    } else t.push(q);
  }
  M.t = t;
  return M;
}
const spot = v => v.p.map(a => Math.round(a * 4000)).join();
// normals from the shape, smooth over points in the same place
function smooth(M) {
  const N = new Map(),
    key = spot;
  for (const q of M.t) {
    const [a, b, c] = q.map(i => M.v[i].p),
      n = cross(sub(b, a), sub(c, a));
    for (const i of q) {
      const k = key(M.v[i]),
        o = N.get(k);
      o ? o.forEach((_, j) => (o[j] += n[j])) : N.set(k, [...n]);
    }
  }
  for (const v of M.v) v.n = unit(N.get(key(v)) || [0, 1, 0]);
  return M;
}
function pack(name, M, frames, clips, bones, more) {
  const n = M.v.length,
    big = Math.max(...M.v.map(v => Math.max(...v.p.map(Math.abs)))),
    s = big / 32000,
    o = {
      name,
      s,
      bones,
      clips,
      p: new Int16Array(n * 3),
      n: new Int8Array(n * 3),
      c: new Uint8Array(n * 4),
      k: new Uint8Array(n * 3),
      w: new Uint8Array(n * 3),
      i: new Uint16Array(M.t.flat()),
      q: new Int16Array(frames.length * bones * 12),
      ...more,
    };
  M.v.forEach((v, i) => {
    const W = Object.entries(v.w)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3),
      S = W.reduce((a, b) => a + b[1], 0);
    for (let j = 0; j < 3; j++) {
      o.p[i * 3 + j] = Math.round(v.p[j] / s);
      o.n[i * 3 + j] = Math.round(v.n[j] * 127);
      o.k[i * 3 + j] = W[j] ? +W[j][0] : 0;
      o.w[i * 3 + j] = W[j] ? Math.round((W[j][1] / S) * 255) : 0;
    }
    o.w[i * 3] += 255 - o.w[i * 3] - o.w[i * 3 + 1] - o.w[i * 3 + 2];
    o.c.set([...v.c, 0], i * 4);
  });
  frames.forEach((f, i) =>
    o.q.set(
      f.map(v => clamp(Math.round(v * 8192), -32767, 32767)),
      i * bones * 12,
    ),
  );
  return o;
}

// the shape of a body while it rides
const seated = M => {
  const { p, n, k, w, i, s } = pack('', M, [], {}, 0);
  return { p, n, k, w, i, s };
};

/* ---------- skeletons ---------- */
const frameOf = (m, clip, i = 0) => {
  const q = b64(m.m, Int16Array);
  for (const [c, l] of Object.entries(m.clips)) {
    if (c === clip) break;
    i += l;
  }
  const R = [],
    t = [];
  for (let b = 0; b < 16; b++) {
    const e = i * 192 + b * 12,
      a = Array.from(q.subarray(e, e + 12), v => v / 8192);
    R.push([a[0], a[1], a[2], a[4], a[5], a[6], a[8], a[9], a[10]]);
    t.push([a[3], a[7], a[11]]);
  }
  return { R, t };
};
// where every bone hangs on the one above it, at rest: the point that both move to the same place in all frames
function jointsOf(m, M) {
  const F = [];
  for (const [c, l] of Object.entries(m.clips))
    if (!['hail', 'bell', 'pillion', 'up', 'weed', 'dig', 'pick'].includes(c)) for (let i = 0; i < l; i++) F.push(frameOf(m, c, i));
  const J = [null];
  for (let b = 1; b < 16; b++) {
    const a = UP[b];
    let g = [0, 0, 0],
      n = 0;
    for (const v of M.v) {
      const w = Math.min(v.w[a] || 0, v.w[b] || 0);
      if (w > 0.15) {
        g = add(g, v.p, w);
        n += w;
      }
    }
    if (n) g = g.map(v => v / n);
    else {
      // no shared skin: the top end of the lower part
      const L = M.v.filter(v => top(v) === b).sort((p, q) => q.p[1] - p.p[1]);
      g = L.slice(0, 8).reduce((s, v) => add(s, v.p, 1 / Math.min(8, L.length)), [0, 0, 0]);
    }
    const K = 0.05,
      A = [K, 0, 0, 0, K, 0, 0, 0, K],
      r = g.map(v => v * K);
    for (const f of F) {
      const D = f.R[a].map((v, i) => v - f.R[b][i]),
        d = sub(f.t[b], f.t[a]);
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) for (let e = 0; e < 3; e++) A[i * 3 + j] += D[e * 3 + i] * D[e * 3 + j];
        for (let e = 0; e < 3; e++) r[i] += D[e * 3 + i] * d[e];
      }
    }
    const det = dot(A.slice(0, 3), cross(A.slice(3, 6), A.slice(6, 9))),
      S = i => {
        const B = [...A];
        for (let e = 0; e < 3; e++) B[e * 3 + i] = r[e];
        return dot(B.slice(0, 3), cross(B.slice(3, 6), B.slice(6, 9))) / det;
      };
    J[b] = [S(0), S(1), S(2)];
  }
  return J;
}
class Pose {
  // turns of all bones and the place of the hips; the rest follows from the joints
  constructor(J, f, Jf = J) {
    this.J = J;
    this.mid = mix(J[10], J[13], 0.5);
    this.R = f.R.map(r => [...r]);
    this.root = add(app(f.R[0], mix(Jf[10], Jf[13], 0.5)), f.t[0]);
    while (this.R.length < J.length) this.R.push([...this.R[UP[this.R.length]]]);
  }
  turn(bones, T) {
    for (const b of bones) if (this.R[b]) this.R[b] = mul(T, this.R[b]);
    return this;
  }
  solve() {
    const t = [sub(this.root, app(this.R[0], this.mid))];
    this.at = [this.root];
    for (let b = 1; b < this.J.length; b++) {
      const a = UP[b];
      this.at[b] = add(app(this.R[a], this.J[b]), t[a]);
      if (this.slip && this.slip[b]) this.at[b] = add(this.at[b], this.slip[b]); // a shoulder that goes along
      t[b] = sub(this.at[b], app(this.R[b], this.J[b]));
    }
    this.t = t;
    return this;
  }
  // bend a leg (10, 13) or an arm (4, 7) so that its foot or hand comes to p; out = where the knee or elbow points
  reach(a, p, out) {
    this.solve();
    const J = this.J,
      H = this.at[a],
      u = sub(J[a + 1], J[a]),
      l = sub(J[a + 2], J[a + 1]),
      L1 = len(u),
      L2 = len(l),
      d1 = unit(app(this.R[a], u)),
      d2 = unit(app(this.R[a + 1], l)),
      D = sub(p, H),
      n = unit(D),
      d = clamp(len(D), 0.1, (L1 + L2) * 0.998),
      c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    let e = out || sub(this.at[a + 1], H);
    e = unit(add(e, n, -dot(e, n)));
    const k = add(add(H, n, L1 * c), e, L1 * Math.sqrt(1 - c * c)),
      T1 = swing(d1, unit(sub(k, H)));
    this.R[a] = mul(T1, this.R[a]);
    this.R[a + 1] = mul(swing(d2, unit(sub(add(H, n, d), k))), this.R[a + 1]);
    return this.solve();
  }
  // the same, but no part of the shoe goes into the ground
  stand(h, p, out, shoe) {
    this.reach(h, p, out);
    const b = h + 2,
      low = Math.min(...shoe.v.map(v => app(this.R[b], v.p)[1])) + this.t[b][1];
    return low < 0 ? this.reach(h, [p[0], p[1] - low, p[2]], out) : this;
  }
  frame() {
    this.solve();
    return this.R.flatMap((r, b) => [r[0], r[1], r[2], this.t[b][0], r[3], r[4], r[5], this.t[b][1], r[6], r[7], r[8], this.t[b][2]]);
  }
}
const TORSO = [2, 3, 4, 5, 6, 7, 8, 9, 16, 17, 18],
  LA = [4, 5, 6],
  RA = [7, 8, 9],
  TAU = Math.PI * 2,
  // where a foot is along the way in frame i: while it carries, it goes back at an even speed, so it does not slide
  along = (foot, i, a0, h) => {
    const N = foot.length,
      s = Math.round((a0 / TAU) * N) + (h === 13 ? N / 2 : 0),
      k = (((i - s) % N) + N) % N,
      z = n => foot[(s + n) % N][h + 2][2];
    return k < N / 2 ? z(0) + ((z(N / 2) - z(0)) * k) / (N / 2) : z(k);
  },
  // a wave that rests a little at both ends, so a step lands instead of floating
  beat = a => Math.tanh(1.7 * Math.cos(a)) / Math.tanh(1.7);

// after a fall: sits on the ground, then gets up, one frame after the other. still = makes the standing pose this ends in,
// kneel = legs folded to one side, for a long skirt
function rise(still, shoes, kneel) {
  const N = 14;
  return Array.from({ length: N }, (_, i) => {
    const P = still().solve(),
      u = i / (N - 1),
      foot = [10, 13].map(h => [...P.at[h + 2]]),
      hand = [6, 9].map(h => [...P.at[h]]),
      hips = P.root[1],
      down = 1 - ease(0.22, 1, u), // how low he sits
      back = 1 - ease(0.12, 0.62, u), // how far his weight is behind the feet
      push = ease(0.08, 0.42, u) * (1 - ease(0.55, 0.95, u)), // hands on the knees
      prop = 1 - ease(0.05, 0.34, u); // hands on the ground
    P.root = [P.root[0], hips + (0.15 - hips) * down, P.root[2] - (kneel ? 0.12 : 0.4) * back];
    P.turn([0, 1, ...TORSO], X(-0.24 * (1 - ease(0, 0.3, u)) + 0.72 * push + 0.12 * down));
    P.turn([3], X(0.2 * down - 0.4 * push));
    P.solve();
    for (const [n, h, S] of [
      [0, 10, 1],
      [1, 13, -1],
    ]) {
      const f = foot[n],
        p = kneel
          ? [f[0] + 0.34 * back + 0.03 * S * back, f[1] + 0.02 * back, f[2] - (n ? 0.3 : 0.12) * back]
          : [f[0] + 0.05 * S * back, f[1], f[2] + (n ? 0.3 : 0.17) * back],
        out = kneel ? [0.05 * S - 0.9 * back, 0.1, 1] : [(0.05 + 0.25 * back) * S, 0.05 + 1.1 * back, 1];
      P.stand(h, p, out, shoes[n]);
    }
    for (const [n, a, h, S] of [
      [0, 4, 10, 1],
      [1, 7, 13, -1],
    ]) {
      const k = P.at[h + 1],
        r = 1 - push - prop,
        g = [P.root[0] + 0.3 * S, 0.05, P.root[2] - 0.2],
        on = [k[0] + 0.02 * S, k[1] + 0.09, k[2] + 0.03],
        t = [0, 1, 2].map(j => g[j] * prop + on[j] * push + (hand[n][j] + (j === 2 ? 0.1 * push : 0)) * r);
      P.reach(a, t, [0.5 * S, 0.1, -1]);
      P.R[a + 2] = [...P.R[a + 1]];
    }
    if (P.R[16]) for (const b of [16, 17, 18]) P.R[b] = [...P.R[2]];
    return P;
  });
}

// squats and milks: one hand pulls down while the other goes up. In frame 0 the left hand is down, half way through the right one
function milking(still, shoes, kneel) {
  const N = 12;
  return Array.from({ length: N }, (_, i) => {
    const P = still().solve(),
      w = Math.cos((i / N) * TAU),
      foot = [10, 13].map(h => [...P.at[h + 2]]);
    P.root = [P.root[0], 0.3, P.root[2] - 0.12];
    P.turn([0, 1, ...TORSO], X(0.3));
    P.turn(TORSO, Z(-0.02 * w));
    P.turn([3], X(-0.12));
    P.solve();
    for (const [n, h, S] of [
      [0, 10, 1],
      [1, 13, -1],
    ]) {
      const f = foot[n];
      P.stand(h, [f[0] + 0.07 * S, f[1], f[2] + (kneel ? 0 : 0.1)], [(kneel ? 1.3 : 0.6) * S, 1.1, kneel ? 0.7 : 1], shoes[n]); // her knees go more to the sides
    }
    for (const [a, S] of [
      [4, 1],
      [7, -1],
    ]) {
      P.reach(a, [0.055 * S, 0.585 - 0.05 * w * S, P.root[2] + 0.6], [0.7 * S, -0.5, -0.6]);
      P.R[a + 2] = mul(X(0.75), P.R[a + 1]);
    }
    if (P.R[16]) for (const b of [16, 17, 18]) P.R[b] = [...P.R[2]];
    P.tuck = kneel;
    return P;
  });
}

// fingers fold towards the palm and close up, so the hands do not look like rakes
function curl(M, J, a, by) {
  const L = M.v.filter(v => top(v) === a),
    far = L.reduce((b, v) => (len(sub(v.p, J[a])) > len(sub(b.p, J[a])) ? v : b), L[0]),
    d = unit(
      sub(
        L.reduce((s, v) => add(s, v.p, 1 / L.length), [0, 0, 0]),
        J[a],
      ),
    ),
    R = dot(sub(far.p, J[a]), d);
  // the flat way of the hand: the direction across it in which it is widest
  let n = null,
    wide = 0;
  const u0 = unit(cross(d, [0, 1, 0])),
    v0 = cross(d, u0);
  for (let i = 0; i < 24; i++) {
    const g = (i / 24) * Math.PI,
      e = add(
        u0.map(v => v * Math.cos(g)),
        v0,
        Math.sin(g),
      ),
      q = L.map(v => dot(sub(v.p, J[a]), e)),
      w = Math.max(...q) - Math.min(...q);
    if (w > wide) [wide, n] = [w, e];
  }
  let palm = cross(d, n);
  if (palm[1] > 0) palm = palm.map(v => -v);
  const axis = cross(d, palm);
  for (const v of L) {
    v.flat = v.p; // the open hand, for fist
    const r = sub(v.p, J[a]),
      t = dot(r, d) / R;
    let q = r;
    const w = dot(q, n);
    q = add(q, n, -w * 0.38 * ease(0.45, 0.85, t));
    for (const [at, k] of [
      [0.5, 0.55],
      [0.72, 0.75],
    ])
      if (t > at) {
        const c = d.map(v => v * at * R),
          g = by * k * ease(at, at + 0.12, t);
        q = add(c, app(about(axis, g), sub(q, c)));
      }
    v.p = add(J[a], q);
  }
  return { a, o: J[a], d, palm, up: a === 6 ? cross(palm, d) : cross(d, palm), R };
}
const HOLD = 0.018; // radius of a grip
// the same body with its hands closed round a grip: fingers over the top and down the far side, thumb under it
function fist(M, hands) {
  const v = M.v.map(q => ({ ...q })),
    near = new Set();
  for (const h of hands) {
    const L = v
        .filter(q => q.flat && top(q) === h.a)
        .map(q => {
          const r = sub(q.flat, h.o);
          return { q, u: dot(r, h.d), w: dot(r, h.up), h: dot(r, h.palm) }; // along the fingers, towards the thumb, towards the palm
        }),
      u0 = 0.5 * h.R,
      flesh = L.filter(p => p.u > 0.6 * h.R),
      edge = Math.max(...flesh.map(p => p.w)), // where the first finger ends and the thumb begins
      hold = L.filter(p => Math.abs(p.u - u0) < 0.12 * h.R && p.w < edge),
      face = Math.max(...hold.map(p => p.h)),
      c = face + HOLD;
    h.g = add(add(add(h.o, h.d, u0), h.palm, c), h.up, hold.reduce((s, p) => s + p.w, 0) / hold.length); // the middle of the grip
    for (const p of L) {
      let { u, w, h: z } = p;
      const t = u / h.R;
      if (w > edge) {
        // the thumb
        const k = w - edge,
          g = 0.95 * ease(0, 0.03, k);
        w = edge + k * Math.cos(g);
        z += k * Math.sin(g);
      } else w *= 1 - 0.3 * ease(0.45, 0.85, t);
      if (u > u0 && p.w <= edge) {
        const r = c - z,
          g = Math.min((u - u0) / (HOLD + 0.009), 3.7);
        u = u0 + r * Math.sin(g);
        z = c - r * Math.cos(g);
      }
      p.q.p = add(add(add(h.o, h.d, u), h.up, w), h.palm, z);
      near.add(p.q);
    }
  }
  const n = v.map(q => q.n),
    t = M.t.filter(q => q.some(i => near.has(v[i])));
  smooth({ v, t });
  v.forEach((q, i) => near.has(q) || (q.n = n[i]));
  return { v, t: M.t };
}
/* The arms of a rider, for any turn of the bars. m = a body with its hands closed, bars = { at: middle of the left grip, up: where that thumb points,
   f: where its fingers start to go, on: a point of the axis the bars turn about, ax: that axis }; the right side is its mirror image.
   Gives a function that returns the frame of all bones. */
export function holding(m, clip, { at, up, f, on, ax }) {
  let i = 0;
  for (const [c, l] of Object.entries(m.clips)) {
    if (c === clip) break;
    i += l;
  }
  const o = i * m.bones * 12,
    e = [0, 1, 2, 4, 5, 6, 8, 9, 10],
    F = { R: [], t: [] },
    basis = (a, b, c) => [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]],
    flip = v => [-v[0], v[1], v[2]];
  for (let b = 0; b < m.bones; b++) {
    const q = Array.from(m.q.subarray(o + b * 12, o + b * 12 + 12), v => v / 8192);
    F.R.push(e.map(j => q[j]));
    F.t.push([q[3], q[7], q[11]]);
  }
  const sides = m.hands.map(h => {
    const S = h.a === 6 ? v => v : flip,
      u = unit(S(up)),
      d = unit(add(S(f), u, -dot(S(f), u))),
      palm = h.a === 6 ? cross(d, u) : cross(u, d),
      A = basis(h.d, h.up, h.palm),
      B = basis(d, u, palm),
      T = [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
    return { h, R: mul(B, T), p: S(at) };
  });
  return turn => {
    const P = new Pose(m.J, F),
      Q = about(unit(ax), turn);
    for (const { h, R, p } of sides) {
      const r = mul(Q, R),
        g = add(on, app(Q, sub(p, on))),
        w = sub(g, app(r, sub(h.g, h.o))),
        s = h.a - 2,
        far = sub(w, P.solve().at[s]),
        more = len(far) - 0.985 * (len(sub(m.J[s + 1], m.J[s])) + len(sub(m.J[s + 2], m.J[s + 1])));
      // the last bit comes from the shoulder
      if (more > 0) (P.slip = P.slip || {})[s] = unit(far).map(v => v * Math.min(more, 0.05));
      P.reach(s, w);
      P.R[h.a] = r;
    }
    return P.frame();
  };
}
// a shoe round the ankle j: [half width, height] from heel to toe, then a sock or cuff up the leg
function shoe(j, bone, { z0, z1, wide, high, sole, col, base, sock, up, tip = 0 }) {
  const K = 14,
    P = [
      [0, 0.45, 0.62],
      [0.06, 0.72, 0.9],
      [0.2, 0.84, 1],
      [0.36, 0.8, 0.98],
      [0.52, 0.88, 0.74],
      [0.7, 1, 0.55],
      [0.86, 0.9, 0.44],
      [0.96, 0.62, 0.34],
      [1, 0.3, 0.24],
    ],
    v = [],
    t = [],
    w = { [bone]: 1 };
  for (const part of [0, 1])
    P.forEach(([u, a, h]) => {
      const lift = tip * ease(0.8, 1, u);
      for (let i = 0; i < K; i++) {
        const g = (i / K) * TAU,
          c = Math.cos(g),
          e = Math.sin(g),
          x = Math.sign(c) * Math.abs(c) ** 0.8 * wide * a * (part ? 1 : 1.05),
          y = part ? sole + (e > 0 ? e ** 0.85 * (high * h - sole) : 0) : e > 0 ? sole + 0.001 : 0;
        v.push({ p: [j[0] + x, y + lift, j[2] + z0 + (z1 - z0) * u], c: part ? col : base, g: 0, w });
      }
    });
  const n = P.length;
  for (const part of [0, 1]) {
    const o = part * n * K;
    for (let r = 0; r < n - 1; r++)
      for (let i = 0; i < K; i++) {
        const a = o + r * K + i,
          b = o + r * K + ((i + 1) % K);
        t.push([a, b, a + K], [b, b + K, a + K]);
      }
    for (const [r, f] of [
      [0, 1],
      [n - 1, 0],
    ])
      for (let i = 1; i < K - 1; i++) f ? t.push([o + r * K, o + r * K + i + 1, o + r * K + i]) : t.push([o + r * K, o + r * K + i, o + r * K + i + 1]);
  }
  // cuff
  const o = v.length;
  for (const [y, r] of [
    [high * 0.55, up[0] * 1.12],
    [high * 1.0, up[0]],
    [up[2], up[1]],
  ])
    for (let i = 0; i < K; i++) {
      const g = (i / K) * TAU;
      v.push({ p: [j[0] + Math.cos(g) * r, y, j[2] + Math.sin(g) * r * 1.12], c: sock, g: 0, w });
    }
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < K; i++) {
      const a = o + r * K + i,
        b = o + r * K + ((i + 1) % K);
      t.push([a, a + K, b], [b, a + K, b + K]);
    }
  return smooth({ v, t });
}

/* ---------- the boy ---------- */
const SKIN = [152, 103, 76];
function boyBody(man) {
  const M = open(man),
    J = jointsOf(man, M),
    J0 = J.map(j => j && [...j]),
    out = 0.05,
    dark = v => Math.max(...v.c) < 40,
    face = new Set(M.v.filter(v => !dark(v)).map(spot)); // hair that touches the face stays where it is
  for (const v of M.v) {
    const [x, y, z] = v.p,
      a = share(v, [...LA, ...RA]),
      s = Math.sign(x) || 1;
    // arms: round shoulders, thick upper arms, strong forearms
    let q = [x, y, z];
    const b = top(v);
    if (a > 0.35 && b >= 4 && b <= 9) {
      const i = b % 3 === 1 ? b : b % 3 === 2 ? b : null;
      if (i !== null) {
        const A = J0[i],
          B = J0[i + 1],
          d = sub(B, A),
          t = clamp(dot(sub(q, A), d) / dot(d, d), -0.3, 1.1),
          c = add(A, d, t),
          k =
            i % 3 === 1
              ? 1 + 0.42 * Math.exp(-(((t - 0.12) / 0.26) ** 2)) + 0.46 * Math.exp(-(((t - 0.58) / 0.24) ** 2))
              : 1 + 0.34 * Math.exp(-(((t - 0.24) / 0.26) ** 2)) - 0.16 * ease(0.75, 1, t);
        q = add(c, sub(q, c), 1 + (k - 1) * ease(0.35, 0.8, a));
      }
    }
    if (a < 1 && b <= 3 && y > 0.7) {
      const w = 1 - a,
        chest = ease(1.08, 1.27, y) * (1 - ease(1.43, 1.5, y)),
        wide = 1 + 0.2 * chest - 0.1 * ease(0.8, 0.95, y) * (1 - ease(1.05, 1.16, y));
      q[0] += w * x * (wide - 1);
      if (y < 1.47) {
        const pec = Math.exp(-(((Math.abs(x) - 0.08) / 0.065) ** 2) - ((y - 1.3) / 0.07) ** 2) * ease(0.02, 0.08, z),
          lat = Math.exp(-(((Math.abs(x) - 0.11) / 0.07) ** 2) - ((y - 1.27) / 0.1) ** 2) * ease(0, -0.05, z);
        q[2] += w * (0.034 * pec - 0.026 * lat + 0.012 * chest * (z > 0 ? 1 : -0.6));
        q[2] -= w * 0.022 * ease(0.03, 0.12, z) * (1 - ease(1.0, 1.2, y)); // flat stomach
      }
      // the neck runs wide into the shoulders
      const nk = ease(1.4, 1.45, y) * (1 - ease(1.5, 1.56, y));
      q[0] += w * x * 0.24 * nk;
      q[2] += w * (z - 0.02) * 0.14 * nk;
      if (y < 1.47) q[1] += w * 0.018 * Math.exp(-(((Math.abs(x) - 0.08) / 0.05) ** 2)) * ease(1.36, 1.42, y);
      // the jaw
      q[0] += x * 0.1 * ease(1.45, 1.48, y) * (1 - ease(1.53, 1.58, y));
    }
    // hair: short at the sides, some height at the front
    if (b === 3 && dark(v)) {
      const f = face.has(spot(v)) ? 0 : 1,
        h = ease(1.62, 1.68, y) * ease(-0.05, 0.06, z) * f;
      q[1] += 0.02 * h;
      q[0] *= 1 + 0.1 * ease(1.63, 1.69, y) * f;
      if (y > 1.52) v.c = mix([66, 44, 34], [20, 14, 12], ease(1.57, 1.635, y)).map(Math.round);
    }
    // the neck goes down into the vest
    if (b === 3 && v.g === 0 && y < 1.47 && z < 0.09) q[1] -= 0.045 * ease(1.468, 1.44, y);
    // legs
    for (const [h, S] of [
      [10, 1],
      [13, -1],
    ]) {
      const w = share(v, [h, h + 1]);
      if (w > 0.4 && b !== 12 && b !== 15) {
        const i = y > J0[h + 1][1] ? h : h + 1,
          A = J0[i],
          d = sub(J0[i + 1], A),
          t = clamp(dot(sub(q, A), d) / dot(d, d), 0, 1),
          c = add(A, d, t),
          k = i === h ? 0.13 * Math.exp(-(((t - 0.45) / 0.3) ** 2)) : 0.2 * Math.exp(-(((t - 0.25) / 0.2) ** 2));
        const r = sub(q, c);
        q = add(c, r, 1 + k * ease(0.4, 0.8, w));
        q[0] += 0.004 * S * k;
      }
    }
    // the vest goes into the trousers
    if (v.g === 1 && b < 4) {
      const k = ease(1.06, 0.97, y);
      q[0] *= 1 - 0.14 * k;
      q[2] = 0.02 + (q[2] - 0.02) * (1 - 0.16 * k);
    }
    if (v.g === 2 && y > 0.9 && b < 2) {
      const k = ease(0.9, 0.99, y);
      q[0] *= 1 + 0.03 * k;
      q[2] = 0.02 + (q[2] - 0.02) * (1 + 0.05 * k);
    }
    q[0] += s * out * a;
    v.p = q;
  }
  for (const b of [4, 5, 6]) J[b][0] += out;
  for (const b of [7, 8, 9]) J[b][0] -= out;
  const hands = [curl(M, J, 6, 1), curl(M, J, 9, 1)];
  const vest = [44, 46, 54],
    track = [92, 98, 108],
    shirt = v => v.g === 1,
    // a gym vest: bare arms, deep neck
    S = only(M, (a, b, c) => [a, b, c].every(shirt) && Math.max(a.p[1], b.p[1], c.p[1]) > 0.965),
    O = only(
      M,
      (a, b, c) =>
        !([a, b, c].every(v => v.g !== 0) && Math.max(a.p[1], b.p[1], c.p[1]) > 1.01 && ![a, b, c].every(shirt)) &&
        ![a, b, c].every(shirt) &&
        ![a, b, c].every(v => v.g === 0 && [12, 15].includes(top(v))),
    );
  for (const v of S.v) v.c = dye(v, vest);
  for (let i = 0; i < 2; i++) finer(S, 0.034, p => p[1] > 1.12 && Math.abs(p[0]) < 0.25 && Math.abs(p[0]) > 0.02);
  cut(
    S,
    ({ p: [x, y, z] }) => {
      const X = Math.abs(x),
        arm = X - (0.14 + 0.075 * ease(1.31, 1.16, y) + 0.02 * ease(1.36, 1.46, y)),
        neck = y - mix([1.425 + X * X * 5], [1.35 + X * X * 9], ease(-0.03, 0.07, z))[0];
      return Math.max(y > 1.1 || X > 0.26 ? arm : Math.min(arm, -0.001), neck);
    },
    () => SKIN,
  );
  for (const v of O.v) {
    if (v.g === 2) v.c = dye(v, track);
    else if (v.g === 1) v.c = dye(v, vest);
    v.g = 0;
  }
  // a white line down the side of the track pants
  const side = v => {
    const h = v.p[1] > J[11][1] ? 10 : 11,
      c = mix(J[h], J[h + 1], clamp((v.p[1] - J[h][1]) / (J[h + 1][1] - J[h][1]), -0.3, 1));
    return [Math.abs(v.p[2] - c[2]), Math.abs(v.p[0]) - Math.abs(c[0])];
  };
  for (let i = 0; i < 2; i++)
    finer(O, 0.04, p => {
      const [a, b] = side({ p });
      return p[1] < 0.88 && a < 0.03 && b > 0.01;
    });
  cut(
    O,
    v => {
      const [a, b] = side(v);
      return share(v, [10, 11, 13, 14]) < 0.5 || v.g || top(v) % 3 === 0 ? -1 : Math.min(0.011 - a, b - 0.02, 0.87 - v.p[1]);
    },
    () => [228, 228, 226],
  );
  // short beard
  cut(
    O,
    v => {
      const [, y, z] = v.p;
      if (top(v) !== 3 || Math.max(...v.c) < 70) return -1;
      return Math.min(1.53 - y + Math.max(0, 0.06 - z) * 0.9, y - 1.468, z - 0.03);
    },
    () => [62, 43, 35],
  );
  // waistband
  const hips = O.v.filter(v => Math.abs(v.p[1] - 0.955) < 0.03 && share(v, [0, 1, 10, 13]) > 0.8),
    [bx, bf, bb] = [Math.max(...hips.map(v => Math.abs(v.p[0]))), Math.max(...hips.map(v => v.p[2])), Math.min(...hips.map(v => v.p[2]))],
    band = { v: [], t: [] };
  [
    [0.915, 0.99],
    [0.945, 1.035],
    [0.985, 1.03],
    [0.99, 0.9],
  ].forEach(([y, k], r) => {
    for (let i = 0; i < 28; i++) {
      const g = (i / 28) * TAU,
        e = (a, q) => Math.sign(a) * Math.abs(a) ** q;
      band.v.push({
        p: [e(Math.cos(g), 0.85) * bx * k, y, (bf + bb) / 2 + (e(Math.sin(g), 0.85) * (bf - bb) * k) / 2],
        c: [26, 27, 32],
        g: 0,
        w: { 0: 0.8, 1: 0.2 },
      });
      if (r) band.t.push([(r - 1) * 28 + i, r * 28 + i, (r - 1) * 28 + ((i + 1) % 28)], [(r - 1) * 28 + ((i + 1) % 28), r * 28 + i, r * 28 + ((i + 1) % 28)]);
    }
  });
  const kicks = [12, 15].map(b =>
    shoe(J[b], b, {
      z0: -0.075,
      z1: 0.205,
      wide: 0.05,
      high: 0.088,
      sole: 0.026,
      col: [232, 232, 230],
      base: [206, 58, 42],
      sock: [40, 41, 46],
      up: [0.047, 0.056, 0.125],
    }),
  );
  return { M: join(smooth(join(S, O)), smooth(band), ...kicks), J, kicks, hands };
}
function boy(cr) {
  const { man, dada } = cr,
    { M, J, kicks, hands } = boyBody(man),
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
    // the moment the left foot is furthest forward
    a0 = (foot.reduce((b, f, i) => (f[12][2] > foot[b][12][2] ? i : b), 0) / N) * TAU;
  const manner = (P, wide, el = -0.12) => {
    // chest out, arms held off the body as if there were no room for them
    P.turn(TORSO, X(-0.09));
    P.turn([3], X(0.05));
    P.turn(LA, Z(wide)).turn(RA, Z(-wide));
    P.turn([5, 6], mul(Z(-wide * 0.5), X(el))).turn([8, 9], mul(Z(wide * 0.5), X(el)));
    P.turn([6], Y(-0.5)).turn([9], Y(0.5));
  };
  clip(
    'walk',
    walk.map((f, i) => {
      const P = new Pose(J, f, Jm),
        a = (i / N) * TAU - a0,
        s = beat(a - Math.PI / 2), // weight on the left foot
        g = Math.cos(a); // left foot forward
      P.root = add(P.root, [0.026 * s, -0.012 - 0.012 * Math.cos(2 * a), 0]);
      P.turn(TORSO, mul(Y(0.17 * g), Z(-0.075 * s))); // the shoulders roll with every step
      P.turn([3], mul(Y(-0.15 * g), Z(0.05 * s)));
      P.turn([3], X(-0.03 + 0.035 * Math.cos(2 * a - 0.6)));
      P.turn(LA, X(-0.12 * g)).turn(RA, X(0.12 * g));
      P.turn([5, 6], X(0.3 - 0.22 * g)).turn([8, 9], X(0.3 + 0.22 * g));
      manner(P, 0.25, 0);
      for (const [h, S] of [
        [10, 1],
        [13, -1],
      ]) {
        const p = foot[i][h + 2],
          c = Jm[h + 2][0];
        P.turn([h + 2], Y(0.2 * S));
        P.stand(h, [p[0] + c * 0.16, p[1], along(foot, i, a0, h) * 1.14], add(sub(foot[i][h + 1], foot[i][h]), [0.05 * S, 0, 0.12]), kicks[h === 10 ? 0 : 1]);
      }
      return P.frame();
    }),
  );
  const still = (i, n) => {
    const P = new Pose(J, frameOf(man, 'stand', 0), Jm),
      a = (i / n) * TAU,
      b = Math.sin(a),
      ft = new Pose(Jm, frameOf(man, 'stand', 0)).solve().at;
    P.root = add(P.root, [0.012 * Math.sin(a), -0.012, 0]);
    P.turn(TORSO, mul(X(-0.02 * (1 + Math.cos(2 * a))), Z(-0.02 * Math.sin(a))));
    P.turn([3], Y(0.32 * Math.sin(a) * Math.abs(b)));
    manner(P, 0.25 + 0.02 * Math.cos(2 * a));
    for (const [h, S] of [
      [10, 1],
      [13, -1],
    ]) {
      P.turn([h + 2], Y(0.22 * S));
      P.stand(h, add(ft[h + 2], [0.055 * S, 0, 0]), undefined, kicks[h === 10 ? 0 : 1]);
    }
    return P;
  };
  clip(
    'stand',
    Array.from({ length: 16 }, (_, i) => still(i, 16).frame()),
  );
  {
    const P = still(0, 16);
    P.R[7] = mul(mul(Z(0.12), X(-2.5)), new Pose(J, frameOf(man, 'stand', 0), Jm).R[7]);
    P.R[8] = mul(X(-2.7), new Pose(J, frameOf(man, 'stand', 0), Jm).R[8]);
    P.R[9] = [...P.R[8]];
    clip('bell', [P.frame()]);
  }
  clip(
    'up',
    rise(() => still(0, 16), kicks).map(P => P.frame()),
  );
  clip(
    'doh',
    milking(() => still(0, 16), kicks).map(P => P.frame()),
  );
  clip('ride', [seat(J, frameOf(man, 'ride'), Jm, { lean: -0.03, elbow: 0.12, back: -0.01 })]);
  clip('bullet', [seat(J, frameOf(man, 'ride'), Jm, { lean: 0.07, elbow: 0.12, back: -0.045 })]);
  clip('drive', [seat(J, frameOf(dada, 'drive'), Jd, { lean: 0.03, elbow: 0.1, back: -0.02 })]);
  return pack('boy', M, F, clips, 16, { J, hands, seat: seated(fist(M, hands)), cyc: 1.62, pace: 1.7, plant: [a0 / TAU, a0 / TAU + 0.5] });
}
// sitting like somebody else: hands and feet stay where that person has them
function seat(J, f, Jf, { lean = 0, elbow = 0, down = 0, back = 0 }) {
  const from = new Pose(Jf, f).solve(),
    P = new Pose(J, f, Jf);
  P.root = add(P.root, [0, -down, -back]);
  P.turn([1], X(lean * 0.5))
    .turn(TORSO, X(lean))
    .turn([3], X(-lean));
  for (const [a, S] of [
    [4, 1],
    [7, -1],
  ])
    P.reach(a, from.at[a + 2], add(sub(from.at[a + 1], from.at[a]), [elbow * S, 0, 0]));
  for (const h of [10, 13]) P.reach(h, from.at[h + 2]);
  return P.frame();
}

/* ---------- the girl ---------- */
// dressed as around Tharad: a wide ghaghro with worked bands and little mirrors, a blouse, and a dotted odhni over the head
const GHAGHRO = [134, 16, 44],
  BLOUSE = [16, 104, 84],
  ODHNI = [226, 58, 34],
  GOLD = [226, 172, 66],
  GREEN = [22, 122, 84],
  CREAM = [250, 236, 200],
  GLASS = [226, 238, 246],
  SILVER = [186, 192, 204],
  HAIR = [22, 15, 13];
function girlBody(woman, man) {
  const W = open(woman),
    J = jointsOf(woman, W),
    G = open(man),
    Jm = jointsOf(man, G);
  // head, arms and blouse; the long skirt and the veil go
  const top_ = only(W, (a, b, c) => [a, b, c].every(v => v.g !== 1 && v.g !== 3 && ![10, 11, 12, 13, 14, 15].includes(top(v))));
  // legs from the other body, bone by bone
  const legs = only(G, (a, b, c) => [a, b, c].every(v => v.g === 2 && share(v, [10, 11, 12, 13, 14, 15]) > 0.45)),
    mid = mix(J[10], J[13], 0.5),
    midM = mix(Jm[10], Jm[13], 0.5);
  for (const v of legs.v) {
    let p = [0, 0, 0];
    for (const b in v.w) {
      const i = +b,
        o = i < 10 ? mid : J[i],
        om = i < 10 ? midM : Jm[i],
        e = i === 10 || i === 11 || i === 13 || i === 14,
        ky = e ? (J[i + 1][1] - J[i][1]) / (Jm[i + 1][1] - Jm[i][1]) : 0.93,
        kx = i < 10 ? 0.7 : i === 11 || i === 14 ? 0.72 : 0.72,
        kz = kx,
        d = sub(v.p, om),
        sh = e
          ? [
              (J[i + 1][0] - J[i][0] - (Jm[i + 1][0] - Jm[i][0]) * kx) / (Jm[i + 1][1] - Jm[i][1]),
              (J[i + 1][2] - J[i][2] - (Jm[i + 1][2] - Jm[i][2]) * kz) / (Jm[i + 1][1] - Jm[i][1]),
            ]
          : [0, 0];
      p = add(p, [o[0] + d[0] * kx + d[1] * sh[0], o[1] + d[1] * ky, o[2] + d[2] * kz + d[1] * sh[1]], v.w[b]);
    }
    v.p = p;
    v.c = v.p[1] < 0.4 ? SKIN : GHAGHRO.map(q => q >> 1);
    v.g = 0;
  }
  for (const v of legs.v) {
    // slimmer where the ghaghro hides them
    const h = v.p[0] > 0 ? 10 : 13,
      k = 1 - 0.4 * ease(0.44, 0.6, v.p[1]),
      c = mix(J[h], J[h + 1], clamp((v.p[1] - J[h][1]) / (J[h + 1][1] - J[h][1]), 0, 1));
    v.p[0] = c[0] + (v.p[0] - c[0]) * k;
    v.p[2] = c[2] + (v.p[2] - c[2]) * k;
  }
  const mojari = [12, 15].map(b =>
    shoe(J[b], b, {
      z0: -0.06,
      z1: 0.178,
      wide: 0.039,
      high: 0.05,
      sole: 0.012,
      col: [150, 32, 50],
      base: [92, 56, 34],
      sock: SKIN,
      up: [0.031, 0.034, 0.12],
      tip: 0.014,
    }),
  );
  const face = new Set(top_.v.filter(v => Math.max(...v.c) >= 40).map(spot));
  for (const v of top_.v) {
    const skin = v.g === 0,
      b = top(v);
    if (v.g === 2 || (b < 2 && skin)) v.c = BLOUSE;
    v.g = 0;
    // a little more hair on the head
    if (b === 3 && Math.max(...v.c) < 40 && v.p[1] > 1.42) {
      const c = [0, 1.5, 0.03],
        r = sub(v.p, c);
      if (!face.has(spot(v))) v.p = add(c, r, 1.02 + 0.05 * ease(0.07, 0.02, v.p[2]));
      v.c = HAIR;
    }
    if (b === 2 && v.p[2] > 0.09 && v.p[1] < 1.32) v.p[2] = 0.09 + (v.p[2] - 0.09) * 0.62;
    // the blouse follows the waist
    if (b < 3 && v.p[1] < 1.12) {
      const k = ease(1.12, 0.99, v.p[1]);
      v.p[0] *= 1 - 0.1 * k;
      v.p[2] = 0.025 + (v.p[2] - 0.025) * (1 - 0.12 * k);
    }
  }
  const hands = [curl(top_, J, 6, 0.55), curl(top_, J, 9, 0.55)];
  // gold ends on the sleeves
  for (const a of [4, 7]) {
    const d = sub(J[a + 1], J[a]),
      f = v => (share(v, [a, a + 1]) > 0.5 && v.c === BLOUSE ? dot(sub(v.p, J[a]), d) / dot(d, d) : -1),
      end = Math.max(...top_.v.map(f));
    cut(
      top_,
      v => (f(v) < 0 ? -1 : f(v) - (end - 0.13)),
      () => GOLD,
    );
  }
  cut(
    top_,
    v => (share(v, [0, 1, 2]) > 0.5 ? 0.992 - v.p[1] : -1),
    () => GHAGHRO,
  );
  // how far the body reaches at a height, to lay cloth on it
  const T = top_.t.map(q => q.map(i => top_.v[i])).filter(q => q.every(v => [0, 1, 2].includes(top(v)))),
    skinAt = (x, y, side) => {
      let best = null;
      for (const [a, b, c] of T) {
        const d = (b.p[1] - c.p[1]) * (a.p[0] - c.p[0]) + (c.p[0] - b.p[0]) * (a.p[1] - c.p[1]);
        if (Math.abs(d) < 1e-9) continue;
        const u = ((b.p[1] - c.p[1]) * (x - c.p[0]) + (c.p[0] - b.p[0]) * (y - c.p[1])) / d,
          w = ((c.p[1] - a.p[1]) * (x - c.p[0]) + (a.p[0] - c.p[0]) * (y - c.p[1])) / d;
        if (u < -0.02 || w < -0.02 || u + w > 1.02) continue;
        const z = u * a.p[2] + w * b.p[2] + (1 - u - w) * c.p[2];
        if (best === null || z * side > best * side) best = z;
      }
      return best;
    };
  const parts = [top_, legs, ...mojari],
    HEM = 0.08,
    WAIST = 1.0,
    at = T.flat().filter(v => Math.abs(v.p[1] - WAIST) < 0.03),
    zf = Math.max(...at.map(v => v.p[2])),
    zb = Math.min(...at.map(v => v.p[2])),
    waist = [Math.max(...at.map(v => v.p[0])) + 0.006, (zf - zb) / 2 + 0.006, (zf + zb) / 2];
  // a cloth from a net of cells, each in one colour: f(u, v, lift) gives the points
  const sheet = (f, us, vs, colour, { round, back, lift = 0 } = {}) => {
      const v = [],
        t = [],
        id = new Map(),
        nu = us.length,
        pt = (i, j, c) => {
          const k = i + ',' + j + ',' + c;
          if (!id.has(k)) {
            const q = f(us[i], vs[j], lift);
            id.set(k, v.length);
            v.push({ ...q, c: c.map(a => clamp(Math.round(a * q.shade), 0, 255)), g: 0 });
          }
          return id.get(k);
        };
      for (let j = 0; j < vs.length - 1; j++)
        for (let i = 0; i < nu - !round; i++) {
          const c = colour(i, j),
            n = (i + 1) % nu,
            [a, b, d, e] = [pt(i, j, c), pt(n, j, c), pt(i, j + 1, c), pt(n, j + 1, c)];
          back ? t.push([a, d, b], [b, d, e]) : t.push([a, b, d], [b, e, d]);
        }
      parts.push({ v, t });
    },
    // small worked pieces sewn on a cloth: a list of corners in the same u, v
    sewn = (f, list) => {
      const v = [],
        t = [];
      for (const [c, back, ...P] of list) {
        const n = v.length;
        P.forEach(([u, w]) => v.push({ ...f(u, w, 0.0035), c, g: 0 }));
        for (let i = 1; i < P.length - 1; i++) t.push(back ? [n, n + i + 1, n + i] : [n, n + i, n + i + 1]);
      }
      parts.push({ v, t });
    },
    gem = (u, w, du, dw, c, back) => [c, back, [u - du, w], [u, w + dw], [u + du, w], [u, w - dw]];
  // the ghaghro at angle a and height y: gathered at the waist, wide at the hem, in deep folds
  const FOLDS = 18,
    size = y => {
      const t = clamp((WAIST + 0.012 - y) / (WAIST + 0.012 - HEM), 0, 1);
      return [waist[0] + 0.05 * ease(0, 0.2, t) + 0.155 * t, waist[1] + 0.055 * ease(0, 0.2, t) + 0.18 * t, t];
    },
    knee = [J[11], J[14]],
    skirt = (a, y, lift = 0) => {
      const [rx, rz, t] = size(y),
        F = Math.cos(a * FOLDS),
        k = ease(0.03, 0.7, t),
        f = 1 + 0.05 * k * F,
        g = ease(0, 0.13, t),
        c = ((((a / TAU) * RING) % RING) + RING) % RING,
        b = Math.floor(c),
        h = c - b,
        [ca, sa] = [Math.cos(a), Math.sin(a)],
        p = [ca * (rx * f + lift), y, sa * (rz * f + lift) + waist[2]],
        // on a seat it opens over the legs: each half wraps its own leg
        S = ca > 0 ? 1 : -1,
        leg = S > 0 ? 10 : 13,
        kn = knee[S > 0 ? 0 : 1],
        ys = WAIST - ((WAIST - y) * (WAIST - 0.2)) / (WAIST - HEM),
        m = ys > kn[1] ? mix(J[leg], kn, clamp((J[leg][1] - ys) / (J[leg][1] - kn[1]), 0, 1)) : mix(kn, J[leg + 2], (kn[1] - ys) / (kn[1] - J[leg + 2][1])),
        w = Math.atan2(sa, Math.abs(ca)) * 1.36,
        q = (0.1 - 0.012 * ease(0.8, 0.5, ys) + 0.034 * ease(0.5, 0.2, ys)) * (1 + 0.07 * k * F) + lift,
        o = ease(0.98, 0.82, ys),
        G = ease(0.96, 0.82, ys),
        s_ = ease(kn[1] + 0.08, kn[1] - 0.08, ys);
      return {
        p,
        shade: 1 - 0.24 * k * (0.5 - 0.5 * F),
        w: { 0: 1 - g, [19 + b]: g * (1 - h), [19 + ((b + 1) % RING)]: g * h },
        sit: { p: mix([p[0], ys, p[2]], [m[0] + S * q * Math.cos(w), ys, m[2] + q * Math.sin(w)], o), w: { 0: 1 - G, [leg]: G * (1 - s_), [leg + 1]: G * s_ } },
        side: ys < 0.76 ? S : 0,
      };
    };
  {
    const N = FOLDS * 4,
      us = Array.from({ length: N }, (_, i) => ((i + 0.5) / N) * TAU),
      B = [
        [WAIST + 0.012, GOLD],
        [0.988, GHAGHRO],
        [0.94, GHAGHRO],
        [0.88, GHAGHRO],
        [0.8, GHAGHRO],
        [0.7, GHAGHRO],
        [0.6, GHAGHRO],
        [0.5, GHAGHRO],
        [0.4, GHAGHRO],
        [0.3, GOLD],
        [0.291, [30, 40, 92]],
        [0.232, GOLD],
        [0.223, GREEN],
        [0.15, GOLD],
        [0.141, GHAGHRO],
        [0.094, GOLD],
        [HEM],
      ];
    sheet(
      skirt,
      us,
      B.map(b => b[0]),
      (i, j) => B[j][1],
      { round: 1 },
    );
    // the inside
    sheet(
      skirt,
      Array.from({ length: 36 }, (_, i) => ((i + 0.25) / 36) * TAU),
      [0.95, 0.8, 0.62, 0.45, 0.28, HEM],
      () => GHAGHRO.map(q => q >> 1),
      { round: 1, back: 1, lift: -0.012 },
    );
    const L = [],
      st = TAU / N,
      ring_ = (n, y, f, o = 0) => {
        for (let i = 0; i < n; i++) f(((i + o) / n) * TAU + st * 0.5, y, i);
      };
    // teeth, mirrors and flowers
    ring_(36, 0.235, (a, y, i) => L.push([i % 2 ? [244, 132, 30] : CREAM, 0, [a - st * 0.9, y], [a, y + 0.05], [a + st * 0.9, y]]));
    ring_(24, 0.186, (a, y) => L.push(gem(a, y, 0.075, 0.03, [214, 36, 92]), gem(a, y, 0.04, 0.0165, GLASS)));
    ring_(24, 0.186, (a, y) => L.push(gem(a, y, 0.02, 0.024, GOLD)), 0.5);
    ring_(36, 0.118, (a, y) => L.push(gem(a, y, 0.03, 0.011, CREAM)), 0.5);
    [
      [0.36, 18, 0.05, 0.022],
      [0.46, 18, 0.05, 0.02],
      [0.57, 14, 0.055, 0.019],
      [0.68, 14, 0.055, 0.017],
    ].forEach(([y, n, du, dv], j) =>
      ring_(n, y, (a, y) => L.push(gem(a, y, du, dv, j % 2 ? [240, 150, 40] : GOLD), gem(a, y, du * 0.42, dv * 0.42, j % 2 ? CREAM : GLASS)), (j % 2) / 2),
    );
    sewn(skirt, L);
  }
  // the odhni: over the crown, behind the ears, off the shoulders and down the back; u goes across, v from the crown to the end
  const headTop = Math.max(...top_.v.filter(v => top(v) === 3).map(v => v.p[1])),
    wide = Math.max(...top_.v.filter(v => top(v) === 3 && v.p[1] > 1.46).map(v => v.p[0])) + 0.012,
    hind = -Math.min(...top_.v.filter(v => top(v) === 3 && v.p[1] > 1.46).map(v => v.p[2])) + 0.014,
    EAR = 1.485,
    END = 0.7,
    line = (y, L) => {
      // a smooth curve through [y, value] from top to bottom
      for (let i = 0; i < L.length - 1; i++) if (y >= L[i + 1][0]) return L[i][1] + (L[i + 1][1] - L[i][1]) * ease(L[i][0], L[i + 1][0], y);
      return L[L.length - 1][1];
    },
    odhni = (u, v, lift = 0) => {
      const dome = v < 0.26,
        th = (v / 0.26) * (Math.PI / 2),
        y = dome ? EAR + (headTop + 0.011 - EAR) * Math.cos(th) : EAR - ((v - 0.26) / 0.74) * (EAR - END),
        s = dome ? Math.sin(th) : 1,
        zc = line(y, [
          [1.6, 0.045],
          [1.5, 0.036],
          [1.4, 0.012],
          [1.33, -0.012],
          [1.2, -0.03],
          [0.7, -0.03],
        ]),
        hx = line(y, [
          [1.6, wide],
          [1.485, wide + 0.002],
          [1.42, wide + 0.012],
          [1.35, 0.155],
          [1.28, 0.178],
          [1.05, 0.168],
          [0.7, 0.2],
        ]),
        hz =
          line(y, [
            [1.6, hind],
            [1.485, hind],
            [1.4, hind + 0.012],
            [1.3, 0.135],
            [1.0, 0.13],
            [0.7, 0.13],
          ]) + zc,
        far = line(y, [
          [1.6, 1.7],
          [1.5, 1.62],
          [1.42, 1.3],
          [1.35, 1.5],
          [1.28, 1.15],
          [1.05, 1.05],
          [0.7, 1.05],
        ]),
        a = u * far,
        fold = 0.006 * ease(1.3, 0.9, y) * Math.cos(u * 15),
        x = Math.sin(a) * hx * s;
      let z = zc - Math.cos(a) * hz * s;
      if (y < 1.35) {
        const b = y < WAIST ? null : skinAt(clamp(x, -0.13, 0.13), clamp(y, 1.0, 1.34), -1);
        if (b !== null) z = Math.min(z, b - 0.016);
        if (y < 1.06) {
          const [rx, rz] = size(Math.min(y, WAIST));
          z = Math.min(z, waist[2] - (rz * 1.05 + 0.014) * Math.sqrt(Math.max(0.06, 1 - (x / (rx * 1.06)) ** 2)));
        }
        z -= fold;
      }
      const c = ease(1.45, 1.33, y),
        q = clamp((1.24 - y) / (1.24 - END), 0, 1) * 3,
        n = unit([Math.sin(a), dome ? Math.cos(th) : 0, -Math.cos(a)]);
      return {
        p: add([x, y, z], n, lift),
        // on a seat it falls close behind the back
        sit: { p: add([x, Math.max(y, 0.8 + (y - 0.8) * 0.5), Math.max(z, mix([z], [-0.15 - fold], ease(1.15, 1.0, y))[0])], n, lift) },
        shade: 1 - 0.13 * ease(1.36, 1.1, y) * (0.5 - 0.5 * Math.cos(u * 15)),
        w: c < 1 ? { 3: 1 - c, 2: c } : q < 1 ? { 2: 1 - q, 16: q } : q < 2 ? { 16: 2 - q, 17: q - 1 } : { 17: 3 - q, 18: q - 2 },
      };
    };
  {
    const us = [-1, -0.955, -0.9, -0.88, -0.75, -0.6, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 0.9, 0.955, 1],
      vs = [0.012, 0.05, 0.09, 0.13, 0.17, 0.21, 0.26, 0.3, 0.34, 0.38, 0.42, 0.46, 0.5, 0.56, 0.62, 0.68, 0.74, 0.8, 0.86, 0.9, 0.935, 0.95, 0.985, 1],
      n = us.length - 1,
      m = vs.length - 1,
      hue = (i, j) =>
        i === 0 || i === n - 1 || j === m - 1 ? GOLD : i === 1 || i === n - 2 || j === m - 2 ? GREEN : i === 2 || i === n - 3 || j === m - 3 ? GOLD : ODHNI;
    sheet(odhni, us, vs, hue);
    sheet(
      odhni,
      us,
      vs.filter((_, j) => !(j % 2) || j === m),
      () => ODHNI.map(q => Math.round(q * 0.6)),
      { back: 1, lift: -0.004 },
    );
    // bandhani dots, in rings of four with one in the middle
    const L = [];
    for (let j = 0; j < 12; j++) {
      const v = 0.1 + j * 0.068,
        k = v < 0.24 ? 3 : 5;
      for (let i = 0; i < k; i++) {
        const u = ((i + 0.5 + (j % 2 ? 0.25 : -0.25)) / k) * 1.6 - 0.8,
          d = v < 0.24 ? 1.5 : 1;
        for (const [a, b, c, r] of [
          [0, 0, [255, 206, 70], 1.25],
          [0.07, 0, CREAM, 0.8],
          [-0.07, 0, CREAM, 0.8],
          [0, 0.02, CREAM, 0.8],
          [0, -0.02, CREAM, 0.8],
        ])
          if (Math.abs(u + a * d) < 0.84) L.push(gem(u + a * d, v + b, 0.026 * r * d, 0.0075 * r, c, 1));
      }
    }
    sewn(odhni, L);
  }
  const ball = (c, r, col, w, sy = 1, n = 7) => {
    const v = [],
      t = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < n; j++) {
        const a = (i / n) * Math.PI,
          b = (j / n) * TAU;
        v.push({ p: [c[0] + Math.sin(a) * Math.cos(b) * r, c[1] + Math.cos(a) * r * sy, c[2] + Math.sin(a) * Math.sin(b) * r], c: col, g: 0, w });
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const a = i * n + j,
          b = i * n + ((j + 1) % n);
        t.push([a, b, a + n], [b, b + n, a + n]);
      }
    parts.push({ v, t });
  };
  /* ornaments */
  // a round cord through points, r thick
  const cord = (P, r, col, w) => {
    const K = 6,
      v = [],
      t = [];
    P.forEach((q, i) => {
      const d = unit(sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)])),
        a = unit(cross(d, Math.abs(d[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1])),
        b = cross(d, a),
        R = typeof r === 'function' ? r(i / (P.length - 1)) : r;
      for (let j = 0; j < K; j++) v.push({ p: add(add(q, a, Math.cos((j / K) * TAU) * R), b, Math.sin((j / K) * TAU) * R), c: col, g: 0, w });
    });
    for (let i = 0; i < P.length - 1; i++)
      for (let j = 0; j < K; j++) {
        const a = i * K + j,
          b = i * K + ((j + 1) % K);
        t.push([a, b, a + K], [b, b + K, a + K]);
      }
    parts.push({ v, t });
  };
  const head = top_.v.filter(v => top(v) === 3),
    headX = Math.max(...head.filter(v => v.p[1] > 1.43 && v.p[1] < 1.47).map(v => v.p[0])),
    front = (y, x = 0) => Math.max(...head.filter(v => Math.abs(v.p[0] - x) < 0.02 && Math.abs(v.p[1] - y) < 0.012).map(v => v.p[2])),
    H3 = { 3: 1 };
  // dark eyes with kajal, red lips and a small smile
  for (const v of head)
    if (v.p[2] > 0.11 && v.p[1] > 1.39 && v.p[1] < 1.413) {
      if (v.c[0] - v.c[1] > 43 && Math.abs(v.p[0]) < 0.0162 && v.p[2] > 0.124) v.c = [172, 50, 58];
      v.p[1] += 0.0045 * ease(0.008, 0.024, Math.abs(v.p[0]));
    }
  for (const s of [1, -1]) {
    const v = [{ p: [s * 0.0285, 1.4672, 0.1306], c: [16, 9, 8], g: 0, w: H3 }],
      t = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      v.push({ p: [s * 0.0285 + Math.cos(a) * 0.0058, 1.4672 + Math.sin(a) * 0.0052, 0.1299 - Math.abs(Math.cos(a)) * 0.0006], c: [52, 28, 18], g: 0, w: H3 });
      t.push([0, 1 + i, 1 + ((i + 1) % 12)]);
    }
    v.push(
      ...[
        [-0.0019, 0.0014],
        [0.0002, 0.0014],
        [-0.0008, 0.0032],
      ].map(([x, y]) => ({ p: [s * 0.0285 + x, 1.4676 + y, 0.1311], c: [240, 240, 236], g: 0, w: H3 })),
    );
    t.push([13, 14, 15]);
    parts.push({ v, t });
    const lid = L =>
      cord(
        L.map(([x, y, z]) => [s * x, y, z]),
        k => 0.0008 + 0.0009 * Math.sin(k * Math.PI),
        [14, 9, 9],
        H3,
      );
    lid([
      [0.0125, 1.4662, 0.1262],
      [0.017, 1.4712, 0.1283],
      [0.024, 1.474, 0.1302],
      [0.033, 1.474, 0.1288],
      [0.041, 1.4718, 0.1235],
      [0.049, 1.4705, 0.1155],
    ]);
    lid([
      [0.0125, 1.4662, 0.1262],
      [0.018, 1.4632, 0.1252],
      [0.026, 1.4612, 0.1266],
      [0.034, 1.4614, 0.1254],
      [0.043, 1.467, 0.1195],
    ]);
  }
  // jhumka in both ears
  for (const s of [1, -1]) {
    const x = s * (headX - 0.004);
    ball([x, 1.427, 0.024], 0.0085, GOLD, H3);
    ball([x, 1.4, 0.024], 0.0155, GOLD, H3, 0.85, 9);
    ball([x, 1.392, 0.024], 0.0135, [214, 36, 92], H3, 0.6, 7);
    for (let i = 0; i < 6; i++) ball([x + Math.cos((i / 6) * TAU) * 0.0125, 1.386, 0.024 + Math.sin((i / 6) * TAU) * 0.0125], 0.0034, CREAM, H3, 1, 4);
  }
  // bor on the forehead with its chain along the parting, and the bindi
  ball([0, 1.503, front(1.505) - 0.001], 0.0052, [190, 24, 40], H3, 1, 6);
  ball([0, 1.53, front(1.53) + 0.004], 0.0105, GOLD, H3, 1.1, 8);
  ball([0, 1.518, front(1.518) + 0.004], 0.0042, CREAM, H3, 1, 5);
  for (let i = 0; i < 7; i++) {
    const y = 1.542 + 0.032 * Math.sin((i / 6) * 1.35),
      z = front(Math.min(y, headTop - 0.012));
    ball([0, Math.min(y, headTop) + 0.003, Math.max(0.05, z - i * 0.004) + 0.006 * Math.sin((i / 6) * Math.PI)], 0.0042, GOLD, H3, 1, 4);
  }
  // nathni: a gold ring in the left side of the nose
  {
    const tip = head.filter(v => Math.abs(v.p[0]) < 0.02 && v.p[1] > 1.43 && v.p[1] < 1.49).reduce((a, b) => (a.p[2] > b.p[2] ? a : b)).p,
      c = [0.0138, tip[1] - 0.0085, tip[2] - 0.0095];
    cord(
      Array.from({ length: 13 }, (_, i) => add(c, [Math.cos((i / 12) * TAU) * 0.0064, Math.sin((i / 12) * TAU) * 0.008, -Math.cos((i / 12) * TAU) * 0.0048])),
      0.0014,
      GOLD,
      H3,
    );
    ball(add(c, [0.003, -0.0085, 0]), 0.0026, [214, 36, 92], H3, 1, 5);
  }
  // round the neck: a silver hansdi, and a long gold haar with a pendant
  const lie = (x, y, up) => {
      // over the end of the odhni where that covers the chest
      const e = -0.034 + 0.18 * clamp((1.325 - y) / 0.32, 0, 1) ** 1.15;
      return [x, y, (skinAt(x, y, 1) ?? skinAt(x * 0.9, y - 0.01, 1) ?? 0.03) + up + 0.014 * ease(e + 0.022, e - 0.004, x) * ease(1.325, 1.3, y)];
    },
    W2 = { 2: 1 },
    bow = (n, w, y0, y1, up) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / (n - 1)) * Math.PI;
        return lie(Math.cos(a) * w, y0 - (y0 - y1) * Math.sin(a) ** 0.8, up);
      });
  cord(bow(17, 0.088, 1.335, 1.285, 0.006), k => 0.0045 + 0.0055 * Math.sin(k * Math.PI), SILVER, W2);
  cord(bow(19, 0.08, 1.33, 1.2, 0.004), 0.0032, GOLD, W2);
  bow(13, 0.08, 1.33, 1.2, 0.007).forEach((q, i) => i > 1 && i < 11 && ball(add(q, [0, -0.008, 0]), 0.0058, i % 2 ? [214, 36, 92] : GOLD, W2, 1.2, 5));
  ball(add(lie(0, 1.185, 0.006), [0, 0, 0]), 0.0135, GOLD, W2, 1.2, 8);
  ball(add(lie(0, 1.185, 0.014), [0, 0, 0]), 0.0075, GREEN, W2, 1.2, 6);
  // kandoro: a silver belt with drops
  {
    const N = 48,
      L = [];
    sheet(
      (a, y, l) => skirt(a, y, l),
      Array.from({ length: N }, (_, i) => (i / N) * TAU),
      [0.982, 0.962],
      () => SILVER,
      { round: 1, lift: 0.007 },
    );
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      L.push(gem(a, 0.972, 0.05, 0.007, i % 2 ? GOLD : [214, 36, 92]), [SILVER, 0, [a - 0.09, 0.962], [a, 0.94], [a + 0.09, 0.962]]);
    }
    sewn((a, y) => skirt(a, y, 0.0095), L);
  }
  // anklets that chime, and bangles
  const ring = (c, r, h, col, w, tilt = I3) => {
    const N = 14,
      v = [],
      t = [];
    for (const [y, q] of [
      [-h, 1],
      [0, 1.09],
      [h, 1],
    ])
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU;
        v.push({ p: add(c, app(tilt, [Math.cos(a) * r * q, y + (i % 2 ? -0.002 : 0), Math.sin(a) * r * q])), c: col, g: 0, w });
      }
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < N; i++) {
        const a = r * N + i,
          b = r * N + ((i + 1) % N);
        t.push([a, a + N, b], [b, a + N, b + N]);
      }
    parts.push({ v, t });
  };
  for (const h of [11, 14]) {
    // heavy silver kadla
    for (const [y, r, q] of [
      [0.034, 0.043, 0.01],
      [0.052, 0.041, 0.006],
    ])
      ring([J[h + 1][0], J[h + 1][1] + y, J[h + 1][2] - 0.002], r, q, SILVER, { [h]: 1 });
  }
  for (const a of [5, 8]) {
    const d = unit(sub(J[a + 1], J[a])),
      tilt = swing([0, 1, 0], d);
    for (const [k, col] of [
      [0.028, SILVER],
      [0.043, [214, 36, 92]],
      [0.057, CREAM],
      [0.071, [214, 36, 92]],
      [0.086, SILVER],
    ]) {
      const c = add(J[a + 1], d, -k),
        L = top_.v.filter(v => (top(v) === a || top(v) === a + 1) && Math.abs(dot(sub(v.p, c), d)) < 0.02);
      const r = L.length ? L.reduce((s, v) => Math.max(s, len(cross(sub(v.p, c), d))), 0) : 0.026;
      ring(c, clamp(r + 0.003, 0.024, 0.034), 0.006, col, { [a]: 1 }, tilt);
    }
  }
  // bajubandh over the sleeves
  for (const a of [4, 7]) {
    const d = unit(sub(J[a + 1], J[a])),
      tilt = swing([0, 1, 0], d);
    for (const [k, col, r] of [
      [0.112, SILVER, 0.0062],
      [0.122, GOLD, 0.0036],
      [0.102, GOLD, 0.0036],
    ]) {
      // follows the sleeve all round
      const c = add(J[a], d, k),
        L = top_.v.filter(v => (top(v) === a || top(v) === a + 1) && Math.abs(dot(sub(v.p, c), d)) < 0.03).map(v => sub(v.p, c)),
        m = L.reduce((s, v) => add(s, v, 1 / L.length), [0, 0, 0]);
      cord(
        Array.from({ length: 15 }, (_, i) => {
          const u = app(tilt, [Math.cos((i / 14) * TAU), 0, Math.sin((i / 14) * TAU)]),
            far = Math.max(...L.map(v => dot(sub(v, m), u)));
          return add(add(c, add(m, d, -dot(m, d))), u, far * 0.97 + 0.002);
        }),
        r,
        col,
        { [a]: 1 },
      );
    }
  }
  // the other end: from the right shoulder across the front, tucked in at the left of the waist
  {
    const over = (u, v, lift = 0) => {
      // v 0 to 0.22 goes over the shoulder from behind, then down across
      const t = clamp((v - 0.22) / 0.78, 0, 1),
        x = -0.1 + 0.18 * t ** 1.15 + u * (0.05 + 0.012 * Math.sin(t * Math.PI)) * (1 - 0.25 * t),
        y0 = 1.325 - 0.32 * t + u * 0.075 * ease(0, 0.35, t) * (1 - 0.35 * t),
        y = clamp(y0, 0.985, 1.34),
        fold = 0.004 * Math.cos(u * 11);
      let z,
        Y_ = y;
      if (v < 0.22) {
        const A = skinAt(x, 1.32, 1) ?? 0.04,
          B = skinAt(x, 1.32, -1) ?? -0.04,
          H = Math.max(
            ...T.flat()
              .filter(o => Math.abs(o.p[0] - x) < 0.03)
              .map(o => o.p[1]),
            1.34,
          ),
          g = Math.PI * (1 - v / 0.22);
        z = (A + B) / 2 + ((A - B) / 2 + 0.013) * Math.cos(g);
        Y_ = 1.32 + (H + 0.009 - 1.32) * Math.sin(g);
      } else z = (skinAt(x, clamp(y, 1.0, 1.33), 1) ?? skinAt(x * 0.85, clamp(y, 1.0, 1.32), 1) ?? 0.05) + 0.012 + fold + 0.007 * u * u * ease(0.45, 0.8, t);
      const k = ease(0.99, 1.12, y);
      return { p: [x, Y_, z + (v < 0.22 ? 0 : lift)], shade: 1 - 0.13 * (0.5 - 0.5 * Math.cos(u * 11)), w: { 2: k, 1: 1 - k } };
    };
    const us = [-1, -0.84, -0.78, -0.5, -0.22, 0.06, 0.34, 0.62, 0.78, 0.84, 1],
      vs = [0, 0.055, 0.11, 0.165, 0.22, 0.29, 0.36, 0.43, 0.5, 0.57, 0.64, 0.71, 0.78, 0.85, 0.92, 1];
    sheet(over, us, vs, i => (i === 0 || i === 9 ? GOLD : i === 1 || i === 8 ? GREEN : ODHNI), { back: 1 });
    const L = [];
    for (let j = 0; j < 7; j++)
      for (const u of j % 2 ? [-0.45, 0.45] : [0])
        for (const [a, b, c] of [
          [0, 0, [255, 206, 70]],
          [0.17, 0, CREAM],
          [-0.17, 0, CREAM],
          [0, 0.028, CREAM],
          [0, -0.028, CREAM],
        ])
          L.push(gem(u + a, 0.32 + j * 0.095 + b, 0.07, 0.013, c));
    sewn(over, L);
  }
  J[16] = [0, 1.24, -0.1];
  J[17] = [0, 1.06, -0.11];
  J[18] = [0, 0.88, -0.13];
  for (let b = 0; b < RING; b++) J[19 + b] = skirt((b / RING) * TAU, WAIST - 0.02).p;
  for (const M of parts) smooth(M);
  return { M: join(...parts), J, Jm, mojari, skirt, WAIST, HEM, hands };
}
// The ghaghro hangs straight down from the hips. Where a leg pushes it goes out, and it falls back slowly; P = the poses of one round
function drape(P, { skirt, WAIST, HEM }, swish = () => [0, 0]) {
  const N = P.length,
    need = P.map(p => {
      p.solve();
      const yaw = (p.yaw = Math.atan2(p.R[0][2], p.R[0][8])),
        L = [];
      for (const h of [10, 13])
        for (const [i, r] of [
          [0, 0.075],
          [1, 0.056],
        ])
          for (const k of [0.25, 0.5, 0.75, 0.97]) L.push([mix(p.at[h + i], p.at[h + i + 1], k), r - 0.012 * k]);
      return Array.from({ length: RING }, (_, b) => {
        const a = (b / RING) * TAU,
          q = p.at[19 + b],
          u = app(Y(yaw), [Math.cos(a), 0, Math.sin(a)]);
        // low over the ground the cloth spreads out flat
        let D = q[1] - 0.03 < (WAIST - HEM) * 0.98 ? Math.acos(clamp((q[1] - 0.03) / (WAIST - HEM), 0, 1)) : -0.05;
        if (p.tuck) D *= 1 - ease(0, 0.6, u[2]); // gathered between the knees, out of the way of the pail
        for (const [l, r] of L) {
          const d = q[1] - l[1];
          if (d < 0.2) continue;
          const o = sub(skirt(a, Math.max(WAIST - d, HEM)).p, p.J[19 + b]);
          D = Math.max(D, Math.asin(clamp((dot(sub(l, q), u) + r + 0.012 - (o[0] * Math.cos(a) + o[2] * Math.sin(a))) / d, -0.5, 0.9)));
        }
        return D;
      });
    });
  for (let b = 0; b < RING; b++) {
    const a = (b / RING) * TAU,
      D = need.map((n, i) => Math.max(n[b], swish(i, Math.cos(a), Math.sin(a))[0]));
    for (let n = 0; n < 2; n++) for (let i = 0; i < N; i++) D[i] = Math.max(D[i], D[(i + N - 1) % N] - 0.045);
    for (let i = 0; i < N; i++) {
      const p = P[i],
        d = Math.max(need[i][b], (D[(i + N - 1) % N] + 2 * D[i] + D[(i + 1) % N]) / 4),
        turn = Y(p.yaw * 0.6 + swish(i, 0, 0)[1]),
        u = app(turn, [Math.cos(a), 0, Math.sin(a)]);
      p.R[19 + b] = mul(about(unit(cross([0, -1, 0], u)), d), turn);
    }
  }
  return P.map(p => p.frame());
}
function girl(cr) {
  const { woman, man, dada } = cr,
    dress = girlBody(woman, man),
    { M, J, Jm, mojari, hands } = dress,
    Jw = J.slice(0, 16),
    Jd = jointsOf(dada, open(dada)),
    F = [],
    clips = {},
    clip = (n, L) => {
      clips[n] = L.length;
      F.push(...L);
    },
    N = woman.clips.walk,
    walk = Array.from({ length: N }, (_, i) => frameOf(woman, 'walk', i)),
    foot = walk.map(f => new Pose(Jw, f).solve().at),
    a0 = (foot.reduce((b, f, i) => (f[12][2] > foot[b][12][2] ? i : b), 0) / N) * TAU;
  clip(
    'walk',
    drape(
      walk.map((f, i) => {
        const P = new Pose(J, f, Jw),
          a = (i / N) * TAU - a0,
          s = beat(a - Math.PI / 2), // weight on the left foot
          g = Math.cos(a); // left foot forward
        // thumak: the hip goes out and up over the foot that carries, the shoulders answer the other way
        P.root = add(P.root, [0.048 * s, -0.014 - 0.01 * Math.cos(2 * a), 0]);
        P.turn([0], mul(Y(-0.18 * g), Z(0.2 * s)));
        P.turn([1], Z(0.05 * s));
        P.turn(TORSO, mul(Y(0.1 * g), Z(-0.085 * s)));
        P.turn([3], mul(Y(-0.07 * g), Z(0.12 * s)));
        // arms light, wrists turned out
        P.turn(LA, mul(X(-0.05 * g), Z(0.2))).turn(RA, mul(X(0.05 * g), Z(-0.2)));
        P.turn([5, 6], mul(Z(0.1), X(0.2 - 0.12 * g))).turn([8, 9], mul(Z(-0.1), X(0.2 + 0.12 * g)));
        P.turn([6], Z(0.42)).turn([9], Z(-0.42));
        // the end of the odhni swings after the hips
        const l = t => Math.cos(a - Math.PI / 2 - t);
        P.R[16] = mul(Z(-0.03 * l(0.7)), P.R[2]);
        P.R[17] = mul(mul(X(0.05), Z(-0.09 * l(1.1))), P.R[2]);
        P.R[18] = mul(mul(X(0.1 + 0.05 * Math.cos(2 * a - 1)), Z(-0.17 * l(1.5))), P.R[2]);
        for (const [h, S] of [
          [10, 1],
          [13, -1],
        ]) {
          // one foot in front of the other
          const p = foot[i][h + 2];
          P.stand(h, [p[0] * 0.42, p[1], along(foot, i, a0, h) * 1.2], [0.05 * S, 0.2, 1], mojari[h === 10 ? 0 : 1]);
        }
        return P;
      }),
      dress,
      // and the whole skirt sways and turns a little late
      (i, x) => {
        const l = Math.cos((i / N) * TAU - a0 - Math.PI / 2 - 1.1);
        return [0.03 - 0.11 * l * x, 0.12 * Math.cos((i / N) * TAU - a0 - 1)];
      },
    ),
  );
  const base = frameOf(woman, 'stand', 0),
    ft = new Pose(Jw, base).solve().at,
    still = a => {
      // weight on the right leg, one hand on the hip
      const P = new Pose(J, base, Jw),
        s = -0.75 + 0.18 * Math.sin(a);
      P.root = add(P.root, [0.04 * s, -0.012, 0]);
      P.turn([0], Z(0.13 * s));
      P.turn(TORSO, Z(-0.07 * s - 0.01 * Math.sin(a)));
      P.turn([3], mul(Y(0.16 * Math.sin(a)), Z(0.1 * s)));
      P.turn(LA, Z(0.1))
        .turn([5, 6], mul(Z(0.06), X(-0.2)))
        .turn([6], Z(0.35));
      for (const [b, k] of [
        [16, 0.01],
        [17, 0.02],
        [18, 0.035],
      ])
        P.R[b] = mul(Z(k * Math.sin(a - b)), P.R[2]);
      P.stand(10, add(ft[12], [-0.05, 0, 0.075]), [0.12, 0.2, 1], mojari[0]).stand(13, add(ft[15], [0.055, 0, 0]), [-0.05, 0.2, 1], mojari[1]);
      return P;
    },
    hip = P => {
      P.solve();
      const h = add(app(P.R[0], [-0.2, 0.93, 0.045]), P.t[0]);
      P.reach(7, h, [-1, 0.1, -0.55]);
      P.R[9] = mul(mul(Z(0.5), X(-0.5)), P.R[8]);
      return P;
    };
  clip(
    'stand',
    drape(
      Array.from({ length: 16 }, (_, i) => hip(still((i / 16) * TAU))),
      dress,
      i => [0, 0.02 * Math.sin((i / 16) * TAU - 0.8)],
    ),
  );
  {
    const P = still(0);
    P.R[7] = mul(mul(Z(0.12), X(-2.5)), base.R[7]);
    P.R[8] = mul(X(-2.7), base.R[8]);
    P.R[9] = [...P.R[8]];
    clip('bell', drape([P], dress));
  }
  clip(
    'up',
    rise(() => still(0), mojari, 1).flatMap(P => drape([P], dress)),
  );
  clip(
    'doh',
    milking(() => still(0), mojari, 1).flatMap(P => drape([P], dress)),
  );
  clip('ride', [seat(J, frameOf(man, 'ride'), Jm, { lean: 0.1, down: 0.02, back: -0.075, elbow: 0.14 })]);
  clip('bullet', [seat(J, frameOf(man, 'ride'), Jm, { lean: 0.17, down: 0.02, back: -0.12, elbow: 0.14 })]);
  clip('drive', [seat(J, frameOf(dada, 'drive'), Jd, { lean: 0.12, down: 0.02, back: -0.06 })]);
  const m = pack('girl', M, F, clips, 19 + RING, { J, hands, cyc: 1.06, pace: 1.3, plant: [a0 / TAU, a0 / TAU + 0.5] });
  // on a seat the ghaghro lies over the legs, one half to each side
  const sat = {
    v: M.v.map(v => ({ ...v, ...v.sit })),
    t: M.t.filter(q => {
      const S = q.map(i => M.v[i].side || 0);
      return !(S.includes(1) && S.includes(-1));
    }),
  };
  m.seat = seated(fist(smooth(sat), hands));
  return m;
}
const made = {};
export const hero = (who, crowd) => (made[who] = made[who] || ({ girl, uncle }[who] || boy)(Object.fromEntries(crowd.map(m => [m.name, m]))));
// for uncle.js
export {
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
  about,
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
  finer,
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
};
