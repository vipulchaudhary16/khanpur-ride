// The Bullet, drawn from simple shapes: +z is forward, +x is its left side, metres. No maker's badge on it.
import { THREE } from './core.js';
const { Vector3: V3, Matrix4 } = THREE;
const v = (x, y, z) => new V3(x, y, z);
// colour, roughness, metal, light (1 = head lamp, 2 = tail lamp)
const PAINT = [[15, 15, 18], 52, 60, 0],
  GOLD = [[222, 176, 82], 100, 110, 0],
  CHROME = [[224, 227, 231], 46, 205, 0],
  ALU = [[186, 188, 190], 105, 150, 0],
  IRON = [[104, 105, 108], 150, 110, 0],
  FRAME = [[22, 22, 24], 110, 40, 0],
  RUBBER = [[27, 27, 28], 228, 0, 0],
  SEAT = [[24, 22, 23], 178, 0, 0],
  PIPING = [[228, 224, 214], 150, 0, 0],
  LENS = [[250, 247, 236], 30, 20, 1],
  TAIL = [[176, 20, 16], 60, 0, 2],
  AMBER = [[224, 122, 26], 70, 0, 0],
  DIAL = [[240, 238, 228], 120, 0, 0],
  PLATE = [[238, 238, 232], 150, 0, 0];

// where things turn, for the rider's code
export const BULLET = { rear: [0.325, -0.67], front: [0.325, 0.7], R: [0.326, 0.326], pivot: [0.8, 0.451], ax: [0, 0.885, -0.465] };

