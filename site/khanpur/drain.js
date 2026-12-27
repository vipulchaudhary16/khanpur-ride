// The little water channels in the fields: their earth banks. The water in them is in khet.js.
import { H } from '../js/core.js';
import { L } from '../js/mesher.js';

export const noise = (x, y) => 0.5 * Math.sin(x * 2.1 + y * 1.3) + 0.3 * Math.sin(x * 4.7 - y * 3.1 + 2) + 0.2 * Math.sin(x * 9.1 + y * 7.3);
// points every `step` metres along a line, with the way across it
export function walk(line, step) {
  const o = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(d / step));
    for (let k = i ? 1 : 0; k <= n; k++) o.push({ x: a[0] + ((b[0] - a[0]) * k) / n, y: a[1] + ((b[1] - a[1]) * k) / n });
  }
  let s = 0;
  o.forEach((p, i) => {
    const a = o[Math.max(0, i - 1)],
      b = o[Math.min(o.length - 1, i + 1)],
      d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    p.nx = -(b.y - a.y) / d;
    p.ny = (b.x - a.x) / d;
    s += i ? Math.hypot(p.x - o[i - 1].x, p.y - o[i - 1].y) : 0;
    p.s = s;
  });
  return o;
}

export function buildDrains(V, data) {
  const C = [
    [-0.98, -0.05, 0.8],
    [-0.62, 0.24, 1],
    [-0.42, 0.27, 1],
    [-0.3, 0.04, 0.6],
    [0.3, 0.04, 0.6],
    [0.42, 0.27, 1],
    [0.62, 0.24, 1],
    [0.98, -0.05, 0.8],
  ];
  for (const line of data.work?.drain || []) {
    const P = walk(line, 1.6);
    let last = null,
      m0 = null;
    P.forEach((p, i) => {
      const m = V.get(p.x, p.y),
        put = (M, q, k) => {
          M.at(0, 0, 0, 0);
          return C.map(([o, y, ao], j) => {
            const x = q.x + q.nx * o,
              z = q.y + q.ny * o,
              t = 0.9 + 0.12 * noise(x, z),
              n = [
                [-0.6, 0.8],
                [-0.4, 0.9],
                [0.5, 0.85],
                [0.6, 0.8],
                [-0.6, 0.8],
                [-0.5, 0.85],
                [0.4, 0.9],
                [0.6, 0.8],
              ][j];
            return M.v(
              [x, H(x, z) + y + (j % 7 ? 0.05 * noise(x * 1.7, z * 1.7) : 0), -z],
              [n[0] * q.nx, n[1], -n[0] * q.ny],
              x / 3,
              z / 3,
              j > 2 && j < 5 ? [120, 92, 72] : [214 * t, 178 * t, 146 * t],
              ao,
              L.sand,
            );
          });
        },
        O = put(m, p, i);
      if (last) {
        const A = m === m0 ? last.i : put(m, last.p, i - 1);
        for (let j = 0; j + 1 < C.length; j++) m.J.push(A[j], O[j + 1], A[j + 1], A[j], O[j], O[j + 1]);
      }
      last = { i: O, p };
      m0 = m;
    });
  }
}
