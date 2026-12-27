// The railway of a village that has one (rail in village.json): track, platform, level crossings with their gates, and a train every few minutes.
// Bhabhar's line, crossings and station spot are real (OpenStreetMap). The platform, the gates and the trains are guesses.
import { THREE, H } from './core.js';
import { L, Mesher, WHITE, rng } from './mesher.js';
import { windowAt, doorAt, hole, CEM } from './parts.js';
import { bench } from './street.js';

const { Matrix4, Vector3: V3, Quaternion, Euler } = THREE;
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)),
  STEEL = [184, 186, 190],
  RUST = [116, 78, 56],
  SLEEPER = [196, 192, 184],
  GAUGE = 0.84; // half of 1.676 m

/* ---------- the line itself ---------- */
export class Line {
  constructor(p, roads) {
    this.p = p;
    const n = p.length;
    this.s = [0];
    for (let i = 1; i < n; i++) this.s.push(this.s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    this.len = this.s[n - 1];
    // where roads cross it (the line only ever runs north)
    this.cross = [];
    for (const r of roads.list) {
      let last = null;
      for (let i = 0; i < r.p.length; i++) {
        const [x, y] = r.p[i],
          k = this.atY(y),
          side = k ? Math.sign(x - k[0]) : 0;
        if (side && last && side !== last.side) {
          const a = r.p[i - 1],
            t = Math.abs(last.off) / (Math.abs(last.off) + Math.abs(x - k[0])),
            X = a[0] + (x - a[0]) * t,
            Y = a[1] + (y - a[1]) * t,
            h = this.near(X, Y),
            l = Math.hypot(x - a[0], y - a[1]);
          this.cross.push({ r, x: X, y: Y, s: h.s, dx: (x - a[0]) / l, dy: (y - a[1]) / l, w: r.w, big: r.k !== 'dirt' && r.k !== 'lane' });
        }
        last = side ? { side, off: x - k[0] } : null;
      }
    }
    // height of the sleepers' tops: a low bank, sinking into the road where a road crosses
    let h = p.map(([x, y]) => H(x, y) + 0.3);
    for (let k = 0; k < 6; k++) h = h.map((v, i) => (h[Math.max(i - 1, 0)] + 2 * v + h[Math.min(i + 1, n - 1)]) / 4);
    for (const c of this.cross) {
      c.y0 = roads.ground(c.x, c.y).y;
      h = h.map((v, i) => v + (c.y0 - 0.165 - v) * ease((46 - Math.abs(this.s[i] - c.s)) / 38));
    }
    this.h = h;
  }
  atY(y) {
    const { p } = this;
    if (y < p[0][1] || y > p[p.length - 1][1]) return null;
    let a = 0,
      b = p.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      p[m][1] <= y ? (a = m) : (b = m);
    }
    const t = (y - p[a][1]) / (p[b][1] - p[a][1] || 1);
    return [p[a][0] + (p[b][0] - p[a][0]) * t, a];
  }
  pos(s, o = {}) {
    const { p, s: S, h } = this;
    s = Math.min(Math.max(s, 0), this.len);
    let a = 0,
      b = p.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      S[m] <= s ? (a = m) : (b = m);
    }
    const l = S[b] - S[a] || 1,
      t = (s - S[a]) / l;
    o.x = p[a][0] + (p[b][0] - p[a][0]) * t;
    o.y = p[a][1] + (p[b][1] - p[a][1]) * t;
    o.h = h[a] + (h[b] - h[a]) * t;
    o.dx = (p[b][0] - p[a][0]) / l;
    o.dy = (p[b][1] - p[a][1]) / l;
    return o;
  }
  // nearest spot; lat > 0 = right of the direction north
  near(x, y) {
    const { p, s } = this;
    let o = { d: 1e9 };
    const k = this.atY(Math.min(Math.max(y, p[0][1]), p[p.length - 1][1])),
      i0 = k ? k[1] : 0,
      far = Math.min(90, 6 + Math.ceil(Math.abs(k[0] - x) / 8));
    for (let i = Math.max(0, i0 - far); i < Math.min(p.length - 1, i0 + far); i++) {
      const a = p[i],
        dx = p[i + 1][0] - a[0],
        dy = p[i + 1][1] - a[1],
        l = Math.hypot(dx, dy),
        t = Math.min(Math.max(((x - a[0]) * dx + (y - a[1]) * dy) / (l * l), 0), 1),
        d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
      if (d < o.d) o = { d, s: s[i] + l * t, lat: ((x - a[0]) * dy - (y - a[1]) * dx) / l, dx: dx / l, dy: dy / l };
    }
    return o;
  }
}
// half the width of the road at a crossing, measured along the track
const gap = c => (c.w / 2 + 0.5) / Math.max(0.35, Math.abs(c.dx * c.ry_ - c.dy * c.rx_));
const spans = line => {
  const q = {};
  return line.cross.map(c => {
    line.pos(c.s, q);
    c.rx_ = q.dx;
    c.ry_ = q.dy;
    return [c.s, gap(c)];
  });
};