class Part {
  constructor() {
    this.P = [];
    this.N = [];
    this.C = [];
    this.M = [];
    this.I = [];
  }
  add(g, [c, rough, metal, light], m) {
    if (m) g.applyMatrix4(m);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position').array,
      n = g.getAttribute('normal').array,
      o = this.P.length / 3;
    for (let i = 0; i < p.length; i++) {
      this.P.push(p[i]);
      this.N.push(n[i]);
    }
    for (let i = 0; i < p.length / 3; i++) {
      this.C.push(...c, 0);
      this.M.push(rough, metal, light);
    }
    // every triangle faces the way its normals point
    const I = g.index ? g.index.array : Array.from({ length: p.length / 3 }, (_, i) => i),
      e = [0, 0, 0],
      f = [0, 0, 0];
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
      for (let k = 0; k < 3; k++) {
        e[k] = p[b + k] - p[a + k];
        f[k] = p[c + k] - p[a + k];
      }
      let d = 0;
      for (let k = 0; k < 3; k++) d += (e[(k + 1) % 3] * f[(k + 2) % 3] - e[(k + 2) % 3] * f[(k + 1) % 3]) * (n[a + k] + n[b + k] + n[c + k]);
      d < 0 ? this.I.push(o + I[i], o + I[i + 2], o + I[i + 1]) : this.I.push(o + I[i], o + I[i + 1], o + I[i + 2]);
    }
  }
  box(x, y, z, w, h, d, t, rx = 0, ry = 0) {
    this.add(new THREE.BoxGeometry(w, h, d), t, new Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z));
  }
  ball(x, y, z, r, t, sx = 1, sy = 1, sz = 1, n = 14) {
    this.add(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), t, new Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z));
  }
  // round bar or cone between two points
  bar(a, b, r0, t, r1 = r0, n = 8, open = false) {
    const d = b.clone().sub(a),
      l = d.length(),
      q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.divideScalar(l));
    this.add(new THREE.CylinderGeometry(r1, r0, l, n, 1, open), t, new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, v(1, 1, 1)));
  }
  // bent tube through points
  tube(pts, r, t, seg = 28, n = 7) {
    this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), Math.round(seg * 0.62), r, n), t);
    for (const q of [pts[0], pts[pts.length - 1]]) this.ball(q.x, q.y, q.z, r, t, 1, 1, 1, 6);
  }
  // turned shape around the x axis; profile: [radius, x]
  turn(pr, y, z, t, n = 32, x = 0) {
    const g = new THREE.LatheGeometry(
      pr.map(([r, a]) => new THREE.Vector2(r, a)),
      n,
    );
    this.add(g, t, new Matrix4().makeRotationZ(-Math.PI / 2).setPosition(x, y, z));
  }
  // skin over a row of rounded sections: [z, middle height, half width, up, down, squareness]
  loft(S, t, seg = 24, n = 28) {
    const at = u => section(S, u),
      P = [],
      I = [];
    for (let i = 0; i <= seg; i++) for (let j = 0; j < n; j++) P.push(...skin(at(i / seg), (j / n) * Math.PI * 2));
    for (let i = 0; i < seg; i++)
      for (let j = 0; j < n; j++) {
        const a = i * n + j,
          b = i * n + ((j + 1) % n);
        I.push(a, a + n, b, b, a + n, b + n);
      }
    for (const i of [0, seg]) {
      const o = P.length / 3,
        s = at(i / seg);
      P.push(0, s[1], s[0]);
      for (let j = 0; j < n; j++) i ? I.push(o, i * n + ((j + 1) % n), i * n + j) : I.push(o, j, (j + 1) % n);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    this.add(g, t);
  }
  // painted line on such a skin; path: [u along the row, angle]
  line(S, path, w, t) {
    const Q = path.map(([u, a]) => {
        const s = section(S, u),
          p = v(...skin(s, a));
        return [p, v(p.x / s[2] ** 2, (p.y - s[1]) / (p.y > s[1] ? s[3] : s[4]) ** 2, 0).normalize()];
      }),
      P = [],
      N = [],
      I = [];
    Q.forEach(([p, n], i) => {
      const d = Q[Math.min(i + 1, Q.length - 1)][0].clone().sub(Q[Math.max(i - 1, 0)][0]),
        s = d.cross(n).normalize().multiplyScalar(w / 2),
        o = p.clone().addScaledVector(n, 0.0022);
      P.push(...o.clone().add(s).toArray(), ...o.sub(s).toArray());
      N.push(...n.toArray(), ...n.toArray());
      if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setIndex(I);
    this.add(g, t);
  }
  // mudguard round a wheel, from angle a to b (0 = forward, 90 = up)
  guard(y, z, r, w, a, b, t, gold) {
    const strip = (s0, s1, n, up, m) => {
      const P = [],
        I = [],
        K = 30;
      for (let i = 0; i <= K; i++)
        for (let j = 0; j <= n; j++) {
          const s = s0 + ((s1 - s0) * j) / n,
            e = Math.min(1, Math.min(i, K - i) / 2.5 + 0.55),
            f = ((a + ((b - a) * i) / K) * Math.PI) / 180,
            q = r - 0.062 * Math.pow(Math.abs(s), 3.2) + up;
          P.push(s * w * e, y + q * Math.sin(f), z + q * Math.cos(f));
          if (i && j) {
            const o = i * (n + 1) + j;
            I.push(o - n - 2, o - 1, o - n - 1, o - n - 1, o - 1, o);
          }
        }
      const g = new THREE.BufferGeometry(),
        N = [];
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      const M = g.getAttribute('normal').array;
      for (let i = 0; i < P.length; i += 3) {
        const f = M[i + 1] * (P[i + 1] - y) + M[i + 2] * (P[i + 2] - z) < 0 ? -1 : 1;
        N.push(M[i] * f, M[i + 1] * f, M[i + 2] * f);
      }
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      this.add(g, m);
    };
    strip(-1, 1, 10, 0, t);
    if (gold) for (const s of [-1, 1]) strip(s * 0.66, s * 0.72, 1, 0.0025, GOLD);
  }
  wheel(y, z, tyre, drum) {
    const k = 0.284;
    this.add(new THREE.TorusGeometry(k, 0.042, 10, 40), RUBBER, new Matrix4().makeRotationY(Math.PI / 2).premultiply(new Matrix4().makeScale(tyre, 1, 1)).setPosition(0, y, z));
    this.turn(
      [
        [0.262, -0.036],
        [0.252, -0.034],
        [0.243, -0.014],
        [0.241, 0],
        [0.243, 0.014],
        [0.252, 0.034],
        [0.262, 0.036],
      ],
      y,
      z,
      CHROME,
      44,
    );
    this.turn(
      [
        [0, -0.052],
        [drum * 0.55, -0.052],
        [drum, -0.04],
        [drum, 0.012],
        [drum * 0.5, 0.02],
        [0.03, 0.05],
        [0, 0.054],
      ],
      y,
      z,
      ALU,
      26,
    );
    for (let i = 0; i < 36; i++) {
      const s = i % 2 ? 1 : -1,
        f = (i / 36) * Math.PI * 2,
        h = f + (i % 4 < 2 ? 0.75 : -0.75),
        r = s < 0 ? drum * 0.94 : 0.05;
      this.bar(v(s * 0.034, y + r * Math.sin(h), z + r * Math.cos(h)), v(s * 0.008, y + 0.246 * Math.sin(f), z + 0.246 * Math.cos(f)), 0.0024, CHROME, 0.0024, 4, true);
    }
    this.bar(v(-0.09, y, z), v(0.09, y, z), 0.009, ALU);
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(this.C), 4));
    g.setAttribute('aM', new THREE.BufferAttribute(new Uint8Array(this.M), 3));
    g.setIndex(this.I);
    return g;
  }
}
const section = (S, u) => {
    const q = Math.min(Math.max(u, 0), 1) * (S.length - 1),
      i = Math.min(Math.floor(q), S.length - 2),
      t = q - i,
      [a, b, c, d] = [S[Math.max(i - 1, 0)], S[i], S[i + 1], S[Math.min(i + 2, S.length - 1)]];
    return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
  },
  skin = ([z, y, w, up, dn, k], a) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      e = 2 / k;
    return [w * Math.sign(c) * Math.pow(Math.abs(c), e), y + (s > 0 ? up : dn) * Math.sign(s) * Math.pow(Math.abs(s), e), z];
  };