/* ---------- ballast and rails, drawn once for the whole line ---------- */
export function layTrack(m, line) {
  m.at(0, 0, 0, 0);
  m.dust = false;
  const cut = spans(line),
    P = [{}, {}],
    at = (o, off, y) => [o.x + o.dy * off, y, -(o.y - o.dx * off)],
    // strip from offset a (height ya) to offset b (height yb), facing up
    strip = (a, ya, b, yb, l, t, ao) => m.quad(at(P[0], a, ya(P[0])), at(P[0], b, yb(P[0])), at(P[1], b, yb(P[1])), at(P[1], a, ya(P[1])), l, t, ao);
  for (let i = 0; i < line.p.length - 1; i++) {
    const s0 = line.s[i],
      s1 = line.s[i + 1];
    line.pos(s0, P[0]);
    line.pos(s1 - 1e-4, P[1]);
    // the direction at both ends, so that the pieces join
    const e = line.pos(Math.max(s0 - 2, 0), {}),
      f = line.pos(Math.min(s1 + 2, line.len), {}),
      mid = [P[0].dx, P[0].dy];
    P[0].dx = (e.dx + mid[0]) / 2;
    P[0].dy = (e.dy + mid[1]) / 2;
    P[1].dx = (f.dx + mid[0]) / 2;
    P[1].dy = (f.dy + mid[1]) / 2;
    const top = o => o.h - 0.04,
      toe = off => o => H(o.x + o.dy * off, o.y - o.dx * off) - 0.12,
      G = [206, 198, 188],
      ends = [P[0], P[1]];
    let runs = [[s0, s1]];
    for (const [s, w] of cut)
      runs = runs.flatMap(([a, b]) =>
        b < s - w || a > s + w
          ? [[a, b]]
          : [
              [a, s - w],
              [s + w, b],
            ].filter(([a, b]) => b - a > 0.05),
      );
    for (const [a, b] of runs) {
      const mix = s => {
        const t = (s - s0) / (s1 - s0),
          o = {};
        for (const k of ['x', 'y', 'h', 'dx', 'dy']) o[k] = ends[0][k] + (ends[1][k] - ends[0][k]) * t;
        return o;
      };
      [P[0], P[1]] = [mix(a), mix(b)];
      strip(-3.1, toe(-3.1), -1.75, top, L.stone, G, 0.78);
      strip(-1.75, top, 1.75, top, L.stone, G, 0.86);
      strip(1.75, top, 3.1, toe(3.1), L.stone, G, 0.78);
    }
    [P[0], P[1]] = ends;
    for (const g of [-GAUGE, GAUGE]) {
      const y0 = o => o.h - 0.02,
        y1 = o => o.h + 0.17;
      strip(g - 0.065, y0, g - 0.036, y1, L.flat, RUST, 0.8);
      strip(g - 0.036, y1, g + 0.036, y1, L.flat, STEEL, 1);
      strip(g + 0.036, y1, g + 0.065, y0, L.flat, RUST, 0.8);
    }
  }
}

/* ---------- things beside the line, built with the square they stand in ---------- */
export const PLATFORM = { from: -118, to: 118, near: 1.72, far: 12.6, high: 0.5 };
// in its middle the platform reaches back to the station building
const apron = st => st.off - st.b.d / 2 - 0.45;
// which side of the line the station is on (1 = right), and where along it
const stationAt = (data, line) => {
  const b = data.b.find(b => b.t === 'station');
  if (!b) return null;
  const n = line.near(b.x, b.y);
  return { b, s: n.s, side: Math.sign(n.lat), off: Math.abs(n.lat) };
};
export function trackside(data, line, st, add) {
  const Q = {},
    cut = spans(line),
    // local axes: x to the right of the direction north, z forwards along it
    at = (m, s, f) => {
      line.pos(s, Q);
      m.at(Q.x, Q.h, -Q.y, Math.atan2(Q.dx, -Q.dy) + Math.PI);
      m.base = 0;
      f();
    };
  // m.at turns z against the direction, so x to the right becomes +x; along = -z
  for (let i = 0; i < line.p.length - 1; i++) {
    const s0 = line.s[i],
      l = line.s[i + 1] - s0,
      [x, y] = line.p[i];
    add(x, y, m =>
      at(m, s0 + l / 2, () =>
        m.fine(() => {
          const n = Math.round(l / 0.62);
          for (let k = 0; k < n; k++) {
            const z = -l / 2 + ((k + 0.5) * l) / n;
            if (cut.some(([s, w]) => Math.abs(s0 + l / 2 - z - s) < w)) continue;
            m.box(-1.37, 1.37, -0.14, 0.0, z - 0.125, z + 0.125, L.concrete, SLEEPER, { skip: 'u', ao0: 0.6 });
            for (const g of [-GAUGE, GAUGE]) m.box(g - 0.13, g + 0.13, 0, 0.035, z - 0.07, z + 0.07, L.flat, [70, 62, 56], { skip: 'u' });
          }
        }),
      ),
    );
  }
  // platform in lengths of 8 m
  if (st) {
    const { side } = st,
      { from, to, near, far, high } = PLATFORM,
      X = (a, b) => (side > 0 ? [a, b] : [-b, -a]);
    for (let u = from; u < to; u += 8) {
      const e = Math.min(u + 8, to),
        c = st.s + (u + e) / 2,
        h = (e - u) / 2,
        mid = Math.abs((u + e) / 2),
        o = line.pos(c, {});
      add(o.x + o.dy * side * 6, o.y - o.dx * side * 6, (m, sign) =>
        at(m, c, () => {
          const box = (a, b, ...r) => m.box(...X(a, b), ...r);
          box(near, near + 0.55, high - 0.12, high, -h, h, L.concrete, [250, 246, 236], { skip: 'u', ao0: 0.8 });
          for (let k = 0; k < 8; k++)
            box(near + 0.02, near + 0.2, high, high + 0.006, -h + (k * h) / 4, -h + ((k + 1) * h) / 4, L.flat, k % 2 ? [236, 190, 40] : [40, 40, 42], {
              skip: 'uflrb',
            });
          box(near + 0.12, near + 0.42, -0.3, high - 0.12, -h, h, L.brick, [226, 206, 190], { skip: 'tu' });
          box(near + 0.55, mid > 24 ? far : apron(st), high - 0.5, high, -h, h, L.floor, [222, 214, 202], { skip: 'u', ao0: 0.6 });
          // railing at the back, open towards the station building
          if (mid > 24) {
            const b = X(far - 0.16, far - 0.04);
            m.box(...b, high, high + 0.5, -h, h, L.plaster, [250, 236, 206], { ao0: 0.7 });
            for (let k = 0; k <= 4; k++) m.box(b[0] - 0.04, b[1] + 0.04, high, high + 1.25, -h + (k * h) / 2 - 0.06, -h + (k * h) / 2 + 0.06, L.concrete, CEM);
            for (const y of [0.8, 1.1]) m.box(b[0] + 0.03, b[1] - 0.03, high + y, high + y + 0.05, -h, h, L.flat, [150, 62, 46], { skip: 'u' });
          }
          const cx = side * 7.2;
          if (mid < 26) {
            // roof over the middle, a sheet on a row of steel posts
            m.pole([cx, high, 0], [cx, high + 3.6, 0], 0.11, L.flat, [70, 110, 150], 8);
            m.box(cx - 0.3, cx + 0.3, high, high + 0.35, -0.3, 0.3, L.concrete, CEM, { skip: 'u' });
            for (const s of [-1, 1]) {
              m.pole([cx, high + 2.7, 0], [cx + s * 2.6, high + 3.75, 0], 0.05, L.flat, [70, 110, 150], 5);
              m.pole([cx, high + 3.5, 0], [cx + s * 3.3, high + 3.95, 0], 0.06, L.flat, [70, 110, 150], 5);
              const a = [cx, high + 3.62],
                b = [cx + s * 3.6, high + 4.1],
                p = [
                  [a[0], a[1], h],
                  [b[0], b[1], h],
                  [b[0], b[1], -h],
                  [a[0], a[1], -h],
                ],
                q = s > 0 ? p : [p[1], p[0], p[3], p[2]];
              m.quad(...q, L.sheet, [176, 190, 200], 1);
              m.quad(q[3], q[2], q[1], q[0], L.sheet, [150, 158, 164], 0.5);
            }
            m.box(cx - 0.05, cx + 0.05, high + 3.1, high + 3.14, -0.7, 0.7, L.lamp, [236, 244, 255]);
            m.sub(cx + side * 0.75, high, 0, Math.PI / 2, () => bench(m, -1.4, 1.4, 0, 0, [120, 70, 60]));
            m.sub(cx - side * 0.75, high, 0, Math.PI / 2, () => bench(m, -1.4, 1.4, 0, 0, [120, 70, 60]));
          } else {
            const n = Math.round((u - from) / 8);
            if (n % 3 === 1) {
              m.pole([cx, high, 0], [cx, high + 5.6, 0], 0.07, L.flat, [190, 194, 198], 7);
              for (const s of [-1, 1]) {
                m.pole([cx, high + 5.4, 0], [cx + s * 1.3, high + 5.7, 0], 0.035, L.flat, [190, 194, 198], 5);
                m.box(cx + s * 1.3 - 0.35, cx + s * 1.3 + 0.35, high + 5.62, high + 5.72, -0.12, 0.12, L.lamp, [236, 244, 255]);
              }
            } else if (n % 3 === 2) m.sub(cx, high, 0, Math.PI / 2, () => bench(m, -1.2, 1.2, 0, 0, [150, 146, 138]));
            else {
              m.lathe(
                [
                  [0.95, high],
                  [1.0, high + 0.42],
                  [0.86, high + 0.46],
                  [0.8, high + 0.4],
                  [0, high + 0.42],
                ],
                cx,
                0,
                14,
                L.plaster,
                [216, 120, 90],
              );
              // long stiff leaves in two rings
              for (let k = 0; k < 22; k++) {
                const a = k * 2.4,
                  q = k < 9 ? 0.25 : 0.62, // how far it leans out
                  l = 0.75 + ((k * 7) % 5) * 0.09,
                  [x, z] = [cx + Math.sin(a) * 0.12, Math.cos(a) * 0.12],
                  t = [x + Math.sin(a) * l * q, high + 0.4 + l * Math.sqrt(1 - q * q), z + Math.cos(a) * l * q],
                  w = [Math.cos(a) * 0.07, -Math.sin(a) * 0.07],
                  c = k % 3 ? [70, 118, 52] : [122, 146, 62];
                for (const s of [1, -1]) m.tri([x - s * w[0], high + 0.38, z - s * w[1]], [x + s * w[0], high + 0.38, z + s * w[1]], t, L.flat, c, 0.9);
              }
            }
          }
          // yellow name boards at both ends, square to the platform so that they are read from the train
          if (u === from + 8 || (e >= to - 8 && e < to)) {
            for (const f of [0, Math.PI]) m.sub(cx, high, 0, f, () => sign('plat', 0, 2.05, 0.07, 3.2, 1.6, m));
            m.box(cx - 1.66, cx + 1.66, high + 1.2, high + 2.9, -0.06, 0.06, L.flat, [236, 192, 30]);
            for (const s of [-1, 1]) m.box(cx + s * 1.3 - 0.09, cx + s * 1.3 + 0.09, high, high + 1.2, -0.09, 0.09, L.concrete, [250, 236, 190]);
          }
        }),
      );
    }
    // slopes at both ends of the platform
    for (const [u, f] of [
      [from, 1],
      [to, -1],
    ]) {
      const o = line.pos(st.s + u, {});
      add(o.x + o.dy * side * 6, o.y - o.dx * side * 6, m =>
        at(m, st.s + u, () => {
          const [a, b] = X(near + 0.12, far),
            z = f * 6, // away from the platform, in the turned axes
            p = [
              [a, high, 0],
              [b, high, 0],
              [b, -0.3, z],
              [a, -0.3, z],
            ],
            up = f > 0 ? [p[3], p[2], p[1], p[0]] : p;
          m.quad(...up, L.concrete, [226, 220, 210], 0.9);
          for (const x of [a, b]) {
            const t = [
              [x, -0.4, 0],
              [x, -0.3, z],
              [x, high, 0],
            ];
            m.tri(...((x === b) === f > 0 ? [t[1], t[0], t[2]] : [t[0], t[1], t[2]]), L.brick, [226, 206, 190], 0.8);
          }
        }),
      );
    }
  }
  // gate posts, warning boards and a hut at each crossing
  for (const c of line.cross) {
    if (!c.big) continue;
    const ry = Math.atan2(c.dx, -c.dy);
    for (const f of [1, -1]) {
      const g = gateAt(c, f);
      add(g.px, g.py, m => {
        m.at(g.px, c.y0 - 0.06, -g.py, ry);
        m.box(-0.3, 0.3, 0, 0.5, -0.3, 0.3, L.concrete, [250, 246, 236]);
        m.box(-0.12, 0.12, 0.5, 1.18, -0.16, 0.16, L.flat, [200, 40, 34]);
      });
      // a board that says stop, on the left of the road
      const X = c.x + c.dx * f * 46 + c.dy * f * (c.w / 2 + 1.8),
        Y = c.y + c.dy * f * 46 - c.dx * f * (c.w / 2 + 1.8);
      add(X, Y, (m, sign) => {
        m.at(X, H(X, Y), -Y, Math.atan2(c.dx * f, -c.dy * f));
        m.box(-0.06, 0.06, -0.2, 1.5, -0.05, 0.05, L.concrete, CEM);
        m.box(-0.55, 0.55, 1.5, 2.05, -0.03, 0.03, L.flat, WHITE);
        sign('ruko', 0, 1.78, 0.04, 1.04, 0.5, m);
      });
    }
    // the gatekeeper's hut
    const X = c.x + c.dx * 9.5 + c.dy * (c.w / 2 + 7),
      Y = c.y + c.dy * 9.5 - c.dx * (c.w / 2 + 7);
    add(X, Y, m => {
      const r = rng(77),
        A = [250, 236, 206],
        B = [150, 62, 46];
      m.at(X, H(X, Y) - 0.05, -Y, ry + Math.PI / 2);
      m.box(-2.2, 2.2, 0, 0.35, -1.7, 2.3, L.floor, [220, 212, 200], { ao0: 0.6 });
      m.wall(-1.8, 1.8, 0.35, 3.1, 1.5, L.plaster, A, [hole(-0.7, 0.35, 0.95, 2.05), hole(0.9, 1.25, 1.0, 1.0)], { band: 1.1, bt: B });
      doorAt(m, -0.7, 0.35, 0.95, 2.05, 1.5, r, { wall: A, col: [60, 104, 90] });
      windowAt(m, 0.9, 1.25, 1.0, 1.0, 1.5, r, { wall: A, col: [60, 104, 90], shade: false });
      for (const [x, z, f, q] of [
        [1.8, 0, Math.PI / 2, 1.5],
        [-1.8, 0, -Math.PI / 2, 1.5],
        [0, -1.5, Math.PI, 1.8],
      ])
        m.sub(x, 0, z, f, () => m.wall(-q, q, 0, 3.1, 0, L.plaster, A, [], { band: 1.1, bt: B }));
      m.box(-2.1, 2.1, 3.1, 3.25, -1.8, 2.4, L.concrete, [246, 240, 228]);
    });
  }
}
// a gate stands 5.6 m from the track; f = 1 on the side the road runs to. Its post is on the left of those who come towards the track
const gateAt = (c, f) => {
  const d = 5.6 / Math.max(0.5, Math.abs(c.dx * c.ry_ - c.dy * c.rx_)),
    x = c.x + c.dx * f * d,
    y = c.y + c.dy * f * d,
    k = c.w / 2 + 0.75;
  // coming towards the track means going along -f; left of that direction
  return { x, y, nx: c.dx * f, ny: c.dy * f, px: x + c.dy * f * k, py: y - c.dx * f * k };
};
// what people can stand on, and what stops them
export function trackFeet(data, line, st) {
  const floors = [],
    solids = [],
    o = {};
  if (st) {
    const { side } = st,
      { from, to, near, far, high } = PLATFORM;
    const put = (s, len, a, b, yb, yf) => {
      line.pos(s, o);
      const ry = Math.atan2(o.dx, -o.dy) + Math.PI,
        off = (side * (a + b)) / 2;
      floors.push({
        x: o.x + o.dy * off,
        z: -(o.y - o.dx * off),
        c: Math.cos(ry),
        s: Math.sin(ry),
        w: (b - a) / 2,
        d: len / 2 + 0.02,
        yb: o.h + yb,
        yf: o.h + yf,
        top: 0,
      });
    };
    for (let u = from; u < to; u += 8) {
      const e = Math.min(u + 8, to);
      put(st.s + (u + e) / 2, e - u, near, Math.abs((u + e) / 2) > 24 ? far : apron(st), high, high);
      if (Math.abs((u + e) / 2) > 24)
        for (const [q, w] of [[far - 0.1, 0.1]]) {
          line.pos(st.s + (u + e) / 2, o);
          const ry = Math.atan2(o.dx, -o.dy) + Math.PI;
          solids.push({ x: o.x + o.dy * side * q, z: -(o.y - o.dx * side * q), c: Math.cos(ry), s: Math.sin(ry), w, d: (e - u) / 2 });
        }
      // vehicles cannot climb it
      line.pos(st.s + (u + e) / 2, o);
      const ry = Math.atan2(o.dx, -o.dy) + Math.PI,
        q = (side * (near + far)) / 2;
      solids.push({ x: o.x + o.dy * q, z: -(o.y - o.dx * q), c: Math.cos(ry), s: Math.sin(ry), w: (far - near) / 2, d: (e - u) / 2, ride: 1 });
    }
    // in the turned axes +z points back along the line
    put(st.s + from - 3, 6, near, far, high, -0.3);
    put(st.s + to + 3, 6, near, far, -0.3, high);
  }
  return { floors, solids };
}
export const findStation = stationAt;