export function bulletGeo() {
  const body = new Part(),
    steer = new Part(),
    front = new Part(),
    rear = new Part();
  const [ry, rz] = BULLET.rear,
    [fy, fz] = BULLET.front;
  rear.wheel(ry, rz, 1.22, 0.092);
  front.wheel(fy, fz, 1.05, 0.088);

  /* tank: a long drop, black with a double gold line on each side */
  const TANK = [
    [0.405, 0.862, 0.03, 0.03, 0.03, 2.2],
    [0.385, 0.862, 0.086, 0.07, 0.06, 2.2],
    [0.3, 0.866, 0.13, 0.108, 0.094, 2.4],
    [0.19, 0.866, 0.14, 0.114, 0.106, 2.5],
    [0.08, 0.86, 0.124, 0.096, 0.096, 2.5],
    [-0.03, 0.85, 0.092, 0.062, 0.066, 2.4],
    [-0.1, 0.84, 0.066, 0.034, 0.04, 2.2],
    [-0.115, 0.838, 0.02, 0.012, 0.016, 2],
  ];
  body.loft(TANK, PAINT, 28, 32);
  for (const s of [0, 1])
    for (const [grow, w] of [
      [0, 0.0075],
      [0.055, 0.003],
    ]) {
      const path = [];
      for (let i = 0; i <= 64; i++) {
        const f = (i / 64) * Math.PI * 2,
          u = 0.44 + (0.29 - grow) * Math.cos(f),
          a = 0.06 + (0.62 - grow * 1.6) * Math.sin(f) * (1 - 0.32 * Math.cos(f));
        path.push([u, s ? Math.PI - a : a]);
      }
      body.line(TANK, path, w, GOLD);
    }
  // knee pads, filler cap
  for (const s of [-1, 1]) body.ball(s * 0.106, 0.838, 0.035, 0.06, RUBBER, 0.22, 0.72, 1.25);
  body.bar(v(-0.02, 0.966, 0.2), v(-0.02, 0.99, 0.198), 0.034, CHROME, 0.031, 18);

  /* long black seat with white piping */
  const seat = [
    [-0.075, 0.806, 0.07, 0.016, 0.03, 3],
    [-0.12, 0.8, 0.108, 0.032, 0.036, 3.4],
    [-0.28, 0.797, 0.136, 0.036, 0.036, 3.6],
    [-0.42, 0.8, 0.14, 0.042, 0.038, 3.6],
    [-0.52, 0.808, 0.13, 0.056, 0.04, 3.6],
    [-0.7, 0.816, 0.122, 0.056, 0.04, 3.4],
    [-0.775, 0.816, 0.096, 0.04, 0.034, 3],
    [-0.79, 0.814, 0.04, 0.012, 0.014, 2.4],
  ];
  body.loft(seat, SEAT, 24, 22);
  for (const s of [0, 1]) {
    const path = [];
    for (let i = 0; i <= 40; i++) path.push([0.03 + (0.94 * i) / 40, s ? Math.PI + 0.06 : -0.06]);
    body.line(seat, path, 0.008, PIPING);
  }

  /* frame */
  const head0 = v(0, 0.7, 0.503),
    head1 = v(0, 0.885, 0.406);
  body.bar(head0, head1, 0.03, FRAME, 0.03, 14);
  body.tube([v(0, 0.86, 0.42), v(0, 0.775, 0.3), v(0, 0.77, 0.05), v(0, 0.76, -0.12), v(0, 0.62, -0.22), v(0, 0.42, -0.24)], 0.017, FRAME, 34);
  body.tube([v(0, 0.72, 0.49), v(0, 0.58, 0.41), v(0, 0.4, 0.325), v(0, 0.27, 0.26)], 0.018, FRAME, 20);
  for (const s of [-1, 1]) {
    body.tube([v(s * 0.05, 0.76, -0.1), v(s * 0.115, 0.762, -0.3), v(s * 0.115, 0.768, -0.62), v(s * 0.1, 0.77, -0.76)], 0.012, FRAME, 22);
    body.tube([v(s * 0.05, 0.4, -0.23), v(s * 0.1, 0.55, -0.4), v(s * 0.115, 0.755, -0.56)], 0.011, FRAME, 16);
    // swinging arm and spring legs
    body.bar(v(s * 0.075, 0.36, -0.22), v(s * 0.085, ry, rz - 0.02), 0.016, FRAME);
    body.bar(v(s * 0.115, 0.735, -0.52), v(s * 0.112, 0.56, -0.585), 0.024, PAINT, 0.024, 12);
    body.bar(v(s * 0.112, 0.6, -0.57), v(s * 0.108, 0.35, -0.655), 0.013, CHROME, 0.013, 10);
    for (let i = 0; i < 7; i++) {
      const t = i / 6,
        y = 0.55 - t * 0.14,
        z = -0.588 - t * 0.047;
      body.add(new THREE.TorusGeometry(0.0225, 0.0045, 4, 10), CHROME, new Matrix4().makeRotationX(Math.PI / 2 + 0.32).setPosition(s * 0.111, y, z));
    }
    // rounded boxes under the seat, with a gold line
    const box = [
      [-0.14, 0.565, 0.012, 0.05, 0.05, 2.6],
      [-0.165, 0.565, 0.036, 0.09, 0.085, 2.8],
      [-0.27, 0.57, 0.042, 0.108, 0.1, 3],
      [-0.38, 0.585, 0.038, 0.094, 0.08, 2.8],
      [-0.42, 0.592, 0.012, 0.04, 0.04, 2.4],
    ];
    const tmp = new Part();
    tmp.loft(box, PAINT, 12, 20);
    const path = [];
    for (let i = 0; i <= 40; i++) {
      const f = (i / 40) * Math.PI * 2;
      path.push([0.5 + 0.27 * Math.cos(f), (s > 0 ? 0 : Math.PI) + 0.72 * Math.sin(f)]);
    }
    tmp.line(box, path, 0.005, GOLD);
    for (let i = 0; i < tmp.P.length; i += 3) tmp.P[i] += s * 0.112;
    body.join(tmp);
    // foot pegs
    body.bar(v(s * 0.07, 0.328, -0.03), v(s * 0.215, 0.328, -0.03), 0.013, RUBBER, 0.013, 10);
    body.bar(v(s * 0.08, 0.35, -0.42), v(s * 0.2, 0.36, -0.42), 0.011, RUBBER, 0.011, 8);
  }

  /* engine: one upright cylinder with deep fins on a big polished case */
  const ez = 0.115;
  body.turn(
    [
      [0, -0.085],
      [0.11, -0.085],
      [0.125, -0.07],
      [0.125, 0.07],
      [0.11, 0.085],
      [0, 0.085],
    ],
    0.375,
    ez - 0.01,
    IRON,
    30,
  );
  body.box(0, 0.34, -0.09, 0.15, 0.17, 0.2, IRON);
  for (const s of [-1, 1]) {
    // polished covers: round in front, long towards the back
    const cover = [
      [0.125, 0.37, 0.008, 0.05, 0.05, 2.2],
      [0.1, 0.37, 0.022, 0.082, 0.08, 2.4],
      [0.02, 0.366, 0.034, 0.094, 0.09, 2.6],
      [-0.09, 0.355, 0.032, 0.082, 0.08, 2.6],
      [-0.18, 0.345, 0.022, 0.062, 0.06, 2.4],
      [-0.205, 0.343, 0.008, 0.034, 0.034, 2.2],
    ];
    const tmp = new Part();
    tmp.loft(cover, ALU, 14, 20);
    for (let i = 0; i < tmp.P.length; i += 3) {
      tmp.P[i] += s * 0.088;
      tmp.P[i + 2] += 0.045;
    }
    body.join(tmp);
    body.turn(
      [
        [0.034, 0],
        [0.034, 0.007],
        [0.024, 0.012],
        [0, 0.013],
      ].map(([r, x]) => [r, s * x]),
      0.37,
      ez - 0.03,
      CHROME,
      20,
      s * 0.121,
    );
  }
  body.bar(v(0, 0.46, ez), v(0, 0.68, ez), 0.058, IRON, 0.058, 20);
  for (let i = 0; i < 9; i++) body.fin(0, 0.484 + i * 0.0165, ez, 0.084 + (i > 6 ? 0.004 : 0), 0.09, 0.0062, IRON);
  for (let i = 0; i < 5; i++) body.fin(0, 0.64 + i * 0.0165, ez, 0.092 - i * 0.004, 0.1 - i * 0.004, 0.0066, ALU);
  body.fin(0, 0.727, ez, 0.07, 0.085, 0.03, ALU);
  for (const [x, z] of [
    [-0.035, 0.05],
    [-0.035, -0.045],
  ])
    body.bar(v(x, 0.735, ez + z), v(x, 0.756, ez + z), 0.024, CHROME, 0.02, 12);
  for (const z of [0.022, -0.018]) body.bar(v(-0.092, 0.45, ez + z * 0.6), v(-0.07, 0.655, ez + z * 1.5), 0.0085, CHROME); // pushrod tubes
  body.bar(v(0.055, 0.7, ez + 0.02), v(0.1, 0.725, ez + 0.03), 0.008, PIPING); // spark plug
  body.tube([v(0.1, 0.725, ez + 0.03), v(0.11, 0.76, ez), v(0.06, 0.78, 0.02)], 0.004, RUBBER, 12, 5);
  // carburettor and its rubber pipe to the filter box
  body.bar(v(-0.02, 0.655, ez - 0.09), v(-0.02, 0.64, -0.03), 0.024, ALU, 0.024, 12);
  body.bar(v(-0.02, 0.6, -0.028), v(-0.02, 0.7, -0.032), 0.022, ALU, 0.018, 12);
  body.bar(v(-0.02, 0.64, -0.04), v(-0.03, 0.62, -0.15), 0.026, RUBBER, 0.03, 12);

  /* exhaust on the right: bent chrome pipe and the long silencer that makes the sound */
  body.tube(
    [v(-0.035, 0.665, ez + 0.09), v(-0.045, 0.655, ez + 0.165), v(-0.075, 0.58, ez + 0.225), v(-0.105, 0.44, ez + 0.215), v(-0.128, 0.31, ez + 0.15), v(-0.138, 0.262, ez + 0.03), v(-0.142, 0.256, -0.1), v(-0.146, 0.258, -0.24)],
    0.0195,
    CHROME,
    46,
    12,
  );
  body.bar(v(-0.035, 0.668, ez + 0.075), v(-0.038, 0.664, ez + 0.112), 0.029, ALU, 0.029, 16);
  const sil = (a, b, r0, r1) => body.bar(v(-0.146, 0.258 + a * 0.05, -0.22 - a), v(-0.146, 0.258 + b * 0.05, -0.22 - b), r0, CHROME, r1, 22, true);
  sil(0, 0.1, 0.021, 0.043);
  sil(0.1, 0.56, 0.043, 0.047);
  sil(0.56, 0.72, 0.047, 0.026);
  sil(0.72, 0.8, 0.026, 0.024);
  body.bar(v(-0.146, 0.297, -1.005), v(-0.146, 0.2978, -1.018), 0.021, RUBBER, 0.021, 16);
  body.bar(v(-0.146, 0.29, -0.52), v(-0.1, 0.4, -0.45), 0.007, FRAME);
  // kick lever on the right, gear lever on the left
  body.tube([v(-0.125, 0.4, -0.09), v(-0.155, 0.43, -0.1), v(-0.16, 0.52, -0.2), v(-0.162, 0.56, -0.245)], 0.009, CHROME, 14);
  body.bar(v(-0.155, 0.56, -0.247), v(-0.225, 0.562, -0.247), 0.012, RUBBER, 0.012, 10);
  body.bar(v(0.13, 0.345, 0.0), v(0.135, 0.35, 0.115), 0.006, CHROME);
  body.bar(v(0.13, 0.35, 0.115), v(0.19, 0.35, 0.115), 0.01, RUBBER, 0.01, 8);
  body.bar(v(-0.13, 0.335, 0.0), v(-0.15, 0.335, 0.13), 0.006, CHROME);
  body.box(-0.16, 0.34, 0.14, 0.05, 0.012, 0.04, RUBBER);
  // chain cover on the left
  body.bar(v(0.075, 0.42, -0.24), v(0.075, 0.405, rz + 0.03), 0.022, PAINT, 0.022, 10);
  body.bar(v(0.075, 0.33, -0.24), v(0.075, 0.25, rz + 0.03), 0.012, PAINT, 0.012, 10);

  /* leg guard in front of the engine, as on most Bullets here */
  body.tube([v(0, 0.63, 0.445), v(-0.13, 0.63, 0.43), v(-0.285, 0.58, 0.39), v(-0.315, 0.47, 0.36), v(-0.26, 0.36, 0.33), v(-0.1, 0.3, 0.29), v(0, 0.295, 0.285)], 0.012, CHROME, 40);
  body.tube([v(0, 0.63, 0.445), v(0.13, 0.63, 0.43), v(0.285, 0.58, 0.39), v(0.315, 0.47, 0.36), v(0.26, 0.36, 0.33), v(0.1, 0.3, 0.29), v(0, 0.295, 0.285)], 0.012, CHROME, 40);

  /* back: deep mudguard, lamp, number plate, grab rail, stand */
  body.guard(ry, rz, 0.392, 0.086, 38, 196, PAINT, true);
  for (const s of [-1, 1]) body.bar(v(s * 0.09, ry, rz - 0.01), v(s * 0.075, 0.5, rz - 0.32), 0.006, CHROME);
  body.box(0, 0.655, -0.925, 0.075, 0.07, 0.09, PAINT, 0.35);
  body.ball(0, 0.672, -0.975, 0.035, TAIL, 1, 1, 0.6);
  body.box(0, 0.545, -1.025, 0.2, 0.115, 0.006, PLATE, 0.3);
  for (const s of [-1, 1]) {
    body.bar(v(s * 0.03, 0.655, -0.93), v(s * 0.13, 0.658, -0.93), 0.007, CHROME);
    body.ball(s * 0.145, 0.658, -0.93, 0.026, AMBER, 1, 1, 0.9, 10);
  }
  body.tube([v(-0.125, 0.79, -0.6), v(-0.135, 0.855, -0.76), v(-0.09, 0.88, -0.87), v(0, 0.885, -0.89), v(0.09, 0.88, -0.87), v(0.135, 0.855, -0.76), v(0.125, 0.79, -0.6)], 0.009, CHROME, 34);
  body.bar(v(0.08, 0.3, -0.14), v(0.13, 0.17, -0.36), 0.009, FRAME);

  /* fork, headlamp, bars, front mudguard: all turn with the bars */
  const along = t => v(0, fy + (0.93 - fy) * t, fz + (0.385 - fz) * t);
  for (const s of [-1, 1]) {
    const q = t => along(t).setX(s * 0.082);
    steer.bar(q(0), q(0.42), 0.022, ALU, 0.022, 14);
    steer.bar(q(0.4), q(0.66), 0.016, CHROME, 0.016, 12);
    steer.bar(q(0.62), q(1), 0.028, PAINT, 0.03, 16);
    steer.bar(q(0.62), q(0.64), 0.0305, CHROME, 0.0305, 16);
  }
  steer.box(0, 0.735, 0.487, 0.2, 0.03, 0.05, PAINT, 0.48);
  // lamp housing with the speedometer on top and the two small pilot lamps
  const NAC = [
    [0.36, 0.93, 0.03, 0.03, 0.03, 2.2],
    [0.385, 0.935, 0.1, 0.05, 0.075, 2.3],
    [0.45, 0.938, 0.116, 0.066, 0.095, 2.2],
    [0.52, 0.93, 0.106, 0.092, 0.1, 2.05],
    [0.565, 0.925, 0.1, 0.099, 0.1, 2],
  ];
  steer.loft(NAC, PAINT, 18, 30);
  steer.add(new THREE.TorusGeometry(0.097, 0.0095, 10, 36), CHROME, new Matrix4().makeTranslation(0, 0.925, 0.572));
  steer.ball(0, 0.925, 0.566, 0.092, LENS, 1, 1, 0.34, 24);
  steer.bar(v(0, 0.995, 0.43), v(0, 1.012, 0.422), 0.042, CHROME, 0.04, 24);
  steer.bar(v(0, 1.012, 0.422), v(0, 1.0135, 0.4213), 0.036, DIAL, 0.036, 24);
  steer.bar(v(0, 1.0145, 0.421), v(-0.022, 1.0195, 0.435), 0.0016, TAIL, 0.0016, 4);
  for (const s of [-1, 1]) {
    steer.ball(s * 0.077, 0.997, 0.53, 0.02, CHROME, 1, 1, 1.1, 12);
    steer.ball(s * 0.077, 0.997, 0.541, 0.0165, LENS, 1, 1, 0.9, 12);
    // bars, grips, levers, mirrors, indicators
    steer.tube([v(0, 0.985, 0.375), v(s * 0.06, 0.988, 0.375), v(s * 0.13, 1.02, 0.37), v(s * 0.2, 1.036, 0.345), v(s * 0.27, 1.03, 0.317), v(s * 0.36, 1.018, 0.283)], 0.011, CHROME, 26);
    steer.bar(v(s * 0.235, 1.034, 0.331), v(s * 0.368, 1.017, 0.28), 0.0165, RUBBER, 0.0165, 12);
    steer.tube([v(s * 0.205, 1.035, 0.352), v(s * 0.25, 1.03, 0.385), v(s * 0.35, 1.014, 0.352)], 0.005, CHROME, 12, 6);
    steer.bar(v(s * 0.19, 1.04, 0.35), v(s * 0.25, 1.17, 0.345), 0.005, CHROME, 0.005, 6);
    steer.ball(s * 0.265, 1.2, 0.345, 0.05, CHROME, 1, 0.92, 0.22, 16);
    steer.bar(v(s * 0.1, 0.9, 0.44), v(s * 0.165, 0.9, 0.445), 0.007, CHROME);
    steer.ball(s * 0.182, 0.9, 0.447, 0.026, AMBER, 1, 1, 0.9, 10);
    // stays of the mudguard
    steer.bar(v(s * 0.075, fy, fz), v(s * 0.062, 0.56, 0.985), 0.006, CHROME);
    steer.bar(v(s * 0.075, fy, fz), v(s * 0.066, 0.5, 0.375), 0.006, CHROME);
  }
  steer.guard(fy, fz, 0.378, 0.077, 20, 168, PAINT, true);
  return { body: body.done(), steer: steer.done(), front: front.done(), rear: rear.done() };
}
Part.prototype.join = function (o) {
  const n = this.P.length / 3;
  for (const k of ['P', 'N', 'C', 'M']) for (const x of o[k]) this[k].push(x);
  for (const i of o.I) this.I.push(n + i);
};
// one cooling fin: a thin plate with round corners
Part.prototype.fin = function (x, y, z, w, d, h, t) {
  const s = new THREE.Shape(),
    r = 0.036;
  s.moveTo(-w + r, -d);
  s.lineTo(w - r, -d);
  s.quadraticCurveTo(w, -d, w, -d + r);
  s.lineTo(w, d - r);
  s.quadraticCurveTo(w, d, w - r, d);
  s.lineTo(-w + r, d);
  s.quadraticCurveTo(-w, d, -w, d - r);
  s.lineTo(-w, -d + r);
  s.quadraticCurveTo(-w, -d, -w + r, -d);
  this.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 3 }), t, new Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, y - h / 2, z));
};

// open helmet for the rider; m = middle of the head
export function helmetGeo([x, y, z]) {
  const p = new Part(),
    at = new Matrix4().makeScale(0.112, 0.132, 0.14).setPosition(x, y, z),
    gap = 1.12; // half of the opening for the face
  p.add(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, 1.2), PAINT, at);
  // three.js spheres start at -x and turn towards +z, so the face is at a quarter turn
  p.add(new THREE.SphereGeometry(1, 24, 8, Math.PI / 2 + gap, Math.PI * 2 - gap * 2, 1.2, 0.95), PAINT, at);
  p.add(new THREE.SphereGeometry(1.012, 28, 1, 0, Math.PI * 2, 1.13, 0.07), GOLD, at);
  p.box(x, y + 0.052, z + 0.142, 0.15, 0.006, 0.05, PAINT, 0.28);
  return p.done();
}