/* ---------- rolling stock: +z forward, y = 0 at the top of the sleepers ---------- */
const prism = (m, P, z0, z1, cols) => {
  // P: points round the body from the lower right over the roof to the lower left, seen from the front
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b] = [P[i], P[i + 1]];
    m.quad([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], L.flat, cols[Math.min(i, cols.length - 1)], 1);
  }
  const mid = [0, P[0][1]];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b] = [P[i], P[i + 1]];
    m.tri([mid[0], mid[1], z1], [a[0], a[1], z1], [b[0], b[1], z1], L.flat, cols[Math.min(i, cols.length - 1)], 0.95);
    m.tri([mid[0], mid[1], z0], [b[0], b[1], z0], [a[0], a[1], z0], L.flat, cols[Math.min(i, cols.length - 1)], 0.85);
  }
};
const bogie = (m, z, axles, base) => {
  const D = [46, 42, 40];
  for (let i = 0; i < axles; i++) {
    const q = z - base / 2 + (i * base) / (axles - 1);
    for (const s of [-1, 1]) m.pole([s * 0.76, 0.63, q], [s * 0.9, 0.63, q], 0.46, L.flat, [92, 84, 78], 12);
    m.pole([-0.76, 0.63, q], [0.76, 0.63, q], 0.09, L.flat, D, 6);
  }
  for (const s of [-1, 1]) {
    m.box(s * 1.02 - 0.09, s * 1.02 + 0.09, 0.55, 0.95, z - base / 2 - 0.45, z + base / 2 + 0.45, L.flat, D, { ao0: 0.6 });
    for (let i = 0; i < axles; i++) {
      const q = z - base / 2 + (i * base) / (axles - 1);
      m.box(s * 1.1 - 0.08, s * 1.1 + 0.08, 0.46, 0.82, q - 0.2, q + 0.2, L.flat, [70, 62, 58]);
    }
  }
};
const coupler = (m, z, f) => {
  m.box(-0.14, 0.14, 0.98, 1.22, Math.min(z, z + f * 0.55), Math.max(z, z + f * 0.55), L.flat, [50, 46, 44]);
};
const LOCO = m => {
  const A = [36, 70, 140],
    B = [240, 226, 190],
    D = [52, 50, 50];
  bogie(m, 6.6, 3, 3.7);
  bogie(m, -6.6, 3, 3.7);
  m.box(-1.5, 1.5, 1.05, 1.4, -10.2, 10.2, L.flat, D);
  m.box(-1.25, 1.25, 0.45, 1.05, -3.2, 3.2, L.flat, D, { ao0: 0.5 });
  for (const s of [-1, 1]) m.box(-1.52, 1.52, 1.14, 1.32, s > 0 ? 10.2 : -10.22, s > 0 ? 10.22 : -10.2, L.flat, [230, 190, 60]);
  // long hood, cab, short nose
  prism(
    m,
    [
      [1.02, 1.4],
      [1.04, 3.5],
      [0.8, 3.95],
      [-0.8, 3.95],
      [-1.04, 3.5],
      [-1.02, 1.4],
    ],
    -9.7,
    5.2,
    [A, A, [70, 74, 84], A, A],
  );
  prism(
    m,
    [
      [1.5, 1.4],
      [1.52, 3.3],
      [1.1, 4.05],
      [-1.1, 4.05],
      [-1.52, 3.3],
      [-1.5, 1.4],
    ],
    5.2,
    7.9,
    [A, B, [84, 88, 96], B, A],
  );
  prism(
    m,
    [
      [1.0, 1.4],
      [1.02, 2.7],
      [0.7, 2.95],
      [-0.7, 2.95],
      [-1.02, 2.7],
      [-1.0, 1.4],
    ],
    7.9,
    9.8,
    [A, A, A, A, A],
  );
  for (const s of [-1, 1]) {
    m.box(s > 0 ? 1.03 : -1.05, s > 0 ? 1.05 : -1.03, 2.25, 2.65, -9.6, 5.2, L.flat, B);
    m.sub(s * 1.53, 0, 6.55, (s * Math.PI) / 2, () => {
      m.quad([-1.05, 2.45, 0.01], [1.05, 2.45, 0.01], [1.05, 3.2, 0.01], [-1.05, 3.2, 0.01], L.glass, [0, 0, 0]);
      m.box(-0.04, 0.04, 2.45, 3.2, 0.0, 0.03, L.flat, [30, 30, 34]);
    });
    // walkway rails, louvres, steps
    for (let z = -9.6; z < 5.1; z += 2.4) m.pole([s * 1.44, 1.4, z], [s * 1.44, 2.35, z], 0.022, L.flat, B, 4);
    m.pole([s * 1.44, 2.35, -9.6], [s * 1.44, 2.35, 5.1], 0.024, L.flat, B, 4);
    for (let k = 0; k < 7; k++) m.box(s > 0 ? 1.03 : -1.07, s > 0 ? 1.07 : -1.03, 2.8, 3.35, -8.8 + k * 1.7, -7.7 + k * 1.7, L.flat, [26, 46, 92]);
    for (const e of [-1, 1])
      for (let k = 0; k < 3; k++) m.box(s * 1.36 - 0.12, s * 1.36 + 0.12, 0.45 + k * 0.32, 0.49 + k * 0.32, e * 9.75 - 0.2, e * 9.75 + 0.2, L.flat, D);
  }
  for (const [z, f] of [[7.91, 1]])
    for (const s of [-1, 1])
      m.quad([s * 0.72 - 0.55, 3.05, z], [s * 0.72 + 0.55, 3.05, z], [s * 0.72 + 0.5, 3.6, z], [s * 0.72 - 0.5, 3.6, z], L.glass, [0, 0, 0]);
  m.box(-0.3, 0.3, 3.68, 3.96, 7.88, 8.02, L.flat, D);
  for (const s of [-1, 1]) {
    m.box(s * 0.14 - 0.1, s * 0.14 + 0.1, 3.72, 3.92, 8.02, 8.05, L.lamp, [255, 246, 214]);
    m.box(s * 0.75 - 0.08, s * 0.75 + 0.08, 1.55, 1.7, 9.8, 9.84, L.lamp, [255, 120, 100]);
    m.box(s * 0.75 - 0.08, s * 0.75 + 0.08, 1.55, 1.7, -9.76, -9.72, L.lamp, [255, 60, 50]);
  }
  for (const z of [-7.4, -5.2])
    m.lathe(
      [
        [0.62, 3.95],
        [0.66, 4.1],
        [0.58, 4.14],
        [0, 4.1],
      ],
      0,
      z,
      14,
      L.flat,
      [60, 62, 66],
    );
  m.box(-0.4, 0.4, 3.95, 4.25, -1.4, 0.2, L.flat, [60, 62, 66]);
  coupler(m, 10.2, 1);
  coupler(m, -10.2, -1);
};
const COACH = m => {
  const A = [34, 60, 118],
    B = [146, 186, 214],
    R = [150, 152, 154],
    z = 10.65;
  bogie(m, 7.3, 2, 2.9);
  bogie(m, -7.3, 2, 2.9);
  m.box(-1.35, 1.35, 0.95, 1.12, -z, z, L.flat, [54, 50, 48], { ao0: 0.5 });
  for (const [a, b] of [
    [-3.6, -1.2],
    [-0.4, 1.4],
    [2.4, 4],
  ])
    m.box(-1.2, 1.2, 0.5, 0.98, a, b, L.flat, [60, 56, 54], { ao0: 0.5 });
  prism(
    m,
    [
      [1.58, 1.12],
      [1.62, 1.95],
      [1.62, 2.85],
      [1.6, 3.15],
      [1.42, 3.5],
      [0.95, 3.8],
      [0.4, 3.92],
      [-0.4, 3.92],
      [-0.95, 3.8],
      [-1.42, 3.5],
      [-1.6, 3.15],
      [-1.62, 2.85],
      [-1.62, 1.95],
      [-1.58, 1.12],
    ],
    -z,
    z,
    [A, B, A, A, R, R, R, R, R, A, A, B, A],
  );
  for (const s of [-1, 1])
    m.sub(s * 1.625, 0, 0, (s * Math.PI) / 2, () => {
      const n = 17;
      for (let i = 0; i < n; i++) {
        const x = -8.35 + (i * 16.7) / (n - 1);
        m.box(x - 0.36, x + 0.36, 1.98, 2.78, 0, 0.012, L.flat, [214, 218, 220], { skip: 'blru' });
        m.quad([x - 0.3, 2.04, 0.016], [x + 0.3, 2.04, 0.016], [x + 0.3, 2.72, 0.016], [x - 0.3, 2.72, 0.016], L.lit, [74, 62, 42]);
        for (const y of [2.18, 2.32, 2.46, 2.6])
          m.quad([x - 0.3, y, 0.02], [x + 0.3, y, 0.02], [x + 0.3, y + 0.025, 0.02], [x - 0.3, y + 0.025, 0.02], L.flat, [170, 176, 180]);
      }
      for (const x of [-9.65, 9.65]) {
        m.quad([x - 0.45, 1.14, 0.016], [x + 0.45, 1.14, 0.016], [x + 0.45, 3.0, 0.016], [x - 0.45, 3.0, 0.016], L.lit, [46, 38, 28]);
        for (const e of [-0.5, 0.5]) m.pole([x + e, 1.3, 0.06], [x + e, 2.6, 0.06], 0.02, L.flat, [230, 214, 120], 4);
        for (let k = 0; k < 2; k++) m.box(x - 0.4, x + 0.4, 0.42 + k * 0.32, 0.46 + k * 0.32, -0.2, 0.05, L.flat, [60, 56, 54]);
      }
      m.box(-10.6, 10.6, 1.78, 1.84, 0, 0.006, L.flat, [240, 226, 170], { skip: 'blrtu' });
    });
  for (const s of [-1, 1]) {
    m.box(-0.62, 0.62, 1.2, 3.2, s > 0 ? z : -z - 0.32, s > 0 ? z + 0.32 : -z, L.flat, [44, 42, 42]);
    coupler(m, s * z, s);
  }
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1])
      m.lathe(
        [
          [0.16, 3.8],
          [0.2, 3.94],
          [0, 4.02],
        ],
        s * 0.62,
        -8 + i * 3.2,
        8,
        L.flat,
        [120, 122, 124],
      );
};
const WAGON = (t, two) => m => {
  const D = [96, 60, 46],
    z = 6.7;
  bogie(m, 4.6, 2, 2);
  bogie(m, -4.6, 2, 2);
  for (const s of [-1, 1]) m.box(s * 1.05 - 0.12, s * 1.05 + 0.12, 0.72, 1.02, -z, z, L.flat, D, { ao0: 0.6 });
  for (let i = 0; i < 7; i++) m.box(-1.2, 1.2, 0.8, 0.98, -6.6 + i * 2.2 - 0.12, -6.6 + i * 2.2 + 0.12, L.flat, D);
  coupler(m, z, 1);
  coupler(m, -z, -1);
  const boxAt = (y, z0, z1, t) => {
    const n = Math.round((z1 - z0) / 0.3);
    for (const s of [-1, 1])
      m.sub(s * 1.22, 0, (z0 + z1) / 2, (s * Math.PI) / 2, () => {
        const h = (z1 - z0) / 2;
        // ribbed steel: narrow strips, light and dark in turn
        for (let i = 0; i < n; i++) {
          const a = -h + ((z1 - z0) * i) / n,
            b = a + (z1 - z0) / n,
            k = i % 2 ? 0.86 : 1;
          m.quad(
            [a, y, 0],
            [b, y, 0],
            [b, y + 2.6, 0],
            [a, y + 2.6, 0],
            L.flat,
            t.map(v => v * k),
            [0.8, 0.8, 1, 1],
          );
        }
        for (const x of [-h, h])
          m.box(
            x - 0.08,
            x + 0.08,
            y,
            y + 2.62,
            -0.01,
            0.03,
            L.flat,
            t.map(v => v * 0.8),
            { skip: 'b' },
          );
        m.box(
          -h,
          h,
          y + 2.5,
          y + 2.62,
          0,
          0.03,
          L.flat,
          t.map(v => v * 0.8),
          { skip: 'b' },
        );
      });
    m.quad(
      [-1.22, y + 2.6, z1],
      [1.22, y + 2.6, z1],
      [1.22, y + 2.6, z0],
      [-1.22, y + 2.6, z0],
      L.flat,
      t.map(v => v * 0.9),
    );
    for (const s of [-1, 1])
      m.sub(0, 0, s > 0 ? z1 : z0, s > 0 ? 0 : Math.PI, () => {
        m.quad([-1.22, y, 0], [1.22, y, 0], [1.22, y + 2.6, 0], [-1.22, y + 2.6, 0], L.flat, t, [0.8, 0.8, 1, 1]);
        for (const x of [-0.8, -0.3, 0.3, 0.8]) m.pole([x, y + 0.1, 0.03], [x, y + 2.5, 0.03], 0.025, L.flat, [190, 190, 190], 4);
      });
  };
  two ? (boxAt(1.04, -6.15, -0.1, t), boxAt(1.04, 0.1, 6.15, two)) : boxAt(1.04, -6.1, 6.1, t);
};
const STOCK = {
  loco: [LOCO, 20.6],
  coach: [COACH, 22.3],
  w0: [WAGON([150, 62, 44]), 14.4],
  w1: [WAGON([52, 92, 140]), 14.4],
  w2: [WAGON([70, 120, 86], [196, 150, 60]), 14.4],
  w3: [WAGON([176, 178, 176], [140, 56, 48]), 14.4],
};

export class Rail {
  constructor(scene, data, line, st, town) {
    this.line = line;
    this.st = st;
    this.stock = {};
    for (const [k, [f, len]] of Object.entries(STOCK)) {
      const m = new Mesher(4096);
      m.at(0, 0, 0, 0);
      m.dust = false;
      f(m);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.P.slice(0, m.n * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(m.N.slice(0, m.n * 4), 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(m.T.slice(0, m.n * 2), 2));
      g.setAttribute('aC', new THREE.BufferAttribute(m.C.slice(0, m.n * 4), 4, true));
      g.setAttribute('aL', new THREE.BufferAttribute(m.L.slice(0, m.n * 2), 2));
      g.setIndex(m.I);
      const M = new THREE.InstancedMesh(g, town.arch, k === 'loco' ? 1 : 14);
      M.castShadow = M.receiveShadow = true;
      M.frustumCulled = false;
      M.count = 0;
      M.name = 'train';
      scene.add(M);
      this.stock[k] = { M, len };
    }
    // the gates
    this.gates = [];
    const boom = w => {
      const m = new Mesher(512);
      m.at(0, 0, 0, 0);
      m.dust = false;
      const n = Math.round(w / 0.8);
      for (let i = 0; i < n; i++)
        m.box(0.15 + (i * w) / n, 0.15 + ((i + 1) * w) / n, -0.05, 0.05, -0.035, 0.035, L.flat, i % 2 ? [246, 244, 240] : [204, 36, 32]);
      m.box(-1.0, 0.15, -0.06, 0.06, -0.05, 0.05, L.flat, [60, 60, 64]);
      m.box(-1.25, -0.7, -0.22, 0.2, -0.12, 0.12, L.flat, [60, 60, 64]);
      for (let i = 1; i < n; i += 2) m.box(0.15 + (i * w) / n, 0.18 + (i * w) / n, -0.6, -0.05, -0.012, 0.012, L.flat, [204, 36, 32]);
      m.box(0.15 + w * 0.5 - 0.24, 0.15 + w * 0.5 + 0.24, -0.44, 0.04, 0.036, 0.05, L.flat, [204, 36, 32]);
      m.box(0.15 + w * 0.5 - 0.24, 0.15 + w * 0.5 + 0.24, -0.44, 0.04, -0.05, -0.036, L.flat, [204, 36, 32]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.P.slice(0, m.n * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(m.N.slice(0, m.n * 4), 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(m.T.slice(0, m.n * 2), 2));
      g.setAttribute('aC', new THREE.BufferAttribute(m.C.slice(0, m.n * 4), 4, true));
      g.setAttribute('aL', new THREE.BufferAttribute(m.L.slice(0, m.n * 2), 2));
      g.setIndex(m.I);
      return g;
    };
    for (const c of line.cross) {
      if (!c.big) continue;
      const w = c.w + 0.9,
        geo = boom(w),
        pair = [];
      for (const f of [1, -1]) {
        const g = gateAt(c, f),
          M = new THREE.Mesh(geo, town.arch);
        // local +x runs from the post across the road
        const ax = (g.x - g.px) / Math.hypot(g.x - g.px, g.y - g.py),
          ay = (g.y - g.py) / Math.hypot(g.x - g.px, g.y - g.py);
        M.position.set(g.px, c.y0 + 1.0, -g.py);
        M.rotation.order = 'YXZ';
        M.rotation.y = Math.atan2(ay, ax);
        M.castShadow = true;
        scene.add(M);
        const solid = { x: g.x, z: -g.y, c: Math.cos(M.rotation.y), s: Math.sin(M.rotation.y), w: c.w / 2 + 0.6, d: 0.12, off: true, ride: 1 };
        town.solids.push(solid);
        pair.push({ ...g, M, solid });
      }
      c.pair = pair;
      c.t = 0;
      c.shut = false;
      this.gates.push(
        ...pair.map(g => ({
          ...g,
          get shut() {
            return c.shut;
          },
        })),
      );
    }
    this.wait = 40;
    this.on = null;
    this.d = 1e9; // metres from the rider to the nearest part of the train
    this.v = 0;
    this.horn = 0;
    this.bell = 1e9; // metres to the nearest closing gate
    this.pose();
  }
  pose() {
    for (const c of this.line.cross) {
      if (!c.pair) continue;
      for (const g of c.pair) {
        g.M.rotation.z = 1.36 * (1 - ease(c.t));
        g.solid.off = c.t < 0.75;
      }
    }
  }
  start() {
    const goods = Math.random() < 0.5,
      dir = Math.random() < 0.5 ? 1 : -1,
      cars = [];
    let at = 0;
    const add = k => {
      const l = this.stock[k].len;
      cars.push([k, at + l / 2]);
      at += l;
    };
    add('loco');
    for (let i = 0; i < (goods ? 26 : 10); i++) add(goods ? 'w' + ((Math.random() * 4) | 0) : 'coach');
    // no more of one kind than can be drawn
    const n = {};
    this.on = {
      dir,
      cars: cars.filter(([k]) => (n[k] = (n[k] || 0) + 1) <= this.stock[k].M.instanceMatrix.count),
      len: at,
      s: dir > 0 ? -2 : this.line.len + 2,
      v: goods ? 12.5 : 15,
      goods,
      top: goods ? 12.5 : 15,
      halt: goods || !this.st ? 0 : 1,
      hold: 0,
    };
  }
  update(dt, ride, playing) {
    const { line, st } = this,
      n = line.near(ride.x, ride.y),
      far = n.d;
    for (const k in this.stock) this.stock[k].n = 0;
    this.horn = Math.max(0, this.horn - dt);
    if (!this.on) {
      if (far < 1500) this.wait -= dt * (far < 260 ? 2 : 1);
      if (this.wait < 0) this.start();
    }
    const T = this.on;
    this.d = 1e9;
    this.v = 0;
    if (T) {
      let want = T.top;
      if (T.halt === 1) {
        // the middle of the train stops at the middle of the platform
        const left = (st.s + (T.dir * T.len) / 2 - T.s) * T.dir;
        want = Math.min(want, Math.sqrt(Math.max(0, left) * 2 * 0.42));
        if (left < 0.6) {
          T.halt = 2;
          T.hold = 26;
          T.v = 0;
        }
      } else if (T.halt === 2) {
        want = 0;
        T.hold -= dt;
        if (T.hold < 0) {
          T.halt = 0;
          this.horn = 1.6;
        }
      }
      T.v += Math.max(-0.7 * dt, Math.min(want - T.v, 0.38 * dt));
      T.v = Math.max(T.v, T.halt === 1 ? 0.35 : 0);
      const s0 = T.s;
      T.s += T.dir * T.v * dt;
      // horn before a crossing and before the platform
      for (const c of [...line.cross.filter(c => c.big), ...(st ? [{ s: st.s - T.dir * 120 }] : [])]) {
        const a = (c.s - s0) * T.dir,
          b = (c.s - T.s) * T.dir;
        for (const q of [230, 90]) if (a > q && b <= q) this.horn = q > 200 ? 2.2 : 1.1;
      }
      const P = {},
        F = {},
        B = {},
        M4 = new Matrix4(),
        Q = new Quaternion();
      let best = 1e9;
      for (const [k, at] of T.cars) {
        const s = T.s - T.dir * at;
        if (s < 6 || s > line.len - 6) continue;
        const half = this.stock[k].len * 0.34;
        line.pos(s + T.dir * half, F);
        line.pos(s - T.dir * half, B);
        P.x = (F.x + B.x) / 2;
        P.y = (F.y + B.y) / 2;
        P.h = (F.h + B.h) / 2;
        const d = Math.hypot(P.x - ride.x, P.y - ride.y);
        if (d - this.stock[k].len / 2 < best) {
          best = Math.max(0, d - this.stock[k].len / 2);
          [this.x, this.y] = [P.x, P.y]; // the carriage nearest to the rider
        }
        if (at === T.cars[0][1]) [this.hx, this.hy] = [P.x, P.y]; // the engine, where the horn is
        if (d > 1500) continue;
        Q.setFromEuler(new Euler(-Math.atan2(F.h - B.h, 2 * half), Math.atan2(F.x - B.x, -(F.y - B.y)), 0, 'YXZ'));
        M4.compose(new V3(P.x, P.h, -P.y), Q, new V3(1, 1, 1));
        const S = this.stock[k];
        S.M.setMatrixAt(S.n++, M4);
      }
      this.d = best;
      this.v = T.v;
      // whoever stands on the track is moved to the side
      if (n.d < 2.4 && playing) {
        const a = (n.s - T.s) * T.dir;
        if (a < 90 && a > -T.len - 2) {
          if (a > 0 && this.horn <= 0) this.horn = 1.2;
          if (a < 3 + T.v * 0.6) {
            const e = (n.lat >= 0 ? 1 : -1) * 2.5;
            line.pos(n.s, P);
            ride.x = P.x + P.dy * e;
            ride.y = P.y - P.dx * e;
            ride.v = 0;
          }
        }
      }
      if ((T.s - T.dir * T.len - (T.dir > 0 ? line.len : 0)) * T.dir > 0) {
        this.on = null;
        this.wait = 70 + Math.random() * 110;
      } else if (far > 2200) {
        this.on = null;
        this.wait = 30;
      }
    }
    for (const k in this.stock) {
      const S = this.stock[k];
      S.M.count = S.n;
      S.M.visible = S.n > 0;
      if (S.n) S.M.instanceMatrix.needsUpdate = true;
    }
    // gates close when a train is about 20 seconds away
    this.bell = 1e9;
    for (const c of line.cross) {
      if (!c.pair) continue;
      const a = T ? (c.s - T.s) * T.dir : 1e9;
      c.shut = !!T && a < 20 * Math.max(T.v, 5) + 20 && a > -T.len - 12;
      const t = Math.min(1, Math.max(0, c.t + (c.shut ? dt : -dt) / 5));
      if (t !== c.t) {
        c.t = t;
        this.pose();
      }
      const d = Math.hypot(c.x - ride.x, c.y - ride.y);
      if (c.shut && c.t < 1 && d < this.bell) [this.bell, this.bx, this.by] = [d, c.x, c.y];
    }
  }
}
